<?php

namespace App\Console\Commands;

use App\Models\Agency;
use App\Models\Booking;
use App\Models\Trip;
use App\Models\TripSeat;
use App\Models\User;
use App\Services\BookingService;
use App\Services\SeatInventoryService;
use App\Services\WalletService;
use App\Support\FinanceMetrics;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Str;

class SimulateHealthySalesWeek extends Command
{
    protected $signature = 'finance:simulate-week
                            {--days=7 : Number of upcoming trip days to book}
                            {--force : Skip confirmation}';

    protected $description = 'Wipe wallet/sales transactional data, simulate a healthy upcoming sales week, leave exactly one adjustable wallet gap';

    /** @var list<string> */
    private array $passengerNames = [
        'احمد کریمی', 'مریم رضایی', 'حسین احمدی', 'فاطمه نوری', 'علی رحیمی',
        'زهرا حسینی', 'محمد جوادی', 'سارا کاظمی', 'رضا مرادی', 'نرگس صالحی',
        'عبدالله وفا', 'شیرین قادری', 'جاوید امینی', 'فرشته بهراد', 'کامبیز صمدی',
    ];

    public function handle(WalletService $wallet, BookingService $bookings, SeatInventoryService $inventory): int
    {
        if (! $this->option('force') && ! $this->confirm('همه کیف‌پول‌ها، تراکنش‌ها، فروش‌ها و پرونده‌های تطبیق پاک و یک هفته فروش شبیه‌سازی شود؟')) {
            $this->warn('لغو شد.');

            return self::FAILURE;
        }

        $days = max(1, min(14, (int) $this->option('days')));

        $this->info('۱) پاکسازی داده‌های تراکنشی...');
        $this->wipeTransactionalData();

        $this->info('۲) شارژ کیف‌پول‌های سالم...');
        $agencies = $this->prepareWallets($wallet);

        $this->info("۳) شبیه‌سازی فروش {$days} روز آینده با مسیر واقعی confirm/debit...");
        Queue::fake();
        $stats = $this->simulateSales($agencies, $bookings, $inventory, $days);

        $this->info('۴) ایجاد یک اختلاف منطقی فقط برای Adjustment...');
        $broken = $this->breakOneWalletForAdjustment($agencies['unhealthy']);

        $this->info('۵) خلاصه تطبیق:');
        $this->printReconciliationSummary();

        $this->newLine();
        $this->info("فروش ایجادشده: {$stats['bookings']} بلیت · مبلغ کل: {$stats['sales']}");
        $this->warn("تنها کیف ناسالم: {$broken['name']} — موجودی دستی +{$broken['injected']} بدون Credit لجر (مناسب Adjustment).");

        return self::SUCCESS;
    }

    private function wipeTransactionalData(): void
    {
        DB::statement('SET FOREIGN_KEY_CHECKS=0');

        foreach ([
            'reconciliation_events',
            'reconciliation_cases',
            'manifests',
            'booking_events',
            'booking_passengers',
            'booking_holds',
        ] as $table) {
            if (DB::getSchemaBuilder()->hasTable($table)) {
                DB::table($table)->delete();
            }
        }

        TripSeat::query()->update([
            'booking_id' => null,
            'held_by_agency_id' => null,
            'hold_token' => null,
            'hold_expires_at' => null,
            'status' => 'free',
        ]);

        if (DB::getSchemaBuilder()->hasColumn('bookings', 'wallet_transaction_id')) {
            Booking::query()->update([
                'wallet_transaction_id' => null,
                'settlement_run_id' => null,
            ]);
        }

        Booking::query()->delete();

        if (DB::getSchemaBuilder()->hasTable('settlement_runs')) {
            DB::table('settlement_runs')->delete();
        }
        if (DB::getSchemaBuilder()->hasTable('wallet_transactions')) {
            DB::table('wallet_transactions')->delete();
        }
        if (DB::getSchemaBuilder()->hasTable('wallet_security_logs')) {
            DB::table('wallet_security_logs')->delete();
        }
        if (DB::getSchemaBuilder()->hasTable('topup_requests')) {
            DB::table('topup_requests')->delete();
        }

        Agency::query()->update(['wallet_balance' => 0]);

        DB::statement('
            UPDATE trips t
            SET available_seats = (
                SELECT COUNT(*) FROM trip_seats ts
                WHERE ts.trip_id = t.id AND ts.status = \'free\'
            )
        ');

        $ticketDir = storage_path('app/tickets');
        if (File::isDirectory($ticketDir)) {
            foreach (File::files($ticketDir) as $file) {
                File::delete($file->getPathname());
            }
        }

        DB::statement('SET FOREIGN_KEY_CHECKS=1');
        $this->line('   پاکسازی کامل شد.');
    }

    /**
     * @return array{sellers: list<Agency>, idle: list<Agency>, unhealthy: Agency}
     */
    private function prepareWallets(WalletService $wallet): array
    {
        $byEmail = [
            'agency@test.com' => 900000,
            'herat-agency@test.com' => 550000,
            'mazar-agency@test.com' => 450000,
            'balkh-agency@test.com' => 380000,
            'kandahar-agency@test.com' => 120000,
            'jalalabad-agency@test.com' => 80000,
            'ghanzi-agency@test.com' => 60000,
        ];

        $sellers = [];
        $idle = [];
        $unhealthy = null;

        foreach ($byEmail as $email => $credit) {
            $agency = Agency::query()->where('email', $email)->first();
            if (! $agency) {
                $this->warn("   آژانس {$email} یافت نشد — رد شد.");

                continue;
            }

            $wallet->credit(
                $agency,
                (float) $credit,
                'شارژ اولیه شبیه‌سازی هفته فروش',
                ['simulation' => true, 'source' => 'finance:simulate-week']
            );

            $agency = $agency->fresh();

            // Active sellers (approved KYC style)
            if (in_array($email, [
                'agency@test.com',
                'herat-agency@test.com',
                'mazar-agency@test.com',
                'balkh-agency@test.com',
            ], true)) {
                $sellers[] = $agency;
            } else {
                $idle[] = $agency;
            }

            if ($email === 'herat-agency@test.com') {
                $unhealthy = $agency;
            }

            $this->line("   {$agency->name}: Credit ".number_format($credit));
        }

        if (! $unhealthy && $sellers !== []) {
            $unhealthy = $sellers[1] ?? $sellers[0];
        }

        return [
            'sellers' => $sellers,
            'idle' => $idle,
            'unhealthy' => $unhealthy,
        ];
    }

    /**
     * @param  array{sellers: list<Agency>, idle: list<Agency>, unhealthy: Agency}  $agencies
     * @return array{bookings: int, sales: string}
     */
    private function simulateSales(array $agencies, BookingService $bookings, SeatInventoryService $inventory, int $days): array
    {
        $sellers = $agencies['sellers'];
        if ($sellers === []) {
            throw new \RuntimeException('هیچ آژانس فروشنده‌ای برای شبیه‌سازی نیست.');
        }

        $from = Carbon::today();
        $to = Carbon::today()->addDays($days - 1);

        $trips = Trip::query()
            ->where('status', 'scheduled')
            ->where('is_active', true)
            ->whereDate('departure_date', '>=', $from->toDateString())
            ->whereDate('departure_date', '<=', $to->toDateString())
            ->where('base_price', '>', 0)
            ->orderBy('departure_date')
            ->orderBy('id')
            ->get();

        if ($trips->isEmpty()) {
            throw new \RuntimeException('سفری در بازه هفته آینده یافت نشد.');
        }

        $created = 0;
        $sales = 0.0;
        $sellerIndex = 0;

        // Target volume: ~3–6 tickets per day across agencies
        foreach (range(0, $days - 1) as $dayOffset) {
            $day = $from->copy()->addDays($dayOffset);
            $dayTrips = $trips->filter(fn (Trip $t) => Carbon::parse($t->departure_date)->isSameDay($day))->values();
            if ($dayTrips->isEmpty()) {
                continue;
            }

            $ticketsToday = random_int(4, 7);
            for ($i = 0; $i < $ticketsToday; $i++) {
                $trip = $dayTrips[$i % $dayTrips->count()];
                $agency = $sellers[$sellerIndex % count($sellers)];
                $sellerIndex++;

                $user = User::query()->where('agency_id', $agency->id)->orderBy('id')->first()
                    ?: User::query()->orderBy('id')->first();

                $seat = TripSeat::query()
                    ->where('trip_id', $trip->id)
                    ->where('status', 'free')
                    ->orderBy('id')
                    ->first();

                if (! $seat || ! $user) {
                    continue;
                }

                try {
                    $booking = $this->createAndConfirmBooking(
                        $agency,
                        $trip,
                        $seat,
                        $user,
                        $bookings,
                        $inventory,
                        $day->copy()->setTime(random_int(8, 20), random_int(0, 59))
                    );
                    $created++;
                    $sales += (float) $booking->final_amount;
                } catch (\Throwable $e) {
                    $this->warn("   رد شد trip#{$trip->id} / {$agency->name}: ".$e->getMessage());
                }
            }
        }

        return [
            'bookings' => $created,
            'sales' => number_format($sales, 2),
        ];
    }

    private function createAndConfirmBooking(
        Agency $agency,
        Trip $trip,
        TripSeat $seat,
        User $user,
        BookingService $bookings,
        SeatInventoryService $inventory,
        Carbon $bookingAt
    ): Booking {
        $price = (float) $trip->base_price;
        $pnr = strtoupper(Str::random(6));
        $name = $this->passengerNames[array_rand($this->passengerNames)];

        $booking = DB::transaction(function () use ($agency, $trip, $seat, $user, $inventory, $bookingAt, $price, $pnr, $name) {
            $booking = Booking::create([
                'agency_id' => $agency->id,
                'operator_id' => $trip->company_id,
                'trip_id' => $trip->id,
                'seat_id' => $seat->id,
                'passenger_name' => $name,
                'passenger_phone' => '07'.random_int(70000000, 79999999),
                'passenger_national_id' => (string) random_int(1000000000, 1999999999),
                'passenger_gender' => random_int(0, 1) ? 'male' : 'female',
                'contact_phone' => '07'.random_int(70000000, 79999999),
                'booking_reference' => 'SIM-'.strtoupper(Str::random(8)),
                'pnr' => $pnr,
                'pnr_code' => $pnr,
                'group_size' => 1,
                'total_amount' => $price,
                'discount_amount' => 0,
                'tax_amount' => 0,
                'final_amount' => $price,
                'fare_breakdown' => [
                    'base_price' => $price,
                    'seats' => [['seat_id' => $seat->id, 'price' => $price]],
                ],
                'status' => 'pending',
                'booking_type' => 'regular',
                'seat_preferences' => [
                    ['seat_id' => $seat->id, 'seat_number' => $seat->seat_no],
                ],
                'booking_metadata' => [
                    'simulation' => true,
                    'is_batch_booking' => false,
                    'seat_count' => 1,
                    'seat_details' => [
                        ['seat_id' => $seat->id, 'seat_number' => $seat->seat_no],
                    ],
                ],
                'payment_method' => 'wallet',
                'payment_status' => 'pending',
                'booking_source' => 'agency',
                'booking_channel' => 'web',
                'booking_date' => $bookingAt,
                'issued_at' => $bookingAt,
                'expires_at' => now()->addHours(6),
                'created_by' => $user->id,
                'issued_by' => $user->id,
            ]);

            $inventory->claimSeatsForBooking([$seat->id], $booking->id, $agency->id, $trip->id);

            return $booking->fresh();
        });

        return $bookings->confirmBooking($booking->id, $user->id);
    }

    /**
     * @return array{name: string, injected: string}
     */
    private function breakOneWalletForAdjustment(Agency $agency): array
    {
        return DB::transaction(function () use ($agency) {
            $agency = Agency::query()->lockForUpdate()->findOrFail($agency->id);
            $before = FinanceMetrics::walletReconciliation($agency);

            // Logical ops story: bank top-up received & balance raised by ops, ledger Credit forgotten.
            $injected = 75000.0;
            $agency->update([
                'wallet_balance' => round((float) $agency->wallet_balance + $injected, 2),
            ]);

            $after = FinanceMetrics::walletReconciliation($agency->fresh());

            $this->line("   {$agency->name}: wallet_gap قبل={$before['wallet_gap']} → بعد={$after['wallet_gap']}");

            return [
                'name' => $agency->name,
                'injected' => number_format($injected, 0),
            ];
        });
    }

    private function printReconciliationSummary(): void
    {
        $rows = Agency::query()->orderBy('name')->get()->map(function (Agency $agency) {
            $m = FinanceMetrics::walletReconciliation($agency);

            return [
                $agency->name,
                number_format((float) $m['wallet_balance'], 0),
                number_format((float) $m['ledger_balance'], 0),
                number_format((float) $m['wallet_gap'], 0),
                abs((float) $m['wallet_gap']) < 0.01 ? 'متوازن' : 'ناسالم',
            ];
        })->all();

        $this->table(['آژانس', 'موجودی', 'لجر', 'اختلاف', 'وضعیت'], $rows);
    }
}

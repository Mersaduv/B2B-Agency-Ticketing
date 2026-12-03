<?php

namespace Database\Seeders;

use App\Models\Agency;
use App\Models\Booking;
use App\Models\Company;
use App\Models\Driver;
use App\Models\Route;
use App\Models\SupportTicket;
use App\Models\Terminal;
use App\Models\TopupRequest;
use App\Models\Trip;
use App\Models\TripSeat;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WalletTransaction;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DemoDataSeeder extends Seeder
{
    private array $afghanFirstNames = ['احمد', 'محمد', 'علی', 'حسین', 'رضا', 'فاطمه', 'مریم', 'زهرا', 'نرگس', 'سمیعه'];

    private array $afghanLastNames = ['رحیمی', 'کریمی', 'احمدی', 'نوری', 'محمدی', 'حسینی', 'اکبری', 'جعفری', 'صادقی', 'امینی'];

    public function run(): void
    {
        $company = Company::where('email', 'transport@test.com')->first();
        $mainAgency = Agency::where('email', 'agency@test.com')->first();
        $transportUser = User::where('email', 'transport@test.com')->first();
        $agencyUser = User::where('email', 'agency@test.com')->first();
        $adminUser = User::where('email', 'superadmin@example.com')->first();

        if (! $company || ! $mainAgency || ! $transportUser) {
            $this->command->error('پیش‌نیازها یافت نشد. ابتدا AgencyTransportTestSeeder و TransportFleetSeeder را اجرا کنید.');

            return;
        }

        $this->cleanupPreviousDemoData();

        $extraAgencies = $this->seedExtraAgencies();
        $allAgencies = collect([$mainAgency])->merge($extraAgencies);

        $trips = $this->seedTrips($company, $transportUser);
        $this->seedBookings($allAgencies, $company, $agencyUser, $trips);
        $this->seedWalletActivity($allAgencies, $adminUser);
        $this->seedSupportTickets($agencyUser, $transportUser, $adminUser);

        // اطمینان از موجودی کافی برای تست صدور بلیت
        $mainAgency->update(['wallet_balance' => max((float) $mainAgency->wallet_balance, 1000000)]);

        $futureTrips = Trip::where('company_id', $company->id)
            ->where('status', 'scheduled')
            ->where('is_active', true)
            ->whereDate('departure_date', '>=', today())
            ->whereDate('departure_date', '<=', today()->addDays(30))
            ->count();

        $this->command->info('داده‌های دمو افغانستان ایجاد شد: '.count($trips).' سفر، '.Booking::count().' بلیت.');
        $this->command->info("سفرهای قابل رزرو (امروز تا ۳۰ روز): {$futureTrips}");
        $this->command->info('آژانس تست: agency@test.com / password — موجودی کیف پول: '.$mainAgency->fresh()->wallet_balance);
    }

    private function cleanupPreviousDemoData(): void
    {
        Booking::where('booking_reference', 'like', 'BK-%')->delete();
        Trip::where('trip_code', 'like', 'TRP-%')->each(function (Trip $trip) {
            $trip->tripSeats()->delete();
            $trip->delete();
        });
    }

    private function seedExtraAgencies(): array
    {
        $scenarios = [
            [
                'email' => 'herat-agency@test.com',
                'name' => 'آژانس سفر هرات',
                'city' => 'هرات',
                'phone' => '0700111222',
                'address' => 'هرات، چهارراه مالک، سرک ۱۵',
                'wallet_balance' => 750000,
            ],
            [
                'email' => 'mazar-agency@test.com',
                'name' => 'آژانس مسافربری مزار',
                'city' => 'مزار شریف',
                'phone' => '0700333444',
                'address' => 'مزار شریف، شهرک خیرخواه',
                'wallet_balance' => 500000,
            ],
        ];

        $agencies = [];
        foreach ($scenarios as $data) {
            $agencies[] = Agency::updateOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['name'],
                    'phone' => $data['phone'],
                    'telephone' => $data['phone'],
                    'address' => $data['address'],
                    'city' => $data['city'],
                    'license_number' => 'AG-'.strtoupper(Str::random(6)),
                    'status' => 'approved',
                    'kyc_status' => 'approved',
                    'kyc_submitted_at' => now()->subMonths(2),
                    'kyc_approved_at' => now()->subMonths(2),
                    'wallet_balance' => $data['wallet_balance'],
                    'establishment_date' => now()->subYears(3)->toDateString(),
                    'tazkira_number' => (string) random_int(1000000000, 9999999999),
                    'gender' => 'male',
                    'birth_date' => now()->subYears(30)->toDateString(),
                ]
            );
        }

        return $agencies;
    }

    private function seedTrips(Company $company, User $creator): array
    {
        $routes = Route::where('company_id', $company->id)
            ->where('is_active', true)
            ->with(['originCity', 'destinationCity'])
            ->get();
        $vehicles = Vehicle::where('company_id', $company->id)->where('status', 'active')->get()->values();
        $drivers = Driver::where('company_id', $company->id)->where('status', 'active')->get()->values();
        $terminalsByCity = Terminal::where('company_id', $company->id)
            ->where('is_active', true)
            ->get()
            ->groupBy('city_id');

        if ($routes->isEmpty()) {
            $this->command->warn('مسیر فعالی یافت نشد.');

            return [];
        }

        if ($vehicles->isEmpty()) {
            $this->command->warn('اتوبوس فعالی یافت نشد.');

            return [];
        }

        $departureHours = ['06:00', '08:30', '11:00', '14:00', '16:30', '18:30', '21:00'];
        $trips = [];
        $counter = 1;
        $now = Carbon::now(config('app.timezone', 'Asia/Kabul'));

        // گذشته: برای تاریخچه و گزارش‌ها (۱ سفر در روز)
        for ($dayOffset = -28; $dayOffset < 0; $dayOffset++) {
            $date = today()->addDays($dayOffset);
            $route = $routes[(($dayOffset % $routes->count()) + $routes->count()) % $routes->count()];
            $vehicle = $vehicles[abs($dayOffset) % $vehicles->count()];
            $driver = $drivers->isNotEmpty() ? $drivers[abs($dayOffset) % $drivers->count()] : null;
            $hour = $departureHours[abs($dayOffset) % count($departureHours)];

            $status = match (true) {
                $dayOffset < -1 => 'completed',
                default => 'departed',
            };

            if ($dayOffset === -3 && $counter % 7 === 0) {
                $status = 'cancelled';
            }

            $trip = $this->createDemoTrip(
                $company,
                $creator,
                $route,
                $vehicle,
                $driver,
                $terminalsByCity,
                $date,
                $hour,
                $status,
                $counter
            );

            if ($trip) {
                $trips[] = $trip;
                $counter++;
            }
        }

        // امروز تا ۳۰ روز آینده: همه مسیرهای فعال × چند ساعت حرکت
        for ($dayOffset = 0; $dayOffset <= 30; $dayOffset++) {
            $date = today()->addDays($dayOffset);

            foreach ($routes as $routeIndex => $route) {
                // روزانه ۲ تا ۴ حرکت روی هر مسیر (چرخشی روی ساعات)
                $slotsPerRoute = 2 + ($routeIndex % 3); // 2, 3 یا 4
                for ($slot = 0; $slot < $slotsPerRoute; $slot++) {
                    $hourIndex = ($dayOffset + $routeIndex + $slot * 2) % count($departureHours);
                    $hour = $departureHours[$hourIndex];

                    // سفرهای امروز که زمان حرکت‌شان گذشته را رد کن
                    if ($dayOffset === 0) {
                        $departureAt = $date->copy()->setTimeFromTimeString($hour.':00');
                        if ($departureAt->lte($now->copy()->addMinutes(30))) {
                            continue;
                        }
                    }

                    $vehicle = $vehicles[($dayOffset + $routeIndex + $slot) % $vehicles->count()];
                    $driver = $drivers->isNotEmpty()
                        ? $drivers[($dayOffset + $routeIndex + $slot) % $drivers->count()]
                        : null;

                    $trip = $this->createDemoTrip(
                        $company,
                        $creator,
                        $route,
                        $vehicle,
                        $driver,
                        $terminalsByCity,
                        $date,
                        $hour,
                        'scheduled',
                        $counter
                    );

                    if ($trip) {
                        $trips[] = $trip;
                        $counter++;
                    }
                }
            }
        }

        $futureCount = collect($trips)->filter(fn (Trip $t) => $t->status === 'scheduled' && $t->departure_date->gte(today()))->count();
        $this->command->info("سفرها: ".count($trips)." کل — از این تعداد {$futureCount} سفر آینده (امروز تا ۳۰ روز).");

        return $trips;
    }

    private function createDemoTrip(
        Company $company,
        User $creator,
        Route $route,
        Vehicle $vehicle,
        ?Driver $driver,
        $terminalsByCity,
        Carbon $date,
        string $hour,
        string $status,
        int $counter
    ): ?Trip {
        $originCityId = $route->origin_city_id;
        $destCityId = $route->destination_city_id;
        $departureTerminal = $terminalsByCity->get($originCityId)?->first();
        $arrivalTerminal = $terminalsByCity->get($destCityId)?->first();

        $durationMinutes = max(90, (int) ($route->estimated_duration_min ?: 360));
        $arrivalTime = Carbon::parse($hour)->addMinutes($durationMinutes)->format('H:i');

        $distanceKm = (float) ($route->distance_km ?: 300);
        $basePrice = (int) round(max(800, min(3500, 700 + ($distanceKm * 2.2))));
        if (stripos((string) $vehicle->bus_type, 'VIP') !== false) {
            $basePrice = (int) round($basePrice * 1.25);
        }

        $totalSeats = (int) ($vehicle->seat_capacity ?: 40);
        $tripCode = sprintf('TRP%s%04d', $date->format('ymd'), $counter);

        $trip = Trip::withoutEvents(function () use (
            $company,
            $creator,
            $route,
            $vehicle,
            $driver,
            $departureTerminal,
            $arrivalTerminal,
            $date,
            $hour,
            $arrivalTime,
            $basePrice,
            $totalSeats,
            $status,
            $tripCode,
            $durationMinutes
        ) {
            return Trip::updateOrCreate(
                [
                    'company_id' => $company->id,
                    'trip_code' => $tripCode,
                ],
                [
                    'route_id' => $route->id,
                    'vehicle_id' => $vehicle->id,
                    'driver_id' => $driver?->id,
                    'departure_terminal_id' => $departureTerminal?->id,
                    'arrival_terminal_id' => $arrivalTerminal?->id,
                    'bus_number' => $vehicle->bus_number,
                    'bus_type' => $vehicle->bus_type,
                    'trip_type' => 'one_way',
                    'departure_date' => $date->toDateString(),
                    'departure_time' => $hour,
                    'arrival_time' => $arrivalTime,
                    'boarding_time_minutes' => 30,
                    'check_in_time_minutes' => 45,
                    'base_price' => $basePrice,
                    'price' => $basePrice,
                    'child_price' => (int) round($basePrice * 0.7),
                    'agent_commission_percent' => 5,
                    'tax_percentage' => 0,
                    'total_seats' => $totalSeats,
                    'available_seats' => $totalSeats,
                    'reserved_seats' => 0,
                    'blocked_seats' => 0,
                    'status' => $status,
                    'is_active' => $status !== 'cancelled',
                    'is_agency_booking' => true,
                    'is_online_booking' => true,
                    'allow_cancellation' => true,
                    'cancellation_hours' => 6,
                    'booking_starts_at' => null,
                    'booking_ends_at' => null,
                    'notes_public' => sprintf(
                        'سفر %s ← %s — مدت تقریبی %d ساعت',
                        $route->originCity?->name ?? 'مبدا',
                        $route->destinationCity?->name ?? 'مقصد',
                        (int) ceil($durationMinutes / 60)
                    ),
                    'created_by' => $creator->id,
                    'updated_by' => $creator->id,
                ]
            );
        });

        // صندلی‌ها را از نو بساز تا نقشه کامل و آزاد باشد
        $trip->tripSeats()->delete();
        $this->ensureTripSeats($trip, $totalSeats, (float) $basePrice);
        $trip->update(['available_seats' => $totalSeats, 'reserved_seats' => 0, 'blocked_seats' => 0]);

        return $trip->fresh(['route.originCity', 'route.destinationCity', 'tripSeats']);
    }

    private function seedBookings($agencies, Company $company, ?User $issuer, array $trips): void
    {
        $bookingCounter = 1;
        $statuses = ['confirmed', 'confirmed', 'confirmed', 'completed', 'cancelled', 'pending'];

        foreach ($trips as $tripIndex => $trip) {
            if ($trip->status === 'cancelled') {
                continue;
            }

            $isFuture = $trip->departure_date->gte(today()) && $trip->status === 'scheduled';

            // گذشته: پر کردن بخشی از صندلی‌ها برای گزارش
            // آینده: حداکثر ۱–۲ صندلی اشغال — بقیه آزاد برای تست صدور بلیت
            if ($isFuture) {
                $seatsToBook = ($tripIndex % 4 === 0) ? 1 : 0;
            } else {
                $seatsToBook = min(3 + ($tripIndex % 5), max(1, (int) floor($trip->total_seats * 0.35)));
            }

            if ($seatsToBook === 0) {
                continue;
            }

            $freeSeats = $trip->tripSeats()->where('status', 'free')->orderBy('seat_no')->limit($seatsToBook)->get();

            if ($freeSeats->isEmpty()) {
                continue;
            }

            $agency = $agencies[$tripIndex % $agencies->count()];
            $daysAgoBooking = max(0, today()->diffInDays(Carbon::parse($trip->departure_date), false) * -1 + rand(1, 5));
            $bookedAt = now()->subDays(min(28, $daysAgoBooking))->setTime(rand(8, 20), rand(0, 59));

            foreach ($freeSeats as $seatIndex => $tripSeat) {
                if ($isFuture) {
                    $status = 'confirmed';
                } else {
                    $status = $statuses[($tripIndex + $seatIndex) % count($statuses)];
                    if ($trip->departure_date->isPast() && $status === 'pending') {
                        $status = 'completed';
                    }
                }

                $price = (float) ($tripSeat->seat_metadata['price'] ?? $trip->base_price);
                $discount = $seatIndex % 4 === 0 ? round($price * 0.05, 2) : 0;
                $tax = round(($price - $discount) * 0.02, 2);
                $final = $price - $discount + $tax;

                $passengerName = $this->randomAfghanName();
                $reference = 'BK-'.now()->format('Ymd').'-'.str_pad((string) $bookingCounter, 5, '0', STR_PAD_LEFT);
                $pnr = strtoupper(Str::random(6));

                $booking = Booking::create([
                    'agency_id' => $agency->id,
                    'operator_id' => $company->id,
                    'trip_id' => $trip->id,
                    'seat_id' => $tripSeat->id,
                    'passenger_name' => $passengerName,
                    'passenger_phone' => '07'.random_int(10000000, 99999999),
                    'passenger_national_id' => (string) random_int(1000000000, 9999999999),
                    'passenger_gender' => $seatIndex % 3 === 0 ? 'female' : 'male',
                    'booking_reference' => $reference,
                    'pnr' => $pnr,
                    'pnr_code' => $pnr,
                    'total_amount' => $price,
                    'discount_amount' => $discount,
                    'tax_amount' => $tax,
                    'final_amount' => $final,
                    'status' => $status,
                    'payment_method' => 'wallet',
                    'payment_status' => in_array($status, ['cancelled', 'pending']) ? 'pending' : 'completed',
                    'financial_status' => $status === 'cancelled' ? 'refund_pending' : 'paid_by_agency',
                    'agency_commission' => in_array($status, ['confirmed', 'completed'])
                        ? round($final * ((float) ($trip->agent_commission_percent ?? 5) / 100), 2)
                        : 0,
                    'company_commission' => in_array($status, ['confirmed', 'completed'])
                        ? round($final * (1 - ((float) ($trip->agent_commission_percent ?? 5) / 100)), 2)
                        : 0,
                    'booking_type' => 'regular',
                    'booking_date' => $bookedAt,
                    'issued_at' => in_array($status, ['confirmed', 'completed']) ? $bookedAt->copy()->addMinutes(5) : null,
                    'confirmed_at' => in_array($status, ['confirmed', 'completed']) ? $bookedAt->copy()->addMinutes(10) : null,
                    'cancelled_at' => $status === 'cancelled' ? $bookedAt->copy()->addHours(2) : null,
                    'completed_at' => $status === 'completed' ? $trip->departure_date->copy()->addHours(8) : null,
                    'cancellation_reason' => $status === 'cancelled' ? 'درخواست مسافر' : null,
                    'created_by' => $issuer?->id,
                    'issued_by' => $issuer?->id,
                ]);

                $tripSeat->update([
                    'status' => $status === 'cancelled' ? 'free' : 'paid',
                    'booking_id' => $status === 'cancelled' ? null : $booking->id,
                ]);

                $bookingCounter++;
            }

            $trip->refresh();
            $paidCount = $trip->tripSeats()->whereIn('status', ['paid', 'booked', 'hold'])->count();
            $trip->update([
                'available_seats' => max(0, $trip->total_seats - $paidCount),
            ]);
        }
    }

    private function seedWalletActivity($agencies, ?User $admin): void
    {
        foreach ($agencies as $index => $agency) {
            TopupRequest::updateOrCreate(
                [
                    'agency_id' => $agency->id,
                    'amount' => 200000 + ($index * 50000),
                    'status' => 'pending',
                ],
                [
                    'notes' => 'درخواست شارژ کیف پول — '.($agency->city ?? 'کابل'),
                    'payment_method' => 'bank_transfer',
                    'bank_name' => 'بانک افغانستان',
                    'reference_number' => 'REF-'.random_int(100000, 999999),
                    'priority' => 'normal',
                ]
            );

            TopupRequest::updateOrCreate(
                [
                    'agency_id' => $agency->id,
                    'amount' => 500000,
                    'status' => 'approved',
                ],
                [
                    'notes' => 'شارژ تأییدشده ماه گذشته',
                    'payment_method' => 'bank_transfer',
                    'processed_by' => $admin?->id,
                    'processed_at' => now()->subDays(15),
                    'bank_name' => 'بانک ملی افغانستان',
                    'reference_number' => 'REF-'.random_int(100000, 999999),
                ]
            );

            WalletTransaction::updateOrCreate(
                [
                    'agency_id' => $agency->id,
                    'reference' => 'DEMO-CREDIT-'.$agency->id,
                ],
                [
                    'type' => 'credit',
                    'amount' => 500000,
                    'balance_after' => $agency->wallet_balance,
                    'description' => 'شارژ کیف پول آژانس',
                    'status' => 'completed',
                    'processed_by' => $admin?->id,
                    'is_automated' => false,
                ]
            );

            WalletTransaction::updateOrCreate(
                [
                    'agency_id' => $agency->id,
                    'reference' => 'DEMO-DEBIT-'.$agency->id,
                ],
                [
                    'type' => 'debit',
                    'amount' => 45000 + ($index * 10000),
                    'balance_after' => max(0, $agency->wallet_balance - 45000),
                    'description' => 'کسر بابت صدور بلیت',
                    'status' => 'completed',
                    'processed_by' => $admin?->id,
                    'is_automated' => true,
                ]
            );
        }
    }

    private function seedSupportTickets(?User $agencyUser, ?User $transportUser, ?User $admin): void
    {
        $tickets = [
            [
                'user_id' => $agencyUser?->id,
                'panel' => 'agency',
                'subject' => 'مشکل در دانلود PDF بلیت',
                'message' => 'بلیت تأییدشده دانلود نمی‌شود. لطفاً بررسی کنید.',
                'status' => 'open',
            ],
            [
                'user_id' => $agencyUser?->id,
                'panel' => 'agency',
                'subject' => 'درخواست افزایش سقف کیف پول',
                'message' => 'آژانس ما حجم فروش بالایی دارد و به سقف بیشتر نیاز داریم.',
                'status' => 'in_progress',
                'admin_reply' => 'درخواست شما در حال بررسی است.',
            ],
            [
                'user_id' => $transportUser?->id,
                'panel' => 'transport',
                'subject' => 'به‌روزرسانی اطلاعات ناوگان',
                'message' => 'یک اتوبوس جدید به ناوگان اضافه شده و نیاز به تأیید دارد.',
                'status' => 'open',
            ],
            [
                'user_id' => $admin?->id,
                'panel' => 'admin',
                'subject' => 'گزارش ماهانه پلتفرم',
                'message' => 'یادآوری بررسی گزارش ماهانه فروش.',
                'status' => 'closed',
                'admin_reply' => 'بررسی شد.',
            ],
        ];

        foreach ($tickets as $ticket) {
            if (! $ticket['user_id']) {
                continue;
            }

            SupportTicket::updateOrCreate(
                [
                    'user_id' => $ticket['user_id'],
                    'subject' => $ticket['subject'],
                ],
                array_merge($ticket, [
                    'created_at' => now()->subDays(rand(1, 20)),
                    'updated_at' => now()->subDays(rand(0, 5)),
                ])
            );
        }
    }

    private function randomAfghanName(): string
    {
        return $this->afghanFirstNames[array_rand($this->afghanFirstNames)]
            .' '
            .$this->afghanLastNames[array_rand($this->afghanLastNames)];
    }

    private function ensureTripSeats(Trip $trip, int $totalSeats, float $basePrice): void
    {
        $isVipBus = stripos((string) $trip->bus_type, 'VIP') !== false;
        $seatsPerRow = 10;
        $rows = (int) ceil($totalSeats / $seatsPerRow);
        $seatNumber = 1;

        for ($row = 1; $row <= $rows; $row++) {
            $seatsInThisRow = min($seatsPerRow, $totalSeats - ($row - 1) * $seatsPerRow);

            for ($col = 1; $col <= $seatsInThisRow; $col++) {
                $isVipSeat = $isVipBus ? ($seatNumber <= 6) : ($seatNumber <= 4);
                $position = 'middle';
                if ($col === 1 || $col === $seatsInThisRow) {
                    $position = 'window';
                } elseif ($col === (int) ceil($seatsInThisRow / 2) || $col === (int) ceil($seatsInThisRow / 2) + 1) {
                    $position = 'aisle';
                }

                TripSeat::create([
                    'trip_id' => $trip->id,
                    'seat_no' => (string) $seatNumber,
                    'status' => 'free',
                    'seat_metadata' => [
                        'type' => $isVipSeat ? 'vip' : 'standard',
                        'position' => $position,
                        'row' => $row,
                        'column' => $col,
                        'price' => $basePrice + ($isVipSeat ? 200 : 0),
                        'accessible' => false,
                        'power_outlet' => $isVipSeat,
                        'wifi' => $isVipSeat,
                        'amenities' => $isVipSeat ? ['power_outlet', 'wifi'] : [],
                    ],
                ]);

                $seatNumber++;
            }
        }
    }
}

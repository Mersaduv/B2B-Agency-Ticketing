<?php

namespace Database\Seeders;

use App\Models\Agency;
use App\Models\Booking;
use App\Models\BookingPassenger;
use App\Models\City;
use App\Models\Company;
use App\Models\Driver;
use App\Models\Manifest;
use App\Models\ReconciliationCase;
use App\Models\Role;
use App\Models\Route;
use App\Models\SettlementRun;
use App\Models\SupportTicket;
use App\Models\Terminal;
use App\Models\TopupRequest;
use App\Models\Trip;
use App\Models\TripSeat;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WalletTransaction;
use App\Services\SettlementService;
use Carbon\Carbon;
use Database\Seeders\Coordinated\IntegrityVerifier;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * سیدر هماهنگ ۲۸روزه (−۱۴ تا +۱۴) برای سه پنل.
 * لجر کیف‌پول با فروش/شارژ/استرداد هم‌تراز است و هر روز اعتبارسنجی می‌شود.
 */
class CoordinatedDemoSeeder extends Seeder
{
    private IntegrityVerifier $verifier;

    private Company $mainCompany;

    private User $transportUser;

    private User $adminUser;

    private User $agencyManager;

    /** @var Collection<int, Agency> */
    private Collection $agencies;

    /** @var array<int, User> */
    private array $agencyIssuers = [];

    private int $bookingSeq = 1;

    private int $tripSeq = 1;

    private array $firstNames = ['احمد', 'محمد', 'علی', 'حسین', 'رضا', 'فاطمه', 'مریم', 'زهرا', 'نرگس', 'سمیعه', 'عمر', 'یوسف'];

    private array $lastNames = ['رحیمی', 'کریمی', 'احمدی', 'نوری', 'محمدی', 'حسینی', 'اکبری', 'جعفری', 'صادقی', 'امینی', 'رضایی'];

    public function run(): void
    {
        $this->verifier = new IntegrityVerifier;

        $this->command?->info('=== شروع سیدر هماهنگ ۲۸روزه ===');

        $this->resolveCoreActors();
        $this->seedSisterOrganizations();
        $this->seedStaffUsers();
        $this->call(TransportFleetSeeder::class);
        $this->seedInitialWallets();

        $dayErrors = [];
        for ($offset = -14; $offset <= 14; $offset++) {
            $date = today()->addDays($offset);
            $this->seedDay($date, $offset);
            $errors = $this->verifier->verifyDay($date->toDateString());
            if ($errors) {
                $dayErrors[$date->toDateString()] = $errors;
                foreach ($errors as $error) {
                    $this->command?->error("  [{$date->toDateString()}] {$error}");
                }
                throw new \RuntimeException("اختلاف داده در روز {$date->toDateString()} — سیدر متوقف شد.");
            }
            $this->command?->info("✓ روز {$date->toDateString()} (offset {$offset}) بدون اختلاف");
        }

        $this->seedManifests();
        $this->seedSettlements();
        $this->seedReconciliationAndSupport();

        $walletErrors = $this->verifier->verifyWallets($this->agencies);
        $globalErrors = $this->verifier->verifyGlobal();
        $all = array_merge($walletErrors, $globalErrors);
        if ($all) {
            foreach ($all as $error) {
                $this->command?->error($error);
            }
            throw new \RuntimeException('اعتبارسنجی نهایی ناموفق بود.');
        }

        $this->printSummary();
    }

    private function resolveCoreActors(): void
    {
        $this->mainCompany = Company::where('email', 'transport@test.com')->firstOrFail();
        $this->transportUser = User::where('email', 'transport@test.com')->firstOrFail();
        $this->adminUser = User::where('email', 'superadmin@example.com')->firstOrFail();
        $this->agencyManager = User::where('email', 'agency@test.com')->firstOrFail();

        $mainAgency = Agency::where('email', 'agency@test.com')->firstOrFail();
        $mainAgency->update([
            'name' => 'آژانس کابل اکسپرس',
            'city' => 'کابل',
            'address' => 'کابل، ناحیه ۱۰، سرک میوند',
            'status' => 'approved',
            'kyc_status' => 'approved',
            'wallet_balance' => 0,
        ]);

        $this->mainCompany->update([
            'name' => 'شرکت حمل‌ونقل آریانا سفر',
            'city' => 'کابل',
            'address' => 'کابل، ناحیه ۵، جاده فرودگاه',
            'verification_status' => 'approved',
            'is_active' => true,
            'default_commission_percent' => 5,
        ]);

        $this->agencies = collect([$mainAgency]);
        $this->agencyIssuers[$mainAgency->id] = $this->agencyManager;
    }

    private function seedSisterOrganizations(): void
    {
        $agencyRole = Role::where('display_name', 'مدیر آژانس')->first();

        $extraAgencies = [
            [
                'email' => 'herat-agency@test.com',
                'name' => 'آژانس سفر هرات',
                'city' => 'هرات',
                'phone' => '0700111222',
                'address' => 'هرات، چهارراه مالک، سرک ۱۵',
                'wallet' => 1200000,
                'manager' => ['email' => 'herat.manager@test.com', 'name' => 'مدیر آژانس هرات', 'user' => 'herat_mgr'],
            ],
            [
                'email' => 'mazar-agency@test.com',
                'name' => 'آژانس مسافربری مزار',
                'city' => 'مزار شریف',
                'phone' => '0700333444',
                'address' => 'مزار شریف، شهرک خیرخواه',
                'wallet' => 900000,
                'manager' => ['email' => 'mazar.manager@test.com', 'name' => 'مدیر آژانس مزار', 'user' => 'mazar_mgr'],
            ],
            [
                'email' => 'kandahar-agency@test.com',
                'name' => 'آژانس راه ابریشم قندهار',
                'city' => 'قندهار',
                'phone' => '0700777888',
                'address' => 'قندهار، سرک کابل، مارکت مرکزی',
                'wallet' => 1100000,
                'manager' => ['email' => 'kandahar.manager@test.com', 'name' => 'مدیر آژانس قندهار', 'user' => 'kdh_mgr'],
            ],
            [
                'email' => 'jalalabad-agency@test.com',
                'name' => 'آژانس ننگرهار سفر',
                'city' => 'جلال‌آباد',
                'phone' => '0700888999',
                'address' => 'جلال‌آباد، دروازه لعل‌پور',
                'wallet' => 950000,
                'manager' => ['email' => 'jalalabad.manager@test.com', 'name' => 'مدیر آژانس جلال‌آباد', 'user' => 'jbd_mgr'],
            ],
            [
                'email' => 'kunduz-agency@test.com',
                'name' => 'آژانس شمال کندز',
                'city' => 'کندز',
                'phone' => '0700999001',
                'address' => 'کندز، شهرک اسپین زر',
                'wallet' => 850000,
                'manager' => ['email' => 'kunduz.manager@test.com', 'name' => 'مدیر آژانس کندز', 'user' => 'kdz_mgr'],
            ],
            [
                'email' => 'ghazni-agency@test.com',
                'name' => 'آژانس غزنی مسافر',
                'city' => 'غزنی',
                'phone' => '0700999002',
                'address' => 'غزنی، چهارراه پغمان',
                'wallet' => 800000,
                'manager' => ['email' => 'ghazni.manager@test.com', 'name' => 'مدیر آژانس غزنی', 'user' => 'gzn_mgr'],
            ],
            [
                'email' => 'bamiyan-agency@test.com',
                'name' => 'آژانس بامیان گردشگری',
                'city' => 'بامیان',
                'phone' => '0700999003',
                'address' => 'بامیان، نزدیک میدان شهر',
                'wallet' => 750000,
                'manager' => ['email' => 'bamiyan.manager@test.com', 'name' => 'مدیر آژانس بامیان', 'user' => 'bmn_mgr'],
            ],
        ];

        foreach ($extraAgencies as $data) {
            $agency = Agency::updateOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['name'],
                    'phone' => $data['phone'],
                    'telephone' => $data['phone'],
                    'address' => $data['address'],
                    'city' => $data['city'],
                    'license_number' => 'AG-'.strtoupper(substr(md5($data['email']), 0, 6)),
                    'status' => 'approved',
                    'kyc_status' => 'approved',
                    'kyc_submitted_at' => now()->subMonths(3),
                    'kyc_approved_at' => now()->subMonths(3),
                    'wallet_balance' => 0,
                    'establishment_date' => now()->subYears(4)->toDateString(),
                    'tazkira_number' => (string) random_int(1000000000, 9999999999),
                    'gender' => 'male',
                    'birth_date' => now()->subYears(38)->toDateString(),
                ]
            );

            $manager = User::updateOrCreate(
                ['email' => $data['manager']['email']],
                [
                    'name' => $data['manager']['user'],
                    'fullname' => $data['manager']['name'],
                    'username' => $data['manager']['user'],
                    'phone_number' => $data['phone'],
                    'password' => Hash::make('password'),
                    'agency_id' => $agency->id,
                    'role' => 'agency_manager',
                    'status' => 'active',
                    'email_verified_at' => now(),
                ]
            );
            if ($agencyRole) {
                $manager->roles()->sync([$agencyRole->id]);
            }

            $this->agencies->push($agency);
            $this->agencyIssuers[$agency->id] = $manager;
        }

        // آژانس در انتظار KYC — فقط برای پنل ادمین
        Agency::updateOrCreate(
            ['email' => 'pending-agency@test.com'],
            [
                'name' => 'آژانس تازه قندهار',
                'phone' => '0700555666',
                'telephone' => '0700555666',
                'address' => 'قندهار، مرکز شهر',
                'city' => 'قندهار',
                'license_number' => 'AG-PENDING1',
                'status' => 'pending',
                'kyc_status' => 'under_review',
                'kyc_submitted_at' => now()->subDays(2),
                'wallet_balance' => 0,
                'establishment_date' => now()->subYear()->toDateString(),
                'tazkira_number' => '2222333344',
                'gender' => 'male',
                'birth_date' => now()->subYears(32)->toDateString(),
            ]
        );

        // شرکت حمل دوم — تأییدشده جزئی برای لیست ادمین
        Company::updateOrCreate(
            ['email' => 'balkh-transit@test.com'],
            [
                'name' => 'حمل‌ونقل بلخ ترانزیت',
                'phone' => '0799111222',
                'telephone' => '0799111222',
                'address' => 'مزار شریف، سرک هرات',
                'city' => 'مزار شریف',
                'license_number' => 'TR-BALKH-01',
                'type' => 'transport',
                'is_active' => true,
                'verification_status' => 'under_review',
                'verification_submitted_at' => now()->subDays(5),
                'establishment_date' => now()->subYears(2)->toDateString(),
                'tazkira_number' => '5555666677',
                'gender' => 'male',
                'birth_date' => now()->subYears(45)->toDateString(),
                'default_commission_percent' => 6,
            ]
        );
    }

    private function seedStaffUsers(): void
    {
        $agentRole = Role::where('display_name', 'کارمند آژانس')->first();
        $counterRole = Role::where('display_name', 'صندوق‌دار')->first();
        $opsRole = Role::where('display_name', 'مدیر عملیات حمل‌ونقل')->first();

        $mainAgency = $this->agencies->first();

        $agent = User::updateOrCreate(
            ['email' => 'agency.agent@test.com'],
            [
                'name' => 'agency_agent',
                'fullname' => 'کارمند صدور بلیت کابل',
                'username' => 'agency_agent',
                'phone_number' => '0700123001',
                'password' => Hash::make('password'),
                'agency_id' => $mainAgency->id,
                'role' => 'agency_agent',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );
        if ($agentRole) {
            $agent->roles()->sync([$agentRole->id]);
        }

        $counter = User::updateOrCreate(
            ['email' => 'agency.counter@test.com'],
            [
                'name' => 'agency_counter',
                'fullname' => 'صندوق‌دار آژانس کابل',
                'username' => 'agency_counter',
                'phone_number' => '0700123002',
                'password' => Hash::make('password'),
                'agency_id' => $mainAgency->id,
                'role' => 'agency_counter',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );
        if ($counterRole) {
            $counter->roles()->sync([$counterRole->id]);
        }

        $ops = User::updateOrCreate(
            ['email' => 'transport.ops@test.com'],
            [
                'name' => 'transport_ops',
                'fullname' => 'مدیر عملیات آریانا سفر',
                'username' => 'transport_ops',
                'phone_number' => '0798000111',
                'password' => Hash::make('password'),
                'company_id' => $this->mainCompany->id,
                'role' => 'transport_manager',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );
        if ($opsRole) {
            $ops->roles()->sync([$opsRole->id]);
        }
    }

    private function seedInitialWallets(): void
    {
        // موجودی اولیه کافی برای فروش ۲۸روزه — topup تأییدشده + لجر
        $opening = [
            'agency@test.com' => 2500000,
            'herat-agency@test.com' => 1200000,
            'mazar-agency@test.com' => 900000,
            'kandahar-agency@test.com' => 1100000,
            'jalalabad-agency@test.com' => 950000,
            'kunduz-agency@test.com' => 850000,
            'ghazni-agency@test.com' => 800000,
            'bamiyan-agency@test.com' => 750000,
        ];

        foreach ($this->agencies as $index => $agency) {
            $amount = $opening[$agency->email] ?? 800000;
            $openedAt = today()->subDays(15)->setTime(9, min(50, $index * 3));

            $topup = TopupRequest::create([
                'agency_id' => $agency->id,
                'amount' => $amount,
                'status' => 'approved',
                'notes' => 'شارژ اولیه برای شروع عملیات — '.$agency->name,
                'payment_method' => 'bank_transfer',
                'bank_name' => 'بانک ملی افغانستان',
                'account_number' => 'AF-'.str_pad((string) $agency->id, 6, '0', STR_PAD_LEFT),
                'reference_number' => 'OPEN-'.$agency->id.'-'.today()->format('ymd'),
                'priority' => 'normal',
                'processed_by' => $this->adminUser->id,
                'processed_at' => $openedAt,
                'created_at' => $openedAt->copy()->subHours(2),
                'updated_at' => $openedAt,
            ]);

            $this->ledgerCredit(
                $agency,
                (float) $amount,
                'شارژ اولیه کیف پول — تأیید ادمین',
                ['topup_request_id' => $topup->id, 'kind' => 'opening_balance'],
                $openedAt,
                $this->adminUser->id
            );
        }
    }

    private function seedDay(Carbon $date, int $offset): void
    {
        // شارژ میان‌دوره روی بعضی روزهای گذشته
        if (in_array($offset, [-12, -9, -6, -3], true)) {
            $agency = $this->agencies[$this->mod(abs($offset), $this->agencies->count())];
            $this->approveTopup(
                $agency,
                250000 + ($this->mod(abs($offset), 4) * 50000),
                $date->copy()->setTime(10, 30),
                'شارژ میان‌دوره فروش — '.$agency->name
            );
        }

        // درخواست در انتظار برای روزهای اخیر/آینده نزدیک
        if (in_array($offset, [-1, 0, 2], true)) {
            $agency = $this->agencies[$offset === 2 ? 2 % $this->agencies->count() : 0];
            TopupRequest::create([
                'agency_id' => $agency->id,
                'amount' => 150000 + abs($offset) * 25000,
                'status' => 'pending',
                'notes' => 'درخواست شارژ برای پوشش فروش پیش‌رو',
                'payment_method' => 'bank_transfer',
                'bank_name' => 'بانک افغانستان',
                'reference_number' => 'PEND-'.$date->format('ymd').'-'.$agency->id,
                'priority' => $offset === 0 ? 'high' : 'normal',
                'created_at' => $date->copy()->setTime(11, 0),
                'updated_at' => $date->copy()->setTime(11, 0),
            ]);
        }

        if ($offset === -7) {
            TopupRequest::create([
                'agency_id' => $this->agencies->first()->id,
                'amount' => 100000,
                'status' => 'rejected',
                'notes' => 'رسید نامعتبر',
                'rejection_reason' => 'شماره پیگیری بانکی با رسید مطابقت ندارد',
                'payment_method' => 'bank_transfer',
                'bank_name' => 'بانک ملی افغانستان',
                'reference_number' => 'REJ-'.$date->format('ymd'),
                'priority' => 'normal',
                'processed_by' => $this->adminUser->id,
                'processed_at' => $date->copy()->setTime(16, 0),
                'created_at' => $date->copy()->setTime(9, 0),
                'updated_at' => $date->copy()->setTime(16, 0),
            ]);
        }

        $routes = Route::where('company_id', $this->mainCompany->id)
            ->where('is_active', true)
            ->with(['originCity', 'destinationCity'])
            ->orderBy('id')
            ->get();
        $vehicles = Vehicle::where('company_id', $this->mainCompany->id)->where('status', 'active')->orderBy('id')->get();
        $drivers = Driver::where('company_id', $this->mainCompany->id)->where('status', 'active')->orderBy('id')->get();
        $terminalsByCity = Terminal::where('company_id', $this->mainCompany->id)
            ->where('is_active', true)
            ->get()
            ->groupBy('city_id');

        if ($routes->isEmpty() || $vehicles->isEmpty()) {
            throw new \RuntimeException('ناوگان/مسیر برای سیدر روزانه آماده نیست.');
        }

        $slots = $this->slotsForDay($offset, $routes->count());

        // یک سفر لغو‌شده واقعی فقط در گذشته
        $cancelMorning = $offset < 0 && $this->mod($offset, 7) === 4;

        foreach ($slots as $slotIndex => $slot) {
            $route = $routes[$slot['routeIndex']];
            $vehicle = $vehicles[$this->mod($offset * 3 + $slotIndex, $vehicles->count())];
            $driver = $drivers->isNotEmpty()
                ? $drivers[$this->mod($offset * 3 + $slotIndex + 1, $drivers->count())]
                : null;

            $forceCancel = $cancelMorning && $slotIndex === 0;
            $status = $this->tripStatusForOffset($offset, $slotIndex, $forceCancel, $date, $slot['hour']);

            $trip = $this->createTrip(
                $date,
                $slot['hour'],
                $route,
                $vehicle,
                $driver,
                $terminalsByCity,
                $status
            );

            if ($status === 'cancelled') {
                continue;
            }

            $this->seedTripInventoryAndSales($trip, $date, $offset, $slotIndex);
        }
    }

    /**
     * گذشته: ۲ حرکت/روز برای گزارش.
     * امروز و آینده: روی همه مسیرهای فعال چند حرکت — آماده صدور بلیت.
     *
     * @return list<array{hour: string, routeIndex: int}>
     */
    private function slotsForDay(int $offset, int $routeCount): array
    {
        if ($routeCount < 1) {
            return [];
        }

        if ($offset < 0) {
            return [
                ['hour' => '07:30', 'routeIndex' => $this->mod(abs($offset), $routeCount)],
                ['hour' => '14:00', 'routeIndex' => $this->mod(abs($offset) + 2, $routeCount)],
            ];
        }

        // امروز تا +۱۴: پوشش کامل مسیرها + ساعات عصر/شب ثابت برای صدور آسان بلیت
        $morningHours = ['06:30', '08:00', '09:30'];
        $afternoonHours = ['12:30', '14:00', '15:30'];
        $slots = [];

        for ($routeIndex = 0; $routeIndex < $routeCount; $routeIndex++) {
            $slots[] = [
                'hour' => $morningHours[$this->mod($offset + $routeIndex, count($morningHours))],
                'routeIndex' => $routeIndex,
            ];
            $slots[] = [
                'hour' => $afternoonHours[$this->mod($offset + $routeIndex, count($afternoonHours))],
                'routeIndex' => $routeIndex,
            ];

            // همیشه دو حرکت عصر/شب — برای جستجوی آژانس در هر ساعت روز آماده باشد
            $slots[] = [
                'hour' => '18:30',
                'routeIndex' => $routeIndex,
            ];
            $slots[] = [
                'hour' => '21:00',
                'routeIndex' => $routeIndex,
            ];
        }

        return $slots;
    }

    private function tripStatusForOffset(
        int $offset,
        int $slotIndex,
        bool $forceCancel,
        ?Carbon $date = null,
        ?string $hour = null
    ): string {
        if ($forceCancel) {
            return 'cancelled';
        }

        if ($offset <= -2) {
            return 'completed';
        }
        if ($offset === -1) {
            return $slotIndex === 0 ? 'arrived' : 'departed';
        }
        if ($offset === 0 && $date && $hour) {
            $departureAt = $date->copy()->setTimeFromTimeString(strlen($hour) === 5 ? $hour.':00' : $hour);
            if ($departureAt->lt(now()->subHour())) {
                return 'completed';
            }
            if ($departureAt->lte(now()->addMinutes(45))) {
                return 'boarding';
            }

            return 'scheduled';
        }
        if ($offset === 0) {
            return $slotIndex === 0 ? 'boarding' : 'scheduled';
        }

        return 'scheduled';
    }

    private function createTrip(
        Carbon $date,
        string $hour,
        Route $route,
        Vehicle $vehicle,
        ?Driver $driver,
        Collection $terminalsByCity,
        string $status
    ): Trip {
        $departureTerminal = $terminalsByCity->get($route->origin_city_id)?->first();
        $arrivalTerminal = $terminalsByCity->get($route->destination_city_id)?->first();
        $durationMinutes = max(90, (int) ($route->estimated_duration_min ?: 360));
        $arrivalTime = Carbon::parse($hour)->addMinutes($durationMinutes)->format('H:i');
        $distanceKm = (float) ($route->distance_km ?: 300);
        $basePrice = (int) round(max(900, min(3800, 750 + ($distanceKm * 2.3))));
        if (stripos((string) $vehicle->bus_type, 'VIP') !== false) {
            $basePrice = (int) round($basePrice * 1.22);
        }

        $totalSeats = (int) ($vehicle->seat_capacity ?: 40);
        $seq = $this->tripSeq++;
        $tripCode = sprintf('CDN%s%04d', $date->format('ymd'), $seq);

        $trip = Trip::withoutEvents(function () use (
            $date, $hour, $route, $vehicle, $driver, $departureTerminal, $arrivalTerminal,
            $arrivalTime, $basePrice, $totalSeats, $status, $tripCode, $durationMinutes
        ) {
            return Trip::create([
                'company_id' => $this->mainCompany->id,
                'trip_code' => $tripCode,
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
                'notes_public' => sprintf(
                    'سفر %s ← %s — %s',
                    $route->originCity?->name ?? 'مبدا',
                    $route->destinationCity?->name ?? 'مقصد',
                    $hour
                ),
                'created_by' => $this->transportUser->id,
                'updated_by' => $this->transportUser->id,
            ]);
        });

        $this->buildSeats($trip, $totalSeats, (float) $basePrice);

        return $trip->fresh(['tripSeats', 'route.originCity', 'route.destinationCity']);
    }

    private function buildSeats(Trip $trip, int $totalSeats, float $basePrice): void
    {
        $isVipBus = stripos((string) $trip->bus_type, 'VIP') !== false;
        $seatsPerRow = 4;
        $rows = (int) ceil($totalSeats / $seatsPerRow);
        $seatNumber = 1;

        $rowsData = [];
        for ($row = 1; $row <= $rows; $row++) {
            $seatsInThisRow = min($seatsPerRow, $totalSeats - ($row - 1) * $seatsPerRow);
            for ($col = 1; $col <= $seatsInThisRow; $col++) {
                $isVipSeat = $isVipBus ? ($seatNumber <= 6) : ($seatNumber <= 4);
                $position = match ($col) {
                    1, $seatsInThisRow => 'window',
                    2, 3 => 'aisle',
                    default => 'middle',
                };
                $rowsData[] = [
                    'trip_id' => $trip->id,
                    'seat_no' => (string) $seatNumber,
                    'status' => 'free',
                    'seat_metadata' => json_encode([
                        'type' => $isVipSeat ? 'vip' : 'standard',
                        'position' => $position,
                        'row' => $row,
                        'column' => $col,
                        'price' => $basePrice + ($isVipSeat ? 200 : 0),
                        'accessible' => false,
                        'power_outlet' => $isVipSeat,
                        'wifi' => $isVipSeat,
                        'amenities' => $isVipSeat ? ['power_outlet', 'wifi'] : [],
                    ], JSON_UNESCAPED_UNICODE),
                    'created_at' => now(),
                    'updated_at' => now(),
                ];
                $seatNumber++;
            }
        }

        TripSeat::insert($rowsData);
    }

    private function seedTripInventoryAndSales(Trip $trip, Carbon $date, int $offset, int $slotIndex): void
    {
        $freeSeats = $trip->tripSeats()->where('status', 'free')->orderByRaw('CAST(seat_no AS UNSIGNED)')->get()->values();
        if ($freeSeats->isEmpty()) {
            return;
        }

        // مسدودسازی محدود — فقط نمونه برای UI، بقیه صندلی‌ها آزاد برای صدور بلیت
        if ($offset >= 1 && $this->mod($offset, 5) === 0 && $slotIndex === 0) {
            foreach ($freeSeats->take(1) as $seat) {
                $seat->update(['status' => 'blocked']);
            }
            $freeSeats = $trip->tripSeats()->where('status', 'free')->orderByRaw('CAST(seat_no AS UNSIGNED)')->get()->values();
        }

        // قفل موقت محدود روی چند سفر نزدیک
        if ($offset >= 0 && $offset <= 3 && $slotIndex === 2) {
            $agency = $this->agencies[$this->mod($offset, $this->agencies->count())];
            $holdSeat = $freeSeats->first();
            if ($holdSeat) {
                $holdSeat->update([
                    'status' => 'hold',
                    'held_by_agency_id' => $agency->id,
                    'hold_token' => 'HOLD-'.$trip->trip_code.'-'.$holdSeat->seat_no,
                    'hold_expires_at' => now()->addMinutes(25),
                ]);
                $freeSeats = $trip->tripSeats()->where('status', 'free')->orderByRaw('CAST(seat_no AS UNSIGNED)')->get()->values();
            }
        }

        // گذشته: فروش واقعی برای گزارش/تسویه — توزیع روی همه آژانس‌ها
        // آینده: فروش سبک تا صندلی برای صدور آزاد بماند
        $agencyCount = max(1, $this->agencies->count());
        if ($offset < 0) {
            // هر سفر گذشته حداقل به اندازه بخشی از آژانس‌ها فروش داشته باشد
            $targetSales = min(18, max(6, 6 + (abs($offset) % 5) + (int) floor($agencyCount / 2)));
        } elseif ($offset === 0) {
            $targetSales = $slotIndex === 0 ? min(3, $agencyCount) : 0;
        } else {
            // در آینده هر چند روز یک فروش سبک از آژانس‌های مختلف
            $targetSales = ($slotIndex === 0 && $this->mod($offset, 3) === 0) ? 1 : 0;
            if ($slotIndex === 1 && $this->mod($offset, 5) === 0) {
                $targetSales = 1;
            }
        }
        $targetSales = min($targetSales, $freeSeats->count());

        for ($i = 0; $i < $targetSales; $i++) {
            $seat = $freeSeats[$i];
            $agency = $this->agencies[$this->mod($offset + $i + $slotIndex, $agencyCount)];
            $issuer = $this->agencyIssuers[$agency->id] ?? $this->agencyManager;

            if ($offset >= 0) {
                // تاریخ صدور امروز — وارد دوره تسویه گذشته نشود
                $bookedAt = now()->subMinutes(30 + $i * 7 + $slotIndex);
            } else {
                $bookedAt = $date->copy()->subDays(min(2, abs($offset)))->setTime(9 + ($i % 8), 5 + ($i * 3) % 50);
            }

            $isRefunded = $offset < -1 && $i === 0 && $this->mod(abs($offset), 5) === 0;
            $this->createPaidBooking($trip, $seat, $agency, $issuer, $bookedAt, $offset, $isRefunded);
        }

        $trip->refresh();
        $counts = $trip->tripSeats()
            ->select('status', DB::raw('count(*) as c'))
            ->groupBy('status')
            ->pluck('c', 'status');

        $occupied = (int) ($counts['paid'] ?? 0) + (int) ($counts['booked'] ?? 0) + (int) ($counts['hold'] ?? 0);
        $blockedNow = (int) ($counts['blocked'] ?? 0);

        $trip->update([
            'available_seats' => max(0, (int) $trip->total_seats - $occupied - $blockedNow),
            'reserved_seats' => (int) ($counts['hold'] ?? 0),
            'blocked_seats' => $blockedNow,
        ]);
    }

    private function createPaidBooking(
        Trip $trip,
        TripSeat $seat,
        Agency $agency,
        User $issuer,
        Carbon $bookedAt,
        int $offset,
        bool $refunded
    ): Booking {
        $price = (float) (json_decode($seat->getRawOriginal('seat_metadata') ?: '{}', true)['price']
            ?? ($seat->seat_metadata['price'] ?? $trip->base_price));
        if (is_array($seat->seat_metadata) && isset($seat->seat_metadata['price'])) {
            $price = (float) $seat->seat_metadata['price'];
        }

        $discount = 0;
        $tax = 0;
        $final = round($price - $discount + $tax, 2);
        $commissionPct = (float) ($trip->agent_commission_percent ?? 5);
        $agencyCommission = round($final * $commissionPct / 100, 2);
        $companyCommission = round($final - $agencyCommission, 2);

        $passengerName = $this->randomName($trip->id + (int) $seat->seat_no);
        $reference = sprintf('CDN-%s-%05d', $bookedAt->format('ymd'), $this->bookingSeq++);
        $pnr = strtoupper(substr(md5($reference), 0, 6));

        $status = $refunded ? 'cancelled' : ($offset <= -2 ? 'completed' : 'confirmed');
        $paymentStatus = 'completed';
        $financialStatus = $refunded ? 'refund_pending' : 'paid_by_agency';

        // کسر کیف — بعد از ایجاد بلیت، booking_id در metadata ست می‌شود تا FinanceMetrics آن را ببیند
        $debitTx = $this->ledgerDebit(
            $agency,
            $final,
            "کسر بابت بلیت {$reference}",
            ['booking_reference' => $reference, 'trip_id' => $trip->id, 'kind' => 'ticket_sale'],
            $bookedAt->copy()->addMinutes(2),
            $issuer->id
        );

        $booking = Booking::withoutEvents(function () use (
            $trip, $seat, $agency, $issuer, $bookedAt, $passengerName, $reference, $pnr,
            $price, $discount, $tax, $final, $agencyCommission, $companyCommission,
            $status, $paymentStatus, $financialStatus, $debitTx, $offset, $refunded
        ) {
            return Booking::create([
                'agency_id' => $agency->id,
                'operator_id' => $this->mainCompany->id,
                'trip_id' => $trip->id,
                'seat_id' => $seat->id,
                'passenger_name' => $passengerName,
                'passenger_phone' => '07'.str_pad((string) (($trip->id * 17 + (int) $seat->seat_no) % 100000000), 8, '0', STR_PAD_LEFT),
                'passenger_national_id' => (string) (1000000000 + (($trip->id * 100) + (int) $seat->seat_no) % 899999999),
                'passenger_gender' => ((int) $seat->seat_no % 3 === 0) ? 'female' : 'male',
                'booking_reference' => $reference,
                'pnr' => $pnr,
                'pnr_code' => $pnr,
                'total_amount' => $price,
                'discount_amount' => $discount,
                'tax_amount' => $tax,
                'final_amount' => $final,
                'agency_commission' => $refunded ? 0 : $agencyCommission,
                'company_commission' => $refunded ? 0 : $companyCommission,
                'fare_breakdown' => [
                    'base' => $price,
                    'discount' => $discount,
                    'tax' => $tax,
                    'final' => $final,
                    'commission_percent' => (float) ($trip->agent_commission_percent ?? 5),
                    'commission_amount' => $refunded ? 0 : $agencyCommission,
                ],
                'status' => $status,
                'payment_method' => 'wallet',
                'payment_status' => $paymentStatus,
                'financial_status' => $financialStatus,
                'wallet_transaction_id' => $debitTx->id,
                'booking_type' => 'regular',
                'booking_date' => $bookedAt,
                'issued_at' => $bookedAt->copy()->addMinutes(3),
                'confirmed_at' => $bookedAt->copy()->addMinutes(3),
                'cancelled_at' => $refunded ? $bookedAt->copy()->addHours(5) : null,
                'completed_at' => $status === 'completed' ? $trip->departure_date?->copy()?->setTime(20, 0) : null,
                'cancellation_reason' => $refunded ? 'انصراف مسافر قبل از حرکت' : null,
                'refund_amount' => $refunded ? $final : 0,
                'created_by' => $issuer->id,
                'issued_by' => $issuer->id,
                'confirmed_by' => $issuer->id,
                'cancelled_by' => $refunded ? $issuer->id : null,
                'created_at' => $bookedAt,
                'updated_at' => $bookedAt->copy()->addMinutes(3),
            ]);
        });

        // لینک لجر فروش برای تطبیق کیف‌پول/فروش
        $debitTx->update([
            'metadata' => array_merge($debitTx->metadata ?? [], [
                'booking_id' => $booking->id,
                'booking_reference' => $reference,
                'kind' => 'ticket_sale',
            ]),
        ]);

        BookingPassenger::create([
            'booking_id' => $booking->id,
            'seat_no' => (string) $seat->seat_no,
            'passenger_name' => $passengerName,
            'gender' => $booking->passenger_gender === 'female' ? 'female' : 'male',
            'phone' => $booking->passenger_phone,
            'id_document' => $booking->passenger_national_id,
            'id_document_type' => 'tazkira',
            'passenger_type' => 'adult',
            'fare_amount' => $final,
        ]);

        if ($refunded) {
            $seat->update(['status' => 'free', 'booking_id' => null]);

            // از شمارش ticket_debits خارج شود تا debit_gap برای بلیت استردادی صفر بماند
            $debitTx->update([
                'metadata' => [
                    'booking_id' => null,
                    'booking_reference' => $reference,
                    'kind' => 'ticket_sale_refunded',
                    'refunded_booking_id' => $booking->id,
                ],
            ]);

            $this->ledgerCredit(
                $agency,
                $final,
                "استرداد بلیت {$reference}",
                [
                    'booking_id' => $booking->id,
                    'booking_reference' => $reference,
                    'kind' => 'ticket_refund',
                    'refund' => true,
                ],
                $bookedAt->copy()->addHours(5),
                $issuer->id
            );
            $booking->update([
                'financial_status' => 'refund_pending',
                'payment_status' => 'refunded',
            ]);
        } else {
            $seat->update([
                'status' => 'paid',
                'booking_id' => $booking->id,
            ]);
        }

        return $booking;
    }

    private function approveTopup(Agency $agency, float $amount, Carbon $at, string $notes): void
    {
        $topup = TopupRequest::create([
            'agency_id' => $agency->id,
            'amount' => $amount,
            'status' => 'approved',
            'notes' => $notes,
            'payment_method' => 'bank_transfer',
            'bank_name' => 'بانک ملی افغانستان',
            'reference_number' => 'TOP-'.$at->format('ymdHis').'-'.$agency->id,
            'priority' => 'normal',
            'processed_by' => $this->adminUser->id,
            'processed_at' => $at,
            'created_at' => $at->copy()->subHours(4),
            'updated_at' => $at,
        ]);

        $this->ledgerCredit(
            $agency,
            $amount,
            $notes,
            ['topup_request_id' => $topup->id, 'kind' => 'topup_approved'],
            $at,
            $this->adminUser->id
        );
    }

    private function ledgerCredit(Agency $agency, float $amount, string $description, array $metadata, Carbon $at, ?int $processedBy): WalletTransaction
    {
        return DB::transaction(function () use ($agency, $amount, $description, $metadata, $at, $processedBy) {
            $locked = Agency::query()->whereKey($agency->id)->lockForUpdate()->first();
            $newBalance = round((float) $locked->wallet_balance + $amount, 2);
            $tx = WalletTransaction::create([
                'agency_id' => $locked->id,
                'type' => 'credit',
                'amount' => $amount,
                'balance_after' => $newBalance,
                'description' => $description,
                'metadata' => $metadata,
                'status' => 'completed',
                'processed_by' => $processedBy,
                'is_automated' => false,
                'reference' => 'CDN-C-'.Str::upper(Str::random(8)),
                'created_at' => $at,
                'updated_at' => $at,
            ]);
            $locked->update(['wallet_balance' => $newBalance]);

            return $tx;
        });
    }

    private function ledgerDebit(Agency $agency, float $amount, string $description, array $metadata, Carbon $at, ?int $processedBy): WalletTransaction
    {
        return DB::transaction(function () use ($agency, $amount, $description, $metadata, $at, $processedBy) {
            $locked = Agency::query()->whereKey($agency->id)->lockForUpdate()->first();
            $newBalance = round((float) $locked->wallet_balance - $amount, 2);
            if ($newBalance < 0) {
                throw new \RuntimeException("موجودی ناکافی برای {$locked->email} هنگام کسر {$amount}");
            }
            $tx = WalletTransaction::create([
                'agency_id' => $locked->id,
                'type' => 'debit',
                'amount' => $amount,
                'balance_after' => $newBalance,
                'description' => $description,
                'metadata' => $metadata,
                'status' => 'completed',
                'processed_by' => $processedBy,
                'is_automated' => true,
                'reference' => 'CDN-D-'.Str::upper(Str::random(8)),
                'created_at' => $at,
                'updated_at' => $at,
            ]);
            $locked->update(['wallet_balance' => $newBalance]);

            return $tx;
        });
    }

    private function seedManifests(): void
    {
        $trips = Trip::query()
            ->where('company_id', $this->mainCompany->id)
            ->whereIn('status', ['completed', 'arrived', 'departed'])
            ->with(['tripSeats' => fn ($q) => $q->where('status', 'paid')])
            ->get();

        foreach ($trips as $trip) {
            foreach ($trip->tripSeats as $index => $seat) {
                $booking = $seat->booking_id ? Booking::find($seat->booking_id) : null;
                if (! $booking) {
                    continue;
                }
                Manifest::updateOrCreate(
                    [
                        'trip_id' => $trip->id,
                        'booking_id' => $booking->id,
                    ],
                    [
                        'passenger_name' => $booking->passenger_name,
                        'seat_number' => (string) $seat->seat_no,
                        'status' => $index % 9 === 0 ? 'no_show' : 'checked_in',
                        'check_in_time' => $index % 9 === 0
                            ? null
                            : $trip->departure_date?->copy()?->setTime(6, 30)->addMinutes($index * 2),
                    ]
                );
            }
        }
    }

    private function seedSettlements(): void
    {
        // سه دوره واقعی با وضعیت‌های متفاوت برای صفحه تسویه Admin/Transport
        Auth::loginUsingId($this->adminUser->id);
        $service = app(SettlementService::class);
        $companyId = (int) $this->mainCompany->id;

        $periods = [
            [
                'from' => today()->subDays(14)->toDateString(),
                'to' => today()->subDays(8)->toDateString(),
                'notes' => 'تسویه دوره ۱ (−۱۴ تا −۸) — پرداخت‌شده به شرکت آریانا سفر',
                'status' => 'paid',
                'ref' => 'TRF-ARIYANA-P1-'.today()->format('Ymd'),
            ],
            [
                'from' => today()->subDays(7)->toDateString(),
                'to' => today()->subDays(3)->toDateString(),
                'notes' => 'تسویه دوره ۲ (−۷ تا −۳) — تأیید شده، در انتظار پرداخت',
                'status' => 'approved',
                'ref' => null,
            ],
            [
                'from' => today()->subDays(2)->toDateString(),
                'to' => today()->subDay()->toDateString(),
                'notes' => 'تسویه دوره ۳ (−۲ تا دیروز) — بسته‌شده، منتظر تأیید ادمین',
                'status' => 'closed',
                'ref' => null,
            ],
        ];

        foreach ($periods as $period) {
            $preview = $service->preview($companyId, $period['from'], $period['to']);
            if ($preview['tickets'] < 1 && $preview['refund_amount'] <= 0) {
                $this->command?->warn("بازه {$period['from']}..{$period['to']} بلیت تسویه‌پذیر ندارد.");
                continue;
            }

            $run = $service->close($companyId, $period['from'], $period['to'], $period['notes']);

            if (in_array($period['status'], ['approved', 'paid'], true)) {
                $service->approve($run, $this->adminUser->id);
            }
            if ($period['status'] === 'paid') {
                $service->markPaid($run, $period['ref'], $this->adminUser->id);
            }

            $run = $run->fresh();
            $this->assertSettlementIntegrity($run);
            $this->assertSettlementAgencyCoverage($run);

            $agencyBreakdown = Booking::query()
                ->where('settlement_run_id', $run->id)
                ->where('payment_status', 'completed')
                ->whereIn('status', ['confirmed', 'completed'])
                ->selectRaw('agency_id, COUNT(*) as tickets, SUM(final_amount) as gross')
                ->groupBy('agency_id')
                ->get();

            $this->command?->info(sprintf(
                'تسویه %s [%s]: tickets=%d gross=%s net=%s agencies=%d',
                $run->status,
                $period['from'].'..'.$period['to'],
                $run->tickets,
                $run->gross_amount,
                $run->net_amount,
                $agencyBreakdown->count()
            ));
        }

        $openPreview = $service->preview($companyId, today()->toDateString(), today()->addDays(14)->toDateString());
        $this->command?->info(sprintf(
            'بلیت‌های باز (امروز تا +۱۴، هنوز تسویه نشده): %d',
            $openPreview['tickets']
        ));

        Auth::logout();
    }

    private function assertSettlementAgencyCoverage(SettlementRun $run): void
    {
        $agencyIds = Booking::query()
            ->where('settlement_run_id', $run->id)
            ->distinct()
            ->pluck('agency_id');

        if ($agencyIds->count() < 1) {
            throw new \RuntimeException("settlement {$run->id}: no agencies linked");
        }

        foreach ($agencyIds as $agencyId) {
            $agencyBookings = Booking::query()
                ->where('settlement_run_id', $run->id)
                ->where('agency_id', $agencyId)
                ->where('payment_status', 'completed')
                ->whereIn('status', ['confirmed', 'completed'])
                ->get();

            foreach ($agencyBookings as $booking) {
                if (! $booking->wallet_transaction_id) {
                    throw new \RuntimeException("settlement {$run->id}: booking {$booking->id} missing wallet tx");
                }
                $tx = WalletTransaction::find($booking->wallet_transaction_id);
                if (! $tx || $tx->status !== 'completed' || $tx->type !== 'debit') {
                    throw new \RuntimeException("settlement {$run->id}: booking {$booking->id} wallet debit invalid");
                }
                if ((int) data_get($tx->metadata, 'booking_id') !== (int) $booking->id) {
                    throw new \RuntimeException("settlement {$run->id}: booking {$booking->id} metadata mismatch");
                }
                $commissionSum = round((float) $booking->agency_commission + (float) $booking->company_commission, 2);
                if (abs($commissionSum - (float) $booking->final_amount) > 0.02) {
                    throw new \RuntimeException("settlement {$run->id}: booking {$booking->id} commission split invalid");
                }
            }
        }
    }

    private function assertSettlementIntegrity(SettlementRun $run): void
    {
        $linked = Booking::query()->where('settlement_run_id', $run->id)->get();
        $paid = $linked->filter(fn (Booking $b) => $b->payment_status === 'completed'
            && in_array($b->status, ['confirmed', 'completed'], true));
        $refunded = $linked->filter(fn (Booking $b) => $b->status === 'cancelled'
            && in_array($b->payment_status, ['completed', 'refunded'], true)
            && (float) $b->refund_amount > 0);

        $gross = round((float) $paid->sum('final_amount'), 2);
        $commission = round((float) $paid->sum('agency_commission'), 2);
        $refunds = round((float) $refunded->sum('refund_amount'), 2);
        $net = round($gross - $commission - $refunds, 2);

        if ((int) $run->tickets !== $paid->count()) {
            throw new \RuntimeException("settlement {$run->id}: tickets mismatch");
        }
        if (abs($gross - (float) $run->gross_amount) > 0.01) {
            throw new \RuntimeException("settlement {$run->id}: gross mismatch");
        }
        if (abs($commission - (float) $run->commission_amount) > 0.01) {
            throw new \RuntimeException("settlement {$run->id}: commission mismatch");
        }
        if (abs($refunds - (float) $run->refund_amount) > 0.01) {
            throw new \RuntimeException("settlement {$run->id}: refund mismatch");
        }
        if (abs($net - (float) $run->net_amount) > 0.01) {
            throw new \RuntimeException("settlement {$run->id}: net mismatch");
        }

        $unsettleable = $paid->first(fn (Booking $b) => $b->financial_status !== 'settled');
        if ($unsettleable) {
            throw new \RuntimeException("settlement {$run->id}: booking {$unsettleable->id} not marked settled");
        }
    }

    private function seedReconciliationAndSupport(): void
    {
        // پرونده‌های باز عمدی نمی‌سازیم؛ وضعیت «نیاز به بررسی» فقط از gap واقعی می‌آید.

        SupportTicket::updateOrCreate(
            ['subject' => 'تأخیر در تأیید شارژ کیف پول', 'user_id' => $this->agencyManager->id],
            [
                'panel' => 'agency',
                'agency_id' => $this->agencies->first()->id,
                'message' => 'درخواست شارژ دیروز هنوز در وضعیت انتظار است.',
                'status' => 'in_progress',
                'priority' => 'high',
                'category' => 'wallet',
            ]
        );

        SupportTicket::updateOrCreate(
            ['subject' => 'نیاز به بروزرسانی مانیفست سفر صبح', 'user_id' => $this->transportUser->id],
            [
                'panel' => 'transport',
                'company_id' => $this->mainCompany->id,
                'message' => 'برای سفر دیروز چند مسافر no-show ثبت نشده‌اند.',
                'status' => 'open',
                'priority' => 'normal',
                'category' => 'inventory',
            ]
        );

        SupportTicket::updateOrCreate(
            ['subject' => 'اختلاف گزارش فروش آژانس هرات', 'user_id' => $this->adminUser->id],
            [
                'panel' => 'admin',
                'message' => 'در حال بررسی هماهنگی گزارش فروش هفته گذشته.',
                'status' => 'answered',
                'priority' => 'normal',
                'category' => 'settlement',
                'admin_reply' => 'پس از تسویه، اختلاف برطرف شد.',
            ]
        );
    }

    private function randomName(int $seed): string
    {
        $first = $this->firstNames[$this->mod($seed, count($this->firstNames))];
        $last = $this->lastNames[$this->mod($seed * 3, count($this->lastNames))];

        return "{$first} {$last}";
    }

    private function mod(int $value, int $modulo): int
    {
        if ($modulo <= 0) {
            return 0;
        }

        return (($value % $modulo) + $modulo) % $modulo;
    }

    private function printSummary(): void
    {
        $trips = Trip::where('company_id', $this->mainCompany->id)->count();
        $bookings = Booking::where('operator_id', $this->mainCompany->id)->count();
        $paid = Booking::where('operator_id', $this->mainCompany->id)->where('payment_status', 'completed')->sum('final_amount');

        $this->command?->newLine();
        $this->command?->info('=== سیدر هماهنگ کامل شد ===');
        $settlementCount = SettlementRun::where('company_id', $this->mainCompany->id)->count();

        $this->command?->table(
            ['شاخص', 'مقدار'],
            [
                ['سفرها', $trips],
                ['بلیت‌ها', $bookings],
                ['فروش پرداخت‌شده', number_format((float) $paid)],
                ['آژانس‌های عملیاتی', $this->agencies->count()],
                ['دوره‌های تسویه', $settlementCount],
                ['موجودی آژانس اصلی', number_format((float) $this->agencies->first()->fresh()->wallet_balance)],
            ]
        );
    }
}

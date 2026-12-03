<?php

namespace Database\Seeders;

use App\Models\Agency;
use App\Models\Booking;
use App\Models\Company;
use App\Models\Driver;
use App\Models\Route;
use App\Models\TopupRequest;
use App\Models\Trip;
use App\Models\TripSeat;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WalletTransaction;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * حجم داده متنوع برای داشبوردها — چند آژانس، چند شرکت، بلیت روزانه، hold، pending، KYC.
 *
 * php artisan db:seed --class=DashboardVolumeSeeder
 */
class DashboardVolumeSeeder extends Seeder
{
    private array $firstNames = ['احمد', 'محمد', 'علی', 'حسین', 'رضا', 'فاطمه', 'مریم', 'زهرا', 'نرگس', 'سمیعه', 'کریم', 'جواد'];

    private array $lastNames = ['رحیمی', 'کریمی', 'احمدی', 'نوری', 'محمدی', 'حسینی', 'اکبری', 'جعفری', 'صادقی', 'امینی'];

    public function run(): void
    {
        $admin = User::where('email', 'superadmin@example.com')->first();
        $mainCompany = Company::where('email', 'transport@test.com')->first();
        $mainAgency = Agency::where('email', 'agency@test.com')->first();
        $issuer = User::where('email', 'agency@test.com')->first();
        $transportUser = User::where('email', 'transport@test.com')->first();

        if (! $mainCompany || ! $mainAgency || ! $transportUser) {
            $this->command->error('پیش‌نیازها یافت نشد. ابتدا DemoDatabaseSeeder را اجرا کنید.');

            return;
        }

        $this->cleanupVolumeData();

        $companies = collect([$mainCompany])->merge($this->seedExtraCompanies($transportUser));
        $agencies = collect([$mainAgency])->merge($this->seedExtraAgencies());

        $this->seedKycAndVerificationMix($agencies, $companies);
        $this->seedTopups($agencies, $admin);

        $created = 0;
        foreach ($companies as $companyIndex => $company) {
            $trips = $this->ensureCompanyTrips($company, $transportUser, $companyIndex === 0);
            $created += $this->seedDenseBookings($agencies, $company, $issuer, $trips, $companyIndex);
            $this->seedHoldsAndBlocked($company, $agencies->first());
        }

        $created += $this->seedDailySalesCurve($agencies, $companies->filter(fn ($c) => $c->verification_status === 'approved')->values(), $issuer);

        // اصلاح payment_status قدیمی دمو که paid بود
        Booking::query()
            ->where('payment_status', 'paid')
            ->whereIn('status', ['confirmed', 'completed'])
            ->update(['payment_status' => 'completed']);

        // پخش booking_date برای نمودار ۱۴ روز اگر هنوز خلوت باشد
        $this->redistributeRecentBookingDates();

        $mainAgency->update(['wallet_balance' => max((float) $mainAgency->wallet_balance, 1500000)]);

        $this->command->info("DashboardVolumeSeeder: {$created} بلیت جدید، ".Agency::count().' آژانس، '.Company::where('type', 'transport')->count().' شرکت.');
    }

    private function cleanupVolumeData(): void
    {
        Booking::where('booking_reference', 'like', 'VOL-%')->delete();
        Trip::where('trip_code', 'like', 'VOL%')->each(function (Trip $trip) {
            $trip->tripSeats()->delete();
            $trip->delete();
        });
    }

    private function seedExtraAgencies()
    {
        $rows = [
            ['email' => 'herat-agency@test.com', 'name' => 'آژانس سفر هرات', 'city' => 'هرات', 'kyc' => 'approved', 'wallet' => 820000],
            ['email' => 'mazar-agency@test.com', 'name' => 'آژانس مسافربری مزار', 'city' => 'مزار شریف', 'kyc' => 'approved', 'wallet' => 640000],
            ['email' => 'kandahar-agency@test.com', 'name' => 'آژانس قندهار سریع', 'city' => 'قندهار', 'kyc' => 'under_review', 'wallet' => 210000],
            ['email' => 'jalalabad-agency@test.com', 'name' => 'آژانس جلال‌آباد', 'city' => 'جلال‌آباد', 'kyc' => 'pending', 'wallet' => 50000],
            ['email' => 'ghanzi-agency@test.com', 'name' => 'آژانس غزنی راه', 'city' => 'غزنی', 'kyc' => 'rejected', 'wallet' => 0],
            ['email' => 'balkh-agency@test.com', 'name' => 'آژانس بلخ تور', 'city' => 'بلخ', 'kyc' => 'approved', 'wallet' => 390000],
        ];

        $out = [];
        foreach ($rows as $row) {
            $out[] = Agency::updateOrCreate(
                ['email' => $row['email']],
                [
                    'name' => $row['name'],
                    'phone' => '07'.random_int(10000000, 99999999),
                    'telephone' => '020'.random_int(100000, 999999),
                    'address' => $row['city'].'، مرکز شهر',
                    'city' => $row['city'],
                    'license_number' => 'AG-'.strtoupper(Str::random(6)),
                    'status' => $row['kyc'] === 'rejected' ? 'rejected' : 'approved',
                    'kyc_status' => $row['kyc'],
                    'kyc_submitted_at' => now()->subDays(rand(5, 40)),
                    'kyc_approved_at' => $row['kyc'] === 'approved' ? now()->subDays(rand(1, 20)) : null,
                    'wallet_balance' => $row['wallet'],
                    'establishment_date' => now()->subYears(rand(1, 8))->toDateString(),
                    'tazkira_number' => (string) random_int(1000000000, 9999999999),
                    'gender' => 'male',
                    'birth_date' => now()->subYears(rand(28, 50))->toDateString(),
                ]
            );
        }

        return collect($out);
    }

    private function seedExtraCompanies(User $transportUser)
    {
        $rows = [
            ['email' => 'ariana-bus@test.com', 'name' => 'آریانا اتوبوس', 'city' => 'کابل', 'status' => 'approved'],
            ['email' => 'pamir-express@test.com', 'name' => 'پامیر اکسپرس', 'city' => 'هرات', 'status' => 'approved'],
            ['email' => 'balkh-line@test.com', 'name' => 'خط بلخ', 'city' => 'مزار شریف', 'status' => 'under_review'],
            ['email' => 'helix-travel@test.com', 'name' => 'هلیکس تراول', 'city' => 'قندهار', 'status' => 'pending'],
            ['email' => 'silkroad-bus@test.com', 'name' => 'جاده‌ابریشم', 'city' => 'جلال‌آباد', 'status' => 'rejected'],
        ];

        $out = [];
        foreach ($rows as $i => $row) {
            $company = Company::updateOrCreate(
                ['email' => $row['email']],
                [
                    'name' => $row['name'],
                    'phone' => '07'.random_int(10000000, 99999999),
                    'telephone' => '020'.random_int(100000, 999999),
                    'address' => $row['city'].'، ترمینال مرکزی',
                    'city' => $row['city'],
                    'license_number' => 'TR-VOL-'.str_pad((string) ($i + 1), 3, '0', STR_PAD_LEFT),
                    'type' => 'transport',
                    'is_active' => $row['status'] === 'approved',
                    'verification_status' => $row['status'],
                    'verification_submitted_at' => now()->subDays(rand(3, 30)),
                    'verification_approved_at' => $row['status'] === 'approved' ? now()->subDays(rand(1, 15)) : null,
                    'establishment_date' => now()->subYears(rand(2, 10))->toDateString(),
                    'tazkira_number' => (string) random_int(1000000000, 9999999999),
                    'gender' => 'male',
                    'birth_date' => now()->subYears(rand(35, 55))->toDateString(),
                ]
            );

            if ($row['status'] === 'approved') {
                $this->seedMinimalFleet($company, $transportUser);
            }

            $out[] = $company;
        }

        return collect($out);
    }

    private function seedMinimalFleet(Company $company, User $user): void
    {
        $driver = Driver::updateOrCreate(
            ['license_number' => 'DRV-VOL-'.$company->id],
            [
                'company_id' => $company->id,
                'name' => 'راننده '.$company->name,
                'national_id' => '9'.str_pad((string) $company->id, 11, '0', STR_PAD_LEFT),
                'license_expiry' => now()->addYears(2),
                'phone' => '07'.random_int(10000000, 99999999),
                'address' => $company->city,
                'experience_years' => rand(4, 15),
                'status' => 'active',
            ]
        );

        Vehicle::updateOrCreate(
            ['bus_number' => 'BUS-VOL-'.$company->id, 'company_id' => $company->id],
            [
                'bus_type' => 'VIP',
                'model' => 'Scania Maral',
                'year' => 2022,
                'seat_capacity' => 40,
                'features' => ['wifi', 'air_conditioning'],
                'driver_ids' => [$driver->id],
                'status' => 'active',
            ]
        );

        $city = fn (string $code) => \App\Models\City::where('code', $code)->first()?->id;
        // مسیرها در DB روی origin+destination یکتا هستند (نه per-company)
        $allPairs = [
            ['KBL', 'HRT', 650, 8],
            ['KBL', 'MZR', 420, 6],
            ['KBL', 'KDH', 480, 7],
            ['HRT', 'KDH', 520, 7.5],
            ['KBL', 'JBD', 160, 2.5],
            ['MZR', 'KDZ', 200, 3],
            ['HRT', 'MZR', 560, 7],
            ['KDH', 'KBL', 480, 7],
            ['MZR', 'KBL', 420, 6],
            ['HRT', 'KBL', 650, 8],
            ['JBD', 'KBL', 160, 2.5],
            ['KDZ', 'MZR', 200, 3],
        ];

        $offset = max(0, ((int) $company->id - 1) * 2);
        $pairs = array_slice($allPairs, $offset, 3) ?: array_slice($allPairs, 0, 3);

        foreach ($pairs as $pair) {
            $origin = $city($pair[0]);
            $dest = $city($pair[1]);
            if (! $origin || ! $dest) {
                continue;
            }

            $existing = Route::query()
                ->where('origin_city_id', $origin)
                ->where('destination_city_id', $dest)
                ->first();

            if ($existing) {
                // اگر مسیر متعلق به شرکت دیگری است، برای این شرکت همان شهرها را با شرکت خودش فقط وقتی آزاد است بساز
                if ((int) $existing->company_id === (int) $company->id) {
                    $existing->update([
                        'distance_km' => $pair[2],
                        'estimated_duration_min' => (int) ($pair[3] * 60),
                        'is_active' => true,
                    ]);
                }
                continue;
            }

            Route::create([
                'company_id' => $company->id,
                'origin_city_id' => $origin,
                'destination_city_id' => $dest,
                'distance_km' => $pair[2],
                'estimated_duration_min' => (int) ($pair[3] * 60),
                'is_active' => true,
                'created_by' => $user->id,
            ]);
        }
    }

    private function seedKycAndVerificationMix($agencies, $companies): void
    {
        // already set on create; ensure main ones stay approved
        Agency::where('email', 'agency@test.com')->update(['kyc_status' => 'approved', 'status' => 'approved']);
        Company::where('email', 'transport@test.com')->update(['verification_status' => 'approved', 'is_active' => true]);
    }

    private function seedTopups($agencies, ?User $admin): void
    {
        foreach ($agencies as $i => $agency) {
            TopupRequest::updateOrCreate(
                ['agency_id' => $agency->id, 'reference_number' => 'VOL-PEND-'.$agency->id],
                [
                    'amount' => 150000 + ($i * 35000),
                    'status' => $i % 3 === 0 ? 'pending' : ($i % 3 === 1 ? 'approved' : 'rejected'),
                    'notes' => 'شارژ دمو داشبورد — '.$agency->name,
                    'payment_method' => 'bank_transfer',
                    'bank_name' => 'بانک ملی افغانستان',
                    'priority' => 'normal',
                    'processed_by' => $i % 3 === 0 ? null : $admin?->id,
                    'processed_at' => $i % 3 === 0 ? null : now()->subDays(rand(1, 10)),
                ]
            );

            WalletTransaction::updateOrCreate(
                ['agency_id' => $agency->id, 'reference' => 'VOL-CREDIT-'.$agency->id],
                [
                    'type' => 'credit',
                    'amount' => 400000 + ($i * 25000),
                    'balance_after' => $agency->wallet_balance,
                    'description' => 'شارژ کیف پول — دمو داشبورد',
                    'status' => 'completed',
                    'processed_by' => $admin?->id,
                    'is_automated' => false,
                ]
            );
        }
    }

    private function ensureCompanyTrips(Company $company, User $creator, bool $reuseExisting): array
    {
        if ($reuseExisting) {
            $existing = Trip::with(['tripSeats', 'route.originCity', 'route.destinationCity'])
                ->where('company_id', $company->id)
                ->where('status', '!=', 'cancelled')
                ->whereDate('departure_date', '>=', today()->subDays(20))
                ->orderBy('departure_date')
                ->limit(80)
                ->get()
                ->all();

            if (count($existing) >= 20) {
                return $existing;
            }
        }

        $routes = Route::where('company_id', $company->id)->where('is_active', true)->get();
        if ($routes->isEmpty()) {
            // اگر مسیر یکتا برای این شرکت نبود، از مسیرهای شرکت اصلی استفاده کن
            $routes = Route::where('is_active', true)->limit(4)->get();
        }
        $vehicles = Vehicle::where('company_id', $company->id)->where('status', 'active')->get();
        $drivers = Driver::where('company_id', $company->id)->where('status', 'active')->get();

        if ($routes->isEmpty() || $vehicles->isEmpty()) {
            return [];
        }

        $hours = ['06:30', '09:00', '12:00', '15:30', '18:00', '21:00'];
        $trips = [];
        $n = 1;

        for ($day = -20; $day <= 10; $day++) {
            $date = today()->addDays($day);
            $route = $routes[$n % $routes->count()];
            $vehicle = $vehicles[$n % $vehicles->count()];
            $driver = $drivers->isNotEmpty() ? $drivers[$n % $drivers->count()] : null;
            $hour = $hours[$n % count($hours)];
            $status = $day < -1 ? 'completed' : ($day < 0 ? 'departed' : 'scheduled');
            $code = sprintf('VOL%s%02d%04d', $company->id, abs($day), $n);

            $basePrice = 900 + (($n % 8) * 150);
            $totalSeats = (int) ($vehicle->seat_capacity ?: 40);

            $trip = Trip::withoutEvents(function () use ($company, $creator, $route, $vehicle, $driver, $date, $hour, $status, $code, $basePrice, $totalSeats) {
                return Trip::updateOrCreate(
                    ['company_id' => $company->id, 'trip_code' => $code],
                    [
                        'route_id' => $route->id,
                        'vehicle_id' => $vehicle->id,
                        'driver_id' => $driver?->id,
                        'bus_number' => $vehicle->bus_number,
                        'bus_type' => $vehicle->bus_type,
                        'trip_type' => 'one_way',
                        'departure_date' => $date->toDateString(),
                        'departure_time' => $hour,
                        'arrival_time' => Carbon::parse($hour)->addHours(6)->format('H:i'),
                        'base_price' => $basePrice,
                        'price' => $basePrice,
                        'agent_commission_percent' => [5, 7, 8, 10][($company->id + $totalSeats) % 4],
                        'total_seats' => $totalSeats,
                        'available_seats' => $totalSeats,
                        'reserved_seats' => 0,
                        'blocked_seats' => 0,
                        'status' => $status,
                        'is_active' => true,
                        'is_agency_booking' => true,
                        'allow_cancellation' => true,
                        'cancellation_hours' => 24,
                        'created_by' => $creator->id,
                        'updated_by' => $creator->id,
                    ]
                );
            });

            if ($trip->tripSeats()->count() === 0) {
                for ($s = 1; $s <= $totalSeats; $s++) {
                    TripSeat::create([
                        'trip_id' => $trip->id,
                        'seat_no' => (string) $s,
                        'status' => 'free',
                        'seat_metadata' => ['type' => $s <= 4 ? 'vip' : 'standard', 'price' => $basePrice],
                    ]);
                }
            }

            $trips[] = $trip->fresh(['tripSeats', 'route.originCity', 'route.destinationCity']);
            $n++;
        }

        return $trips;
    }

    private function seedDenseBookings($agencies, Company $company, ?User $issuer, array $trips, int $companyIndex): int
    {
        $count = 0;
        $approvedAgencies = $agencies->filter(fn ($a) => $a->kyc_status === 'approved')->values();
        if ($approvedAgencies->isEmpty()) {
            $approvedAgencies = $agencies;
        }

        foreach ($trips as $tripIndex => $trip) {
            if ($trip->status === 'cancelled') {
                continue;
            }

            $isFuture = $trip->departure_date->gte(today()) && $trip->status === 'scheduled';
            // حجم بیشتر روی ۱۴ روز اخیر برای نمودارها
            $daysFromToday = today()->diffInDays(Carbon::parse($trip->departure_date), false);
            $intensity = match (true) {
                $daysFromToday >= -14 && $daysFromToday <= 0 => 8 + ($tripIndex % 7),
                $isFuture => 1 + ($tripIndex % 3),
                default => 3 + ($tripIndex % 4),
            };

            // شرکت‌های فرعی فروش کمتر
            if ($companyIndex > 0) {
                $intensity = max(1, (int) floor($intensity * (0.35 + ($companyIndex * 0.1))));
            }

            $freeSeats = $trip->tripSeats()->where('status', 'free')->orderBy('seat_no')->limit($intensity)->get();
            if ($freeSeats->isEmpty()) {
                continue;
            }

            foreach ($freeSeats as $seatIndex => $seat) {
                $agency = $approvedAgencies[($tripIndex + $seatIndex + $companyIndex) % $approvedAgencies->count()];
                $roll = ($tripIndex + $seatIndex + $company->id) % 10;

                if ($isFuture) {
                    $status = $roll === 0 ? 'pending' : 'confirmed';
                } elseif ($daysFromToday < -2) {
                    $status = match ($roll) {
                        0, 1 => 'cancelled',
                        2 => 'pending',
                        3, 4 => 'completed',
                        default => 'confirmed',
                    };
                } else {
                    $status = match ($roll) {
                        0 => 'cancelled',
                        1 => 'pending',
                        default => 'confirmed',
                    };
                }

                $paid = in_array($status, ['confirmed', 'completed'], true);
                $price = (float) ($seat->seat_metadata['price'] ?? $trip->base_price);
                $final = round($price * (1 + (($seatIndex % 3) * 0.01)), 2);
                $commissionPct = (float) ($trip->agent_commission_percent ?? 5);
                $agencyCommission = $paid ? round($final * $commissionPct / 100, 2) : 0;

                $bookedAt = Carbon::parse($trip->departure_date)
                    ->subDays(max(0, rand(0, 3)))
                    ->setTime(rand(8, 21), rand(0, 59));
                if ($bookedAt->gt(now())) {
                    $bookedAt = now()->subHours(rand(1, 40));
                }

                $ref = 'VOL-'.$company->id.'-'.now()->format('ymd').'-'.str_pad((string) (++$count), 5, '0', STR_PAD_LEFT);
                $pnr = 'V'.strtoupper(Str::random(5));

                $booking = Booking::create([
                    'agency_id' => $agency->id,
                    'operator_id' => $company->id,
                    'trip_id' => $trip->id,
                    'seat_id' => $seat->id,
                    'passenger_name' => $this->randomName(),
                    'passenger_phone' => '07'.random_int(10000000, 99999999),
                    'passenger_national_id' => (string) random_int(1000000000, 9999999999),
                    'passenger_gender' => $seatIndex % 3 === 0 ? 'female' : 'male',
                    'booking_reference' => $ref,
                    'pnr' => $pnr,
                    'pnr_code' => $pnr,
                    'total_amount' => $price,
                    'discount_amount' => 0,
                    'tax_amount' => 0,
                    'final_amount' => $final,
                    'status' => $status,
                    'payment_method' => 'wallet',
                    'payment_status' => $paid ? 'completed' : 'pending',
                    'financial_status' => $status === 'cancelled' ? 'refund_pending' : ($paid ? 'paid_by_agency' : null),
                    'agency_commission' => $agencyCommission,
                    'company_commission' => $paid ? round($final - $agencyCommission, 2) : 0,
                    'fare_breakdown' => ['commission_amount' => $agencyCommission],
                    'booking_type' => 'regular',
                    'booking_date' => $bookedAt,
                    'issued_at' => $paid ? $bookedAt->copy()->addMinutes(3) : null,
                    'confirmed_at' => $paid ? $bookedAt->copy()->addMinutes(5) : null,
                    'cancelled_at' => $status === 'cancelled' ? $bookedAt->copy()->addHours(2) : null,
                    'completed_at' => $status === 'completed' ? $trip->departure_date->copy()->addHours(6) : null,
                    'cancellation_reason' => $status === 'cancelled' ? 'انصراف مسافر' : null,
                    'refund_amount' => $status === 'cancelled' && $paid ? round($final * 0.7, 2) : 0,
                    'created_by' => $issuer?->id,
                    'issued_by' => $issuer?->id,
                ]);

                if ($status === 'pending') {
                    $seat->update(['status' => 'booked', 'booking_id' => $booking->id]);
                } elseif ($status === 'cancelled') {
                    $seat->update(['status' => 'free', 'booking_id' => null]);
                } else {
                    $seat->update(['status' => 'paid', 'booking_id' => $booking->id]);
                }
            }

            $trip->refresh();
            $used = $trip->tripSeats()->whereIn('status', ['paid', 'booked', 'hold', 'blocked'])->count();
            $trip->update(['available_seats' => max(0, $trip->total_seats - $used)]);
        }

        return $count;
    }

    private function seedHoldsAndBlocked(Company $company, Agency $agency): void
    {
        $trip = Trip::with('tripSeats')
            ->where('company_id', $company->id)
            ->where('status', 'scheduled')
            ->whereDate('departure_date', '>=', today())
            ->first();

        if (! $trip) {
            return;
        }

        $free = $trip->tripSeats()->where('status', 'free')->orderBy('seat_no')->limit(6)->get();
        foreach ($free as $i => $seat) {
            if ($i < 3) {
                $seat->update([
                    'status' => 'hold',
                    'hold_token' => 'HOLD_VOL_'.strtoupper(Str::random(8)),
                    'hold_expires_at' => now()->addMinutes(20),
                    'held_by_agency_id' => $agency->id,
                    'booking_id' => null,
                ]);
            } else {
                $seat->update([
                    'status' => 'blocked',
                    'hold_token' => null,
                    'hold_expires_at' => null,
                    'held_by_agency_id' => null,
                    'booking_id' => null,
                ]);
            }
        }
    }

    private function seedDailySalesCurve($agencies, $companies, ?User $issuer): int
    {
        if ($companies->isEmpty()) {
            return 0;
        }

        $approvedAgencies = $agencies->filter(fn ($a) => $a->kyc_status === 'approved')->values();
        if ($approvedAgencies->isEmpty()) {
            $approvedAgencies = $agencies;
        }

        $created = 0;
        $curve = [18, 22, 15, 28, 35, 41, 26, 19, 31, 38, 44, 29, 33, 47]; // ۱۴ روز

        foreach ($curve as $dayOffset => $ticketTarget) {
            $day = today()->subDays(13 - $dayOffset);
            $ticketsLeft = $ticketTarget;

            while ($ticketsLeft > 0) {
                $company = $companies[$ticketsLeft % $companies->count()];
                $trip = Trip::with('tripSeats')
                    ->where('company_id', $company->id)
                    ->where('status', '!=', 'cancelled')
                    ->whereHas('tripSeats', fn ($q) => $q->where('status', 'free'))
                    ->inRandomOrder()
                    ->first();

                if (! $trip) {
                    break;
                }

                $seat = $trip->tripSeats()->where('status', 'free')->orderBy('seat_no')->first();
                if (! $seat) {
                    break;
                }

                $agency = $approvedAgencies[$ticketsLeft % $approvedAgencies->count()];
                $price = (float) ($seat->seat_metadata['price'] ?? $trip->base_price ?: 1200);
                $final = $price;
                $commissionPct = (float) ($trip->agent_commission_percent ?? 5);
                $agencyCommission = round($final * $commissionPct / 100, 2);
                $bookedAt = $day->copy()->setTime(rand(8, 21), rand(0, 59));
                $ref = 'VOL-D-'.$day->format('ymd').'-'.str_pad((string) (++$created), 5, '0', STR_PAD_LEFT);
                $pnr = 'D'.strtoupper(Str::random(5));

                $booking = Booking::create([
                    'agency_id' => $agency->id,
                    'operator_id' => $company->id,
                    'trip_id' => $trip->id,
                    'seat_id' => $seat->id,
                    'passenger_name' => $this->randomName(),
                    'passenger_phone' => '07'.random_int(10000000, 99999999),
                    'passenger_national_id' => (string) random_int(1000000000, 9999999999),
                    'passenger_gender' => 'male',
                    'booking_reference' => $ref,
                    'pnr' => $pnr,
                    'pnr_code' => $pnr,
                    'total_amount' => $price,
                    'final_amount' => $final,
                    'status' => 'confirmed',
                    'payment_method' => 'wallet',
                    'payment_status' => 'completed',
                    'financial_status' => 'paid_by_agency',
                    'agency_commission' => $agencyCommission,
                    'company_commission' => round($final - $agencyCommission, 2),
                    'fare_breakdown' => ['commission_amount' => $agencyCommission],
                    'booking_type' => 'regular',
                    'booking_date' => $bookedAt,
                    'issued_at' => $bookedAt->copy()->addMinutes(2),
                    'confirmed_at' => $bookedAt->copy()->addMinutes(4),
                    'created_by' => $issuer?->id,
                    'issued_by' => $issuer?->id,
                ]);

                $seat->update(['status' => 'paid', 'booking_id' => $booking->id]);
                $ticketsLeft--;
            }
        }

        return $created;
    }

    private function redistributeRecentBookingDates(): void
    {
        $paid = Booking::query()
            ->where('payment_status', 'completed')
            ->whereIn('status', ['confirmed', 'completed'])
            ->where('booking_reference', 'like', 'VOL-%')
            ->orderBy('id')
            ->get();

        if ($paid->count() < 14) {
            return;
        }

        $chunk = (int) ceil($paid->count() / 14);
        foreach ($paid->values() as $i => $booking) {
            $day = today()->subDays(13 - (int) floor($i / max(1, $chunk)));
            if ($day->lt(today()->subDays(13))) {
                $day = today()->subDays(13);
            }
            if ($day->gt(today())) {
                $day = today();
            }
            $booking->update([
                'booking_date' => $day->copy()->setTime(rand(8, 21), rand(0, 59)),
            ]);
        }
    }

    private function randomName(): string
    {
        return $this->firstNames[array_rand($this->firstNames)].' '.$this->lastNames[array_rand($this->lastNames)];
    }
}

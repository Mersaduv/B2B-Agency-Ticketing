<?php

namespace Database\Seeders;

use App\Models\City;
use App\Models\Company;
use App\Models\Driver;
use App\Models\Route;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;

class TransportFleetSeeder extends Seeder
{
    public function run(): void
    {
        $company = Company::where('email', 'transport@test.com')->first();
        $user = User::where('email', 'transport@test.com')->first();

        if (! $company || ! $user) {
            $this->command->error('شرکت/کاربر transport@test.com یافت نشد. ابتدا AgencyTransportTestSeeder را اجرا کنید.');

            return;
        }

        $this->call(VehicleTypeSeeder::class);

        $drivers = $this->seedDrivers($company);
        $vehicles = $this->seedVehicles($company, $drivers);
        $this->seedRoutes($company, $user);
        $this->call(TerminalSeeder::class);

        $this->command->info('Transport fleet seeded: '.count($drivers).' drivers, '.count($vehicles).' vehicles.');
    }

    private function seedDrivers(Company $company): array
    {
        $scenarios = [
            [
                'name' => 'احمد رحیمی',
                'national_id' => '1001-2345-6789',
                'license_number' => 'DRV-KBL-001',
                'license_expiry' => now()->addYears(2),
                'phone' => '0700123456',
                'email' => 'ahmad.driver@test.com',
                'address' => 'کابل، ناحیه ۳',
                'experience_years' => 12,
                'status' => 'active',
                'notes' => 'راننده ارشد — مسیرهای بین‌شهری',
            ],
            [
                'name' => 'محمد کریمی',
                'national_id' => '1002-3456-7890',
                'license_number' => 'DRV-HRT-002',
                'license_expiry' => now()->addMonths(8),
                'phone' => '0700234567',
                'email' => 'mohammad.driver@test.com',
                'address' => 'هرات، شهر نو',
                'experience_years' => 8,
                'status' => 'active',
                'notes' => 'متخصص مسیر هرات-قندهار',
            ],
            [
                'name' => 'علی احمدی',
                'national_id' => '1003-4567-8901',
                'license_number' => 'DRV-MZR-003',
                'license_expiry' => now()->addMonths(2),
                'phone' => '0700345678',
                'email' => null,
                'address' => 'مزار شریف، شهرک خیرخواه',
                'experience_years' => 5,
                'status' => 'active',
                'notes' => 'گواهینامه نزدیک به انقضا',
            ],
            [
                'name' => 'حسین نوری',
                'national_id' => '1004-5678-9012',
                'license_number' => 'DRV-KDH-004',
                'license_expiry' => now()->addYear(),
                'phone' => '0700456789',
                'email' => 'hossein.driver@test.com',
                'address' => 'قندهار، مرکز شهر',
                'experience_years' => 15,
                'status' => 'inactive',
                'notes' => 'غیرفعال — مرخصی بلندمدت',
            ],
            [
                'name' => 'رضا محمدی',
                'national_id' => '1005-6789-0123',
                'license_number' => 'DRV-JBD-005',
                'license_expiry' => now()->addYears(3),
                'phone' => '0700567890',
                'email' => 'reza.driver@test.com',
                'address' => 'جلال‌آباد، دروازه لال',
                'experience_years' => 3,
                'status' => 'active',
                'notes' => 'راننده تازه‌کار — مسیرهای کوتاه',
            ],
        ];

        $drivers = [];
        foreach ($scenarios as $data) {
            $drivers[] = Driver::updateOrCreate(
                ['license_number' => $data['license_number']],
                array_merge($data, ['company_id' => $company->id])
            );
        }

        return $drivers;
    }

    private function seedVehicles(Company $company, array $drivers): array
    {
        $scenarios = [
            [
                'bus_number' => 'BUS-KBL-025',
                'bus_type' => 'VIP',
                'model' => 'Scania Maral',
                'year' => 2023,
                'seat_capacity' => 25,
                'features' => ['wifi', 'air_conditioning', 'reclining_seats', 'entertainment'],
                'driver_ids' => [$drivers[0]->id],
                'status' => 'active',
            ],
            [
                'bus_number' => 'BUS-KBL-029',
                'bus_type' => 'VIP',
                'model' => 'Volvo 9700',
                'year' => 2022,
                'seat_capacity' => 29,
                'features' => ['wifi', 'air_conditioning', 'reclining_seats', 'entertainment'],
                'driver_ids' => [$drivers[0]->id],
                'status' => 'active',
            ],
            [
                'bus_number' => 'BUS-KBL-032',
                'bus_type' => 'VIP',
                'model' => 'MAN Lions Coach',
                'year' => 2021,
                'seat_capacity' => 32,
                'features' => ['wifi', 'air_conditioning', 'reclining_seats', 'entertainment'],
                'driver_ids' => [$drivers[4]->id],
                'status' => 'active',
            ],
            [
                'bus_number' => 'BUS-KBL-101',
                'bus_type' => 'VIP',
                'model' => 'Scania K440',
                'year' => 2022,
                'seat_capacity' => 35,
                'features' => ['wifi', 'air_conditioning', 'reclining_seats', 'entertainment'],
                'driver_ids' => [$drivers[0]->id],
                'status' => 'active',
            ],
            [
                'bus_number' => 'BUS-MZR-036',
                'bus_type' => 'Semi-VIP',
                'model' => 'Mercedes-Benz Travego',
                'year' => 2020,
                'seat_capacity' => 36,
                'features' => ['air_conditioning', 'wifi', 'reclining_seats'],
                'driver_ids' => [$drivers[2]->id],
                'status' => 'active',
            ],
            [
                'bus_number' => 'BUS-MZR-303',
                'bus_type' => 'Semi-VIP',
                'model' => 'MAN Lions Coach',
                'year' => 2019,
                'seat_capacity' => 40,
                'features' => ['air_conditioning', 'wifi'],
                'driver_ids' => [$drivers[2]->id],
                'status' => 'active',
            ],
            [
                'bus_number' => 'BUS-HRT-044',
                'bus_type' => 'Regular',
                'model' => 'Volvo B11R',
                'year' => 2020,
                'seat_capacity' => 44,
                'features' => ['air_conditioning', 'reclining_seats'],
                'driver_ids' => [$drivers[1]->id],
                'status' => 'active',
            ],
            [
                'bus_number' => 'BUS-KDH-404',
                'bus_type' => 'Regular',
                'model' => 'Volvo B11R',
                'year' => 2015,
                'seat_capacity' => 45,
                'features' => ['air_conditioning'],
                'driver_ids' => [],
                'status' => 'inactive',
            ],
            [
                'bus_number' => 'BUS-HRT-202',
                'bus_type' => 'Regular',
                'model' => 'Mercedes-Benz Travego',
                'year' => 2020,
                'seat_capacity' => 50,
                'features' => ['air_conditioning', 'reclining_seats'],
                'driver_ids' => [$drivers[1]->id],
                'status' => 'active',
            ],
        ];

        $vehicles = [];
        foreach ($scenarios as $data) {
            $vehicles[] = Vehicle::updateOrCreate(
                ['bus_number' => $data['bus_number'], 'company_id' => $company->id],
                $data
            );
        }

        return $vehicles;
    }

    private function seedRoutes(Company $company, User $user): void
    {
        $city = fn (string $code) => City::where('code', $code)->first()?->id;

        $routes = [
            ['origin' => 'KBL', 'dest' => 'HRT', 'km' => 650, 'hours' => 8, 'active' => true],
            ['origin' => 'KBL', 'dest' => 'MZR', 'km' => 420, 'hours' => 6, 'active' => true],
            ['origin' => 'KBL', 'dest' => 'KDH', 'km' => 480, 'hours' => 7, 'active' => true],
            ['origin' => 'HRT', 'dest' => 'KDH', 'km' => 520, 'hours' => 7.5, 'active' => true],
            ['origin' => 'KBL', 'dest' => 'JBD', 'km' => 160, 'hours' => 2.5, 'active' => true],
            ['origin' => 'MZR', 'dest' => 'KDZ', 'km' => 200, 'hours' => 3, 'active' => true],
            ['origin' => 'KBL', 'dest' => 'GZN', 'km' => 230, 'hours' => 3.5, 'active' => false],
            ['origin' => 'HRT', 'dest' => 'MZR', 'km' => 560, 'hours' => 7, 'active' => true],
        ];

        foreach ($routes as $route) {
            $originId = $city($route['origin']);
            $destId = $city($route['dest']);

            if (! $originId || ! $destId) {
                continue;
            }

            Route::updateOrCreate(
                [
                    'company_id' => $company->id,
                    'origin_city_id' => $originId,
                    'destination_city_id' => $destId,
                ],
                [
                    'distance_km' => $route['km'],
                    'estimated_duration_min' => (int) ($route['hours'] * 60),
                    'is_active' => $route['active'],
                    'created_by' => $user->id,
                ]
            );
        }
    }
}

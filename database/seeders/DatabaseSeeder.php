<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Agency;
use App\Models\Company;
use App\Models\Route;
use App\Models\Trip;
use App\Models\Seat;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Seed provinces first
        $this->call(ProvinceSeeder::class);

        // Seed cities
        $this->call(CitySeeder::class);

        // Create admin user
        User::create([
            'name' => 'مدیر سیستم',
            'email' => 'admin@example.com',
            'password' => \Hash::make('password'),
            'role' => 'admin',
            'email_verified_at' => now(),
        ]);

        // Create agencies
        $agencies = Agency::factory(3)->create([
            'status' => 'approved'
        ]);

        // Create agency users
        foreach ($agencies as $agency) {
            User::factory()->create([
                'name' => $agency->name . ' User',
                'email' => $agency->email,
                'agency_id' => $agency->id,
                'role' => 'agency',
            ]);
        }

        // Create companies
        $companies = Company::factory(5)->create();

        // Seed terminals for companies
        $this->call(TerminalSeeder::class);

        // Create routes
        $routes = [
            ['origin' => 'تهران', 'destination' => 'مشهد', 'slug' => 'tehran-mashhad', 'distance_km' => 900],
            ['origin' => 'تهران', 'destination' => 'اصفهان', 'slug' => 'tehran-isfahan', 'distance_km' => 450],
            ['origin' => 'تهران', 'destination' => 'شیراز', 'slug' => 'tehran-shiraz', 'distance_km' => 850],
            ['origin' => 'مشهد', 'destination' => 'تهران', 'slug' => 'mashhad-tehran', 'distance_km' => 900],
            ['origin' => 'اصفهان', 'destination' => 'تهران', 'slug' => 'isfahan-tehran', 'distance_km' => 450],
        ];

        foreach ($routes as $routeData) {
            Route::create($routeData);
        }

        // Create trips for today and tomorrow
        $routes = Route::all();
        $busTypes = ['VIP', 'Regular', 'Semi-VIP'];

        foreach ($routes as $route) {
            foreach ($companies as $company) {
                // Create trips for today
                $trip = Trip::create([
                    'company_id' => $company->id,
                    'route_id' => $route->id,
                    'bus_number' => 'BUS-' . rand(100, 999),
                    'bus_type' => $busTypes[array_rand($busTypes)],
                    'departure_time' => now()->setTime(rand(6, 22), rand(0, 59)),
                    'arrival_time' => now()->setTime(rand(6, 22), rand(0, 59)),
                    'departure_date' => now()->toDateString(),
                    'price' => rand(50000, 200000),
                    'total_seats' => 40,
                    'available_seats' => 40,
                ]);

                // Create seats for this trip
                for ($i = 1; $i <= 40; $i++) {
                    Seat::create([
                        'trip_id' => $trip->id,
                        'seat_number' => 'A' . $i,
                        'status' => 'available',
                        'price' => $trip->price,
                    ]);
                }

                // Create trips for tomorrow
                $tripTomorrow = Trip::create([
                    'company_id' => $company->id,
                    'route_id' => $route->id,
                    'bus_number' => 'BUS-' . rand(100, 999),
                    'bus_type' => $busTypes[array_rand($busTypes)],
                    'departure_time' => now()->addDay()->setTime(rand(6, 22), rand(0, 59)),
                    'arrival_time' => now()->addDay()->setTime(rand(6, 22), rand(0, 59)),
                    'departure_date' => now()->addDay()->toDateString(),
                    'price' => rand(50000, 200000),
                    'total_seats' => 40,
                    'available_seats' => 40,
                ]);

                // Create seats for tomorrow's trip
                for ($i = 1; $i <= 40; $i++) {
                    Seat::create([
                        'trip_id' => $tripTomorrow->id,
                        'seat_number' => 'A' . $i,
                        'status' => 'available',
                        'price' => $tripTomorrow->price,
                    ]);
                }
            }
        }
    }
}

<?php

namespace Database\Seeders;

use App\Models\Terminal;
use App\Models\City;
use App\Models\Company;
use Illuminate\Database\Seeder;

class TerminalSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Get all companies
        $companies = Company::all();

        // Get cities
        $cities = City::all();

        if ($companies->isEmpty() || $cities->isEmpty()) {
            $this->command->warn('No companies or cities found. Please run other seeders first.');
            return;
        }

        // Create terminals for each company
        foreach ($companies as $company) {
            // Priority cities: Kabul and Herat
            $priorityCities = $cities->whereIn('name', ['کابل', 'هرات']);
            $otherCities = $cities->whereNotIn('name', ['کابل', 'هرات']);

            // Create terminals for priority cities first
            foreach ($priorityCities as $city) {
                // Create 2-3 terminals for Kabul and Herat
                $terminalCount = $city->name === 'کابل' ? 3 : 2;

                for ($i = 1; $i <= $terminalCount; $i++) {
                    Terminal::create([
                        'company_id' => $company->id,
                        'city_id' => $city->id,
                        'name' => 'ترمینال ' . $company->name . ' - ' . $city->name . ' ' . $i,
                        'name_en' => $company->name . ' Terminal - ' . $city->name_en . ' ' . $i,
                        'latitude' => $city->latitude + (rand(-50, 50) / 1000), // More variation
                        'longitude' => $city->longitude + (rand(-50, 50) / 1000),
                        'address' => 'آدرس ترمینال ' . $company->name . ' در ' . $city->name . ' - ترمینال شماره ' . $i,
                        'contact_number' => '0' . rand(700000000, 799999999),
                        'contact_email' => 'terminal' . $i . '@' . strtolower(str_replace(' ', '', $company->name)) . '.com',
                        'facilities' => [
                            'parking' => true,
                            'restaurant' => true,
                            'waiting_area' => true,
                            'ticket_office' => true,
                            'security' => true,
                            'wifi' => true,
                            'atm' => true,
                            'restroom' => true,
                            'cafe' => rand(0, 1) == 1,
                        ],
                        'is_active' => true,
                    ]);
                }
            }

            // Create terminals for other cities (1-2 per city)
            $randomCities = $otherCities->random(rand(1, 2));
            foreach ($randomCities as $city) {
                Terminal::create([
                    'company_id' => $company->id,
                    'city_id' => $city->id,
                    'name' => 'ترمینال ' . $company->name . ' - ' . $city->name,
                    'name_en' => $company->name . ' Terminal - ' . $city->name_en,
                    'latitude' => $city->latitude + (rand(-10, 10) / 1000),
                    'longitude' => $city->longitude + (rand(-10, 10) / 1000),
                    'address' => 'آدرس ترمینال ' . $company->name . ' در ' . $city->name,
                    'contact_number' => '0' . rand(700000000, 799999999),
                    'contact_email' => 'terminal@' . strtolower(str_replace(' ', '', $company->name)) . '.com',
                    'facilities' => [
                        'parking' => true,
                        'restaurant' => rand(0, 1) == 1,
                        'waiting_area' => true,
                        'ticket_office' => true,
                        'security' => true,
                        'wifi' => rand(0, 1) == 1,
                        'atm' => rand(0, 1) == 1,
                    ],
                    'is_active' => true,
                ]);
            }
        }

        $this->command->info('Terminals created successfully for all companies.');
    }
}

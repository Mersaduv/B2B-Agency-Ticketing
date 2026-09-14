<?php

namespace Database\Seeders;

use App\Models\City;
use App\Models\Province;
use Illuminate\Database\Seeder;

class CitySeeder extends Seeder
{
    public function run(): void
    {
        $cities = require database_path('data/afghanistan_cities.php');

        foreach ($cities as $cityData) {
            $province = Province::where('code', $cityData['province_code'])->first();

            if (! $province) {
                $this->command->warn("Province {$cityData['province_code']} not found for city {$cityData['code']}");

                continue;
            }

            City::updateOrCreate(
                ['code' => $cityData['code']],
                [
                    'name' => $cityData['name'],
                    'name_en' => $cityData['name_en'],
                    'province_id' => $province->id,
                    'province' => $province->name_dari,
                    'country' => 'Afghanistan',
                    'latitude' => $cityData['lat'],
                    'longitude' => $cityData['lng'],
                    'is_active' => true,
                ]
            );
        }

        $this->command->info('Seeded '.count($cities).' Afghanistan cities.');

        // Remove legacy cities without code (from old seeder)
        City::whereNull('code')->orWhere('code', '')->delete();
    }
}

<?php

namespace Database\Seeders;

use App\Models\City;
use Illuminate\Database\Seeder;

class CitySeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $cities = [
            // کابل
            ['name' => 'کابل', 'name_en' => 'Kabul', 'province' => 'کابل', 'latitude' => 34.5553, 'longitude' => 69.2075],

            // هرات
            ['name' => 'هرات', 'name_en' => 'Herat', 'province' => 'هرات', 'latitude' => 34.3482, 'longitude' => 62.1997],

            // مزار شریف
            ['name' => 'مزار شریف', 'name_en' => 'Mazar-i-Sharif', 'province' => 'بلخ', 'latitude' => 36.7008, 'longitude' => 67.1109],

            // قندهار
            ['name' => 'قندهار', 'name_en' => 'Kandahar', 'province' => 'قندهار', 'latitude' => 31.6282, 'longitude' => 65.7372],

            // جلال‌آباد
            ['name' => 'جلال‌آباد', 'name_en' => 'Jalalabad', 'province' => 'ننگرهار', 'latitude' => 34.4260, 'longitude' => 70.4515],

            // غزنی
            ['name' => 'غزنی', 'name_en' => 'Ghazni', 'province' => 'غزنی', 'latitude' => 33.5451, 'longitude' => 68.4174],

            // بامیان
            ['name' => 'بامیان', 'name_en' => 'Bamyan', 'province' => 'بامیان', 'latitude' => 34.8167, 'longitude' => 67.8167],

            // کندهار
            ['name' => 'کندهار', 'name_en' => 'Kandahar', 'province' => 'کندهار', 'latitude' => 31.6282, 'longitude' => 65.7372],
        ];

        foreach ($cities as $city) {
            City::create($city);
        }
    }
}

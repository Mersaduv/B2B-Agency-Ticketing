<?php

namespace Database\Seeders;

use App\Models\VehicleType;
use Illuminate\Database\Seeder;

class VehicleTypeSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $vehicleTypes = [
            [
                'name' => 'اتوبوس معمولی',
                'name_en' => 'Regular Bus',
                'description' => 'اتوبوس معمولی با امکانات پایه',
                'min_capacity' => 30,
                'max_capacity' => 50,
                'amenities' => ['air_conditioning', 'reclining_seats'],
                'base_price_multiplier' => 1.00
            ],
            [
                'name' => 'اتوبوس VIP',
                'name_en' => 'VIP Bus',
                'description' => 'اتوبوس VIP با امکانات پیشرفته',
                'min_capacity' => 20,
                'max_capacity' => 35,
                'amenities' => ['air_conditioning', 'reclining_seats', 'wifi', 'entertainment', 'blankets'],
                'base_price_multiplier' => 1.50
            ],
            [
                'name' => 'مینی بوس',
                'name_en' => 'Mini Bus',
                'description' => 'مینی بوس برای مسیرهای کوتاه',
                'min_capacity' => 10,
                'max_capacity' => 25,
                'amenities' => ['air_conditioning'],
                'base_price_multiplier' => 0.80
            ],
            [
                'name' => 'اتوبوس خواب',
                'name_en' => 'Sleeper Bus',
                'description' => 'اتوبوس خواب برای مسیرهای طولانی',
                'min_capacity' => 15,
                'max_capacity' => 30,
                'amenities' => ['sleeping_berths', 'air_conditioning', 'blankets', 'pillows'],
                'base_price_multiplier' => 2.00
            ]
        ];

        foreach ($vehicleTypes as $type) {
            VehicleType::updateOrCreate(
                ['name_en' => $type['name_en']],
                array_merge($type, ['is_active' => true])
            );
        }
    }
}

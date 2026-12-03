<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * ریست تمیز: فقط نقش‌ها، شهرهای واقعی افغانستان، ۳ کاربر تست و تنظیمات کیف پول.
 * بدون ناوگان/مسیر/سفر/بلیت/داده PerfCity.
 *
 * php artisan migrate:fresh --seed --seeder=CleanBaselineSeeder
 */
class CleanBaselineSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
            ProvinceSeeder::class,
            CitySeeder::class,
            VehicleTypeSeeder::class,
            AgencyTransportTestSeeder::class,
            SuperAdminSeeder::class,
            WalletSystemSeeder::class,
        ]);

        $this->command->newLine();
        $this->command->info('=== دیتابیس تمیز آماده است (بدون داده عملیاتی) ===');
        $this->command->table(
            ['پنل', 'ایمیل', 'رمز'],
            [
                ['Admin', 'superadmin@example.com', 'password'],
                ['Agency', 'agency@test.com', 'password'],
                ['Transport', 'transport@test.com', 'password'],
            ]
        );
    }
}

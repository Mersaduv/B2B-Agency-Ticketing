<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * Seeder اصلی دمو — داده‌های افغانستان با سناریوهای واقع‌گرایانه.
 *
 * اجرا: php artisan db:seed
 * یا:  php artisan db:seed --class=DemoDatabaseSeeder
 */
class DemoDatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
            ProvinceSeeder::class,
            CitySeeder::class,
            AgencyTransportTestSeeder::class,
            SuperAdminSeeder::class,
            WalletSystemSeeder::class,
            TransportFleetSeeder::class,
            DemoDataSeeder::class,
        ]);

        $this->command->newLine();
        $this->command->info('=== داده‌های دمو آماده است ===');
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

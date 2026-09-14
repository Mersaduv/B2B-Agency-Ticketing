<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database with Afghanistan demo data.
     */
    public function run(): void
    {
        $this->call(DemoDatabaseSeeder::class);
    }
}

<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Role;
use App\Models\Agency;
use Illuminate\Support\Facades\Hash;

class UserSeeder extends Seeder
{
    public function run()
    {
        // Get roles
        $adminRole = Role::where('name', 'admin')->first();
        $agencyManagerRole = Role::where('name', 'agency_manager')->first();
        $agencyAgentRole = Role::where('name', 'agency_agent')->first();
        $agencyCounterRole = Role::where('name', 'agency_counter')->first();

        // Get agencies
        $agencies = Agency::all();

        // Create users
        $users = [
            // Admin users
            [
                'name' => 'admin1',
                'fullname' => 'مدیر سیستم 1',
                'email' => 'admin1@example.com',
                'username' => 'admin1',
                'password' => Hash::make('password'),
                'status' => 'active',
                'role' => 'admin',
                'role_id' => $adminRole->id,
            ],
            [
                'name' => 'admin2',
                'fullname' => 'مدیر سیستم 2',
                'email' => 'admin2@example.com',
                'username' => 'admin2',
                'password' => Hash::make('password'),
                'status' => 'active',
                'role' => 'admin',
                'role_id' => $adminRole->id,
            ],
            [
                'name' => 'admin3',
                'fullname' => 'مدیر سیستم 3',
                'email' => 'admin3@example.com',
                'username' => 'admin3',
                'password' => Hash::make('password'),
                'status' => 'inactive',
                'role' => 'admin',
                'role_id' => $adminRole->id,
            ],

            // Agency Manager users
            [
                'name' => 'agency_manager1',
                'fullname' => 'احمد محمدی',
                'email' => 'ahmad@agency1.com',
                'username' => 'ahmad_mohammadi',
                'password' => Hash::make('password'),
                'status' => 'active',
                'role' => 'agency_manager',
                'role_id' => $agencyManagerRole->id,
                'agency_id' => $agencies->first()?->id,
            ],
            [
                'name' => 'agency_manager2',
                'fullname' => 'فاطمه احمدی',
                'email' => 'fatemeh@agency2.com',
                'username' => 'fatemeh_ahmadi',
                'password' => Hash::make('password'),
                'status' => 'active',
                'role' => 'agency_manager',
                'role_id' => $agencyManagerRole->id,
                'agency_id' => $agencies->skip(1)->first()?->id,
            ],
            [
                'name' => 'agency_manager3',
                'fullname' => 'علی رضایی',
                'email' => 'ali@agency3.com',
                'username' => 'ali_rezaei',
                'password' => Hash::make('password'),
                'status' => 'suspended',
                'role' => 'agency_manager',
                'role_id' => $agencyManagerRole->id,
                'agency_id' => $agencies->skip(2)->first()?->id,
            ],

            // Agency Agent users
            [
                'name' => 'agent1',
                'fullname' => 'مریم حسینی',
                'email' => 'maryam@agency1.com',
                'username' => 'maryam_hosseini',
                'password' => Hash::make('password'),
                'status' => 'active',
                'role' => 'agency_agent',
                'role_id' => $agencyAgentRole->id,
                'agency_id' => $agencies->first()?->id,
            ],
            [
                'name' => 'agent2',
                'fullname' => 'حسن کریمی',
                'email' => 'hasan@agency2.com',
                'username' => 'hasan_karimi',
                'password' => Hash::make('password'),
                'status' => 'active',
                'role' => 'agency_agent',
                'role_id' => $agencyAgentRole->id,
                'agency_id' => $agencies->skip(1)->first()?->id,
            ],
            [
                'name' => 'agent3',
                'fullname' => 'زهرا نوری',
                'email' => 'zahra@agency3.com',
                'username' => 'zahra_nouri',
                'password' => Hash::make('password'),
                'status' => 'inactive',
                'role' => 'agency_agent',
                'role_id' => $agencyAgentRole->id,
                'agency_id' => $agencies->skip(2)->first()?->id,
            ],
            [
                'name' => 'agent4',
                'fullname' => 'محمد صادقی',
                'email' => 'mohammad@agency1.com',
                'username' => 'mohammad_sadeghi',
                'password' => Hash::make('password'),
                'status' => 'active',
                'role' => 'agency_agent',
                'role_id' => $agencyAgentRole->id,
                'agency_id' => $agencies->first()?->id,
            ],

            // Agency Counter users
            [
                'name' => 'counter1',
                'fullname' => 'نرگس احمدی',
                'email' => 'narges@agency2.com',
                'username' => 'narges_ahmadi',
                'password' => Hash::make('password'),
                'status' => 'active',
                'role' => 'agency_counter',
                'role_id' => $agencyCounterRole->id,
                'agency_id' => $agencies->skip(1)->first()?->id,
            ],
            [
                'name' => 'counter2',
                'fullname' => 'رضا محمدی',
                'email' => 'reza@agency3.com',
                'username' => 'reza_mohammadi',
                'password' => Hash::make('password'),
                'status' => 'active',
                'role' => 'agency_counter',
                'role_id' => $agencyCounterRole->id,
                'agency_id' => $agencies->skip(2)->first()?->id,
            ],
            [
                'name' => 'counter3',
                'fullname' => 'سارا رضایی',
                'email' => 'sara@agency1.com',
                'username' => 'sara_rezaei',
                'password' => Hash::make('password'),
                'status' => 'suspended',
                'role' => 'agency_counter',
                'role_id' => $agencyCounterRole->id,
                'agency_id' => $agencies->first()?->id,
            ],
            [
                'name' => 'counter4',
                'fullname' => 'امیر حسینی',
                'email' => 'amir@agency2.com',
                'username' => 'amir_hosseini',
                'password' => Hash::make('password'),
                'status' => 'inactive',
                'role' => 'agency_counter',
                'role_id' => $agencyCounterRole->id,
                'agency_id' => $agencies->skip(1)->first()?->id,
            ],
            [
                'name' => 'counter5',
                'fullname' => 'لیلا کریمی',
                'email' => 'leila@agency3.com',
                'username' => 'leila_karimi',
                'password' => Hash::make('password'),
                'status' => 'active',
                'role' => 'agency_counter',
                'role_id' => $agencyCounterRole->id,
                'agency_id' => $agencies->skip(2)->first()?->id,
            ],
        ];

        foreach ($users as $userData) {
            $user = User::create([
                'name' => $userData['name'],
                'fullname' => $userData['fullname'],
                'email' => $userData['email'],
                'username' => $userData['username'],
                'password' => $userData['password'],
                'status' => $userData['status'],
                'role' => $userData['role'],
                'agency_id' => $userData['agency_id'] ?? null,
            ]);

            // Assign role
            if ($userData['role_id']) {
                $user->roles()->attach($userData['role_id']);
            }
        }

        $this->command->info('15 کاربر با موفقیت ایجاد شد!');
    }
}

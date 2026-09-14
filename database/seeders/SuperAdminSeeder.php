<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        $superAdminRole = Role::where('display_name', 'مدیر کل سیستم')->first();

        if (! $superAdminRole) {
            $this->command->error('نقش «مدیر کل سیستم» یافت نشد. ابتدا RolePermissionSeeder را اجرا کنید.');

            return;
        }

        $user = User::updateOrCreate(
            ['email' => 'superadmin@example.com'],
            [
                'name' => 'superadmin',
                'fullname' => 'مدیر کل سیستم',
                'username' => 'superadmin',
                'password' => Hash::make('password'),
                'role' => 'super_admin',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );

        $user->roles()->sync([$superAdminRole->id]);

        $this->command->info('Super Admin created successfully!');
        $this->command->info('Email: superadmin@example.com');
        $this->command->info('Password: password');
    }
}

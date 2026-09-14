<?php

namespace Database\Seeders;

use App\Models\Agency;
use App\Models\Company;
use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AgencyTransportTestSeeder extends Seeder
{
    public function run(): void
    {
        $agencyManagerRole = Role::where('display_name', 'مدیر آژانس')->first();
        $transportAdminRole = Role::where('display_name', 'مدیر شرکت حمل‌ونقل')->first();

        if (! $agencyManagerRole || ! $transportAdminRole) {
            $this->command->error('نقش‌ها یافت نشد. ابتدا RolePermissionSeeder را اجرا کنید.');

            return;
        }

        $agency = Agency::updateOrCreate(
            ['email' => 'agency@test.com'],
            [
                'name' => 'آژانس تست',
                'phone' => '0712345678',
                'telephone' => '021234567',
                'address' => 'کابل، ناحیه ۱۰، خیابان تست',
                'city' => 'کابل',
                'license_number' => 'AG-TEST-001',
                'status' => 'approved',
                'kyc_status' => 'approved',
                'kyc_submitted_at' => now(),
                'kyc_approved_at' => now(),
                'wallet_balance' => 1000000,
                'establishment_date' => now()->subYears(2)->toDateString(),
                'tazkira_number' => '1234567890',
                'gender' => 'male',
                'birth_date' => now()->subYears(35)->toDateString(),
            ]
        );

        $agencyUser = User::updateOrCreate(
            ['email' => 'agency@test.com'],
            [
                'name' => 'agency_test',
                'fullname' => 'مدیر آژانس تست',
                'username' => 'agency_test',
                'phone_number' => '0712345678',
                'password' => Hash::make('password'),
                'agency_id' => $agency->id,
                'role' => 'agency_manager',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );
        $agencyUser->roles()->sync([$agencyManagerRole->id]);

        $company = Company::updateOrCreate(
            ['email' => 'transport@test.com'],
            [
                'name' => 'شرکت حمل‌ونقل تست',
                'phone' => '0798765432',
                'telephone' => '021987654',
                'address' => 'کابل، ناحیه ۵، خیابان ترانسپورت',
                'city' => 'کابل',
                'license_number' => 'TR-TEST-001',
                'type' => 'transport',
                'is_active' => true,
                'verification_status' => 'approved',
                'verification_submitted_at' => now(),
                'verification_approved_at' => now(),
                'establishment_date' => now()->subYears(3)->toDateString(),
                'tazkira_number' => '0987654321',
                'gender' => 'male',
                'birth_date' => now()->subYears(40)->toDateString(),
            ]
        );

        $transportUser = User::updateOrCreate(
            ['email' => 'transport@test.com'],
            [
                'name' => 'transport_test',
                'fullname' => 'مدیر ترانسپورت تست',
                'username' => 'transport_test',
                'phone_number' => '0798765432',
                'password' => Hash::make('password'),
                'company_id' => $company->id,
                'role' => 'transport_admin',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );
        $transportUser->roles()->sync([$transportAdminRole->id]);

        $this->command->info('کاربران تست پنل آژانس و ترانسپورت ایجاد شدند.');
        $this->command->info('Agency: agency@test.com / password');
        $this->command->info('Transport: transport@test.com / password');
    }
}

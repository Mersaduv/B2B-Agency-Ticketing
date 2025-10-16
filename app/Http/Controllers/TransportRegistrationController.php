<?php

namespace App\Http\Controllers;

use App\Models\Company;
use App\Models\User;
use App\Models\Role;
use App\Services\LicenseNumberGenerator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rules;
use Inertia\Inertia;

class TransportRegistrationController extends Controller
{
    public function show()
    {
        return Inertia::render('Transport/Register');
    }

    public function store(Request $request)
    {
        $request->validate([
            // Step 1: Authentication
            'username' => 'required|string|max:255|unique:users,username',
            'password' => ['required', 'confirmed', Rules\Password::defaults()],

            // Step 2: Contact Person Information
            'contact_name' => 'required|string|max:255',
            'contact_email' => 'required|email',
            'contact_phone' => 'required|string|max:20',

            // Step 3: Company Information
            'company_name' => 'required|string|max:255',
            'company_email' => 'required|email|unique:companies,email',
            'company_phone' => 'required|string|max:20',
            'company_address' => 'required|string|max:500',
            'city' => 'required|string|max:255',
            'telephone' => 'nullable|string|max:20',
            'fax' => 'nullable|string|max:20',

            // Terms and Conditions
            'terms_accepted' => 'required|accepted',
        ]);

        DB::beginTransaction();

        try {
            // Generate unique license number for transport company
            $licenseNumber = LicenseNumberGenerator::generateSequentialTransportLicenseNumber();

            // Create Company
            $company = Company::create([
                'name' => $request->company_name,
                'email' => $request->company_email,
                'phone' => $request->company_phone,
                'telephone' => $request->telephone,
                'fax' => $request->fax,
                'address' => $request->company_address,
                'city' => $request->city,
                'license_number' => $licenseNumber, // Auto-generated license number
                'is_active' => true, // Auto-activated, but verification required for full access
                'type' => 'transport', // Transport company
                'verification_status' => 'pending', // Verification pending
            ]);

            // Create User Account
            $user = User::create([
                'name' => $request->contact_name,
                'username' => $request->username,
                'fullname' => $request->contact_name, // نام کامل همان نام تماس است
                'email' => $request->contact_email,
                'phone_number' => $request->contact_phone,
                'password' => Hash::make($request->password),
                'company_id' => $company->id,
                'role' => 'transport_manager', // Backward compatibility
                'status' => 'active', // Auto-activated
            ]);

            // Assign the "مدیر شرکت حمل‌ونقل" role (Transport Company Manager) with maximum permissions
            $transportManagerRole = Role::where('display_name', 'مدیر شرکت حمل‌ونقل')
                ->where('scope', 'transport')
                ->first();

            if ($transportManagerRole) {
                $user->assignRole($transportManagerRole);
            }

            DB::commit();

            return redirect()->route('login')->with('success', 'درخواست ثبت‌نام شما با موفقیت ارسال شد. پس از تأیید، می‌توانید وارد شوید.');

        } catch (\Exception $e) {
            DB::rollback();

            return back()->withErrors([
                'error' => 'خطا در ثبت‌نام. لطفاً دوباره تلاش کنید.'
            ])->withInput();
        }
    }
}

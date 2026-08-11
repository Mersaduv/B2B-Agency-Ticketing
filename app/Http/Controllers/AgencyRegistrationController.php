<?php

namespace App\Http\Controllers;

use App\Models\Agency;
use App\Models\User;
use App\Models\Role;
use App\Services\LicenseNumberGenerator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules;
use Inertia\Inertia;

class AgencyRegistrationController extends Controller
{
    public function show()
    {
        return Inertia::render('Agency/Register');
    }

    public function store(Request $request)
    {
        $request->validate([
            // Step 1: Authentication
            'username' => [
                'required',
                'string',
                'max:255',
                Rule::unique('users', 'username'),
            ],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],

            // Step 2: Personal Information
            'fullname' => 'required|string|max:255',
            'phone' => 'required|string|regex:/^07[0-9]{8}$/|size:10',
            'email' => [
                'required',
                'string',
                'email',
                'max:255',
                Rule::unique('agencies', 'email'),
                Rule::unique('users', 'email'),
                'regex:/^[^\s@]+@[^\s@]+\.[^\s@]+$/',
            ],

            // Step 3: Agency Information
            'agency_name' => 'required|string|max:255',
            'city' => 'required|string|max:255',
            'telephone' => 'nullable|string|regex:/^[0-9]{8,9}$/',
            'fax' => 'nullable|string|regex:/^[0-9]{8,9}$/',
            'address' => 'required|string|max:500',

            // Step 4: KYC Documents (optional during registration, can be submitted later)
            'business_license' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:2048',
        ], [
            // Custom error messages in Persian
            'username.required' => 'نام کاربری الزامی است',
            'username.unique' => 'این نام کاربری قبلاً استفاده شده است',
            'password.required' => 'رمز عبور الزامی است',
            'password.confirmed' => 'تکرار رمز عبور مطابقت ندارد',
            'fullname.required' => 'نام و نام خانوادگی الزامی است',
            'phone.required' => 'شماره تلفن همراه الزامی است',
            'phone.regex' => 'شماره موبایل باید 10 رقم و با 07 شروع شود',
            'phone.size' => 'شماره موبایل باید دقیقاً 10 رقم باشد',
            'email.required' => 'آدرس ایمیل الزامی است',
            'email.email' => 'فرمت ایمیل صحیح نیست',
            'email.unique' => 'این ایمیل قبلاً استفاده شده است',
            'email.regex' => 'فرمت ایمیل صحیح نیست (مثال: user@domain.com)',
            'agency_name.required' => 'نام آژانس الزامی است',
            'city.required' => 'شهر الزامی است',
            'telephone.regex' => 'تلفن ثابت باید 8-9 رقم باشد',
            'fax.regex' => 'فکس باید 8-9 رقم باشد',
            'address.required' => 'آدرس الزامی است',
            'business_license.mimes' => 'فایل مجوز کسب و کار باید PDF، JPG یا PNG باشد',
            'business_license.max' => 'حجم فایل مجوز کسب و کار نباید بیش از 2 مگابایت باشد',
        ]);

        // Handle file uploads
        $businessLicensePath = null;

        if ($request->hasFile('business_license')) {
            $businessLicensePath = $request->file('business_license')->store('kyc/business_licenses', 'public');
        }

        // Generate unique license number for agency
        $licenseNumber = LicenseNumberGenerator::generateSequentialAgencyLicenseNumber();

        // Create agency
        $agency = Agency::create([
            'name' => $request->agency_name,
            'email' => $request->email,
            'phone' => $request->phone,
            'telephone' => $request->telephone,
            'fax' => $request->fax,
            'address' => $request->address,
            'city' => $request->city,
            'license_number' => $licenseNumber, // Auto-generated license number
            'status' => 'approved', // Auto-approved, but KYC required for full access
            'business_license_path' => $businessLicensePath,
            'kyc_status' => $businessLicensePath ? 'pending' : 'pending',
            'kyc_submitted_at' => $businessLicensePath ? now() : null,
        ]);

        // Create user for agency
        $user = User::create([
            'name' => $request->username,
            'fullname' => $request->fullname,
            'username' => $request->username,
            'email' => $request->email,
            'phone_number' => $request->phone,
            'password' => Hash::make($request->password),
            'agency_id' => $agency->id,
            'role' => 'agency_manager', // Backward compatibility
            'status' => 'active',
        ]);

        // Assign the "مدیر آژانس" role (Agency Manager) with maximum permissions
        $agencyManagerRole = Role::where('display_name', 'مدیر آژانس')
            ->where('scope', 'agency')
            ->first();

        if ($agencyManagerRole) {
            $user->assignRole($agencyManagerRole);
        }

        return redirect()->route('login')->with('success', 'ثبت نام با موفقیت انجام شد. می‌توانید وارد شوید.');
    }
}

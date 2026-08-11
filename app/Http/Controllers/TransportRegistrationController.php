<?php

namespace App\Http\Controllers;

use App\Models\Company;
use App\Models\User;
use App\Models\Role;
use App\Services\LicenseNumberGenerator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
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
            'username' => [
                'required',
                'string',
                'max:255',
                Rule::unique('users', 'username'),
            ],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],

            // Step 2: Contact Person Information
            'contact_name' => 'required|string|max:255',
            'contact_email' => [
                'required',
                'email',
                Rule::unique('users', 'email'),
            ],
            'contact_phone' => 'required|string|max:20',

            // Step 3: Company Information
            'company_name' => 'required|string|max:255',
            'company_email' => [
                'required',
                'email',
                Rule::unique('companies', 'email'),
            ],
            'company_phone' => 'required|string|max:20',
            'company_address' => 'required|string|max:500',
            'city' => 'required|string|max:255',
            'telephone' => 'nullable|string|max:20',
            'fax' => 'nullable|string|max:20',

            // Terms and Conditions
            'terms_accepted' => 'required|accepted',
        ], [
            'username.required' => 'نام کاربری الزامی است',
            'username.max' => 'نام کاربری نمی‌تواند بیش از ۲۵۵ حرف باشد',
            'username.unique' => 'این نام کاربری قبلاً استفاده شده است',

            'password.required' => 'رمز عبور الزامی است',
            'password.confirmed' => 'تکرار رمز عبور مطابقت ندارد',

            'contact_name.required' => 'نام و نام خانوادگی مسئول الزامی است',
            'contact_name.max' => 'نام مسئول نمی‌تواند بیش از ۲۵۵ حرف باشد',

            'contact_email.required' => 'ایمیل مسئول الزامی است',
            'contact_email.email' => 'فرمت ایمیل مسئول صحیح نیست',
            'contact_email.unique' => 'این ایمیل قبلاً برای حساب کاربری استفاده شده است',

            'contact_phone.required' => 'شماره تماس مسئول الزامی است',
            'contact_phone.max' => 'شماره تماس مسئول نمی‌تواند بیش از ۲۰ رقم باشد',

            'company_name.required' => 'نام شرکت الزامی است',
            'company_name.max' => 'نام شرکت نمی‌تواند بیش از ۲۵۵ حرف باشد',

            'company_email.required' => 'ایمیل شرکت الزامی است',
            'company_email.email' => 'فرمت ایمیل شرکت صحیح نیست',
            'company_email.unique' => 'این ایمیل قبلاً برای شرکت دیگری ثبت شده است',

            'company_phone.required' => 'شماره تلفن شرکت الزامی است',
            'company_phone.max' => 'شماره تلفن شرکت نمی‌تواند بیش از ۲۰ رقم باشد',

            'company_address.required' => 'آدرس شرکت الزامی است',
            'company_address.max' => 'آدرس شرکت نمی‌تواند بیش از ۵۰۰ حرف باشد',

            'city.required' => 'شهر الزامی است',
            'city.max' => 'نام شهر نمی‌تواند بیش از ۲۵۵ حرف باشد',

            'telephone.max' => 'تلفن ثابت نمی‌تواند بیش از ۲۰ رقم باشد',
            'fax.max' => 'فکس نمی‌تواند بیش از ۲۰ رقم باشد',

            'terms_accepted.required' => 'پذیرش شرایط و قوانین الزامی است',
            'terms_accepted.accepted' => 'برای ادامه باید شرایط و قوانین را بپذیرید',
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

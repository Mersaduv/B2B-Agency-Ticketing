<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class VerificationController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        $company = $user->company;

        if (!$company) {
            return redirect()->route('dashboard')->withErrors([
                'message' => 'شرکت یافت نشد.'
            ]);
        }

        return Inertia::render('Transport/Verification', [
            'company' => $company,
            'verification_status' => $company->verification_status,
            'verification_submitted_at' => $company->verification_submitted_at,
            'verification_approved_at' => $company->verification_approved_at,
            'verification_notes' => $company->verification_notes,
        ]);
    }

    public function store(Request $request)
    {
        $user = Auth::user();
        $company = $user->company;

        if (!$company) {
            return redirect()->back()->withErrors([
                'message' => 'شرکت یافت نشد.'
            ]);
        }

        $request->validate([
            // Company Information
            'tazkira_number' => 'required|string|max:255',
            'gender' => 'required|in:male,female',
            'birth_date' => 'required|date',
            'establishment_date' => 'required|date',
            'additional_addresses' => 'nullable|array',
            'additional_addresses.*.city' => 'required_with:additional_addresses|string|max:255',
            'additional_addresses.*.address' => 'required_with:additional_addresses|string|max:500',

            // Document Image URLs
            'company_logo_url' => 'required|string',
            'office_exterior_url' => 'required|string',
            'owner_photo_url' => 'required|string',
            'business_license_url' => 'nullable|string',
            'transport_license_url' => 'nullable|string',
        ], [
            'tazkira_number.required' => 'شماره تذکره الزامی است',
            'gender.required' => 'جنسیت الزامی است',
            'gender.in' => 'جنسیت باید مرد یا زن باشد',
            'birth_date.required' => 'تاریخ تولد الزامی است',
            'birth_date.date' => 'تاریخ تولد باید معتبر باشد',
            'establishment_date.required' => 'تاریخ تاسیس شرکت الزامی است',
            'establishment_date.date' => 'تاریخ تاسیس باید معتبر باشد',
            'company_logo_url.required' => 'تصویر لوگوی شرکت الزامی است',
            'office_exterior_url.required' => 'تصویر نمای بیرون دفتر الزامی است',
            'owner_photo_url.required' => 'تصویر صاحب شرکت الزامی است',
        ]);

        // Update company with verification information
        $company->update([
            'tazkira_number' => $request->tazkira_number,
            'gender' => $request->gender,
            'birth_date' => $request->birth_date,
            'establishment_date' => $request->establishment_date,
            'additional_addresses' => json_encode($request->additional_addresses ?? []),
            'company_logo_path' => $request->company_logo_url,
            'office_exterior_path' => $request->office_exterior_url,
            'owner_photo_path' => $request->owner_photo_url,
            'business_license_path' => $request->business_license_url,
            'transport_license_path' => $request->transport_license_url,
            'verification_status' => 'pending',
            'verification_submitted_at' => now(),
        ]);

        return redirect()->back()->with('success', 'مدارک احراز هویت با موفقیت ارسال شد.');
    }

    public function update(Request $request)
    {
        $user = Auth::user();
        $company = $user->company;

        if (!$company) {
            return redirect()->back()->withErrors([
                'message' => 'شرکت یافت نشد.'
            ]);
        }

        $request->validate([
            // Company Information
            'tazkira_number' => 'required|string|max:255',
            'gender' => 'required|in:male,female',
            'birth_date' => 'required|date',
            'establishment_date' => 'required|date',
            'additional_addresses' => 'nullable|array',
            'additional_addresses.*.city' => 'required_with:additional_addresses|string|max:255',
            'additional_addresses.*.address' => 'required_with:additional_addresses|string|max:500',

            // Document Image URLs (optional for update)
            'company_logo_url' => 'nullable|string',
            'office_exterior_url' => 'nullable|string',
            'owner_photo_url' => 'nullable|string',
            'business_license_url' => 'nullable|string',
            'transport_license_url' => 'nullable|string',
        ], [
            'tazkira_number.required' => 'شماره تذکره الزامی است',
            'gender.required' => 'جنسیت الزامی است',
            'gender.in' => 'جنسیت باید مرد یا زن باشد',
            'birth_date.required' => 'تاریخ تولد الزامی است',
            'birth_date.date' => 'تاریخ تولد باید معتبر باشد',
            'establishment_date.required' => 'تاریخ تاسیس شرکت الزامی است',
            'establishment_date.date' => 'تاریخ تاسیس باید معتبر باشد',
        ]);

        $updateData = [
            'tazkira_number' => $request->tazkira_number,
            'gender' => $request->gender,
            'birth_date' => $request->birth_date,
            'establishment_date' => $request->establishment_date,
            'additional_addresses' => json_encode($request->additional_addresses ?? []),
        ];

        // Handle image URLs (only if provided)
        if ($request->filled('company_logo_url')) {
            $updateData['company_logo_path'] = $request->company_logo_url;
        }
        if ($request->filled('office_exterior_url')) {
            $updateData['office_exterior_path'] = $request->office_exterior_url;
        }
        if ($request->filled('owner_photo_url')) {
            $updateData['owner_photo_path'] = $request->owner_photo_url;
        }
        if ($request->filled('business_license_url')) {
            $updateData['business_license_path'] = $request->business_license_url;
        }
        if ($request->filled('transport_license_url')) {
            $updateData['transport_license_path'] = $request->transport_license_url;
        }

        // If any images were updated or additional addresses changed, update verification status to pending
        $hasImageUpdates = $request->filled('company_logo_url') || $request->filled('office_exterior_url') ||
            $request->filled('owner_photo_url') || $request->filled('business_license_url') || $request->filled('transport_license_url');

        // Check if additional addresses have changed
        $currentAddresses = json_decode($company->getRawOriginal('additional_addresses') ?? '[]', true);
        $newAddresses = $request->additional_addresses ?? [];
        $addressesChanged = json_encode($currentAddresses) !== json_encode($newAddresses);

        if ($hasImageUpdates || $addressesChanged) {
            $updateData['verification_status'] = 'pending';
            $updateData['verification_submitted_at'] = now();
        }

        $company->update($updateData);

        return redirect()->back()->with('success', 'مدارک احراز هویت با موفقیت به‌روزرسانی شد.');
    }
}

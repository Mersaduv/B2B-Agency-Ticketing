<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\Agency;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class KycController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        $agency = $user->agency;

        if (!$agency) {
            return redirect()->route('dashboard')->withErrors([
                'message' => 'آژانس یافت نشد.'
            ]);
        }


        return Inertia::render('Agency/Kyc/Index', [
            'agency' => $agency,
            'kyc_status' => $agency->kyc_status,
            'kyc_submitted_at' => $agency->kyc_submitted_at,
            'kyc_approved_at' => $agency->kyc_approved_at,
            'kyc_notes' => $agency->kyc_notes,
        ]);
    }

    public function store(Request $request)
    {
        $user = Auth::user();
        $agency = $user->agency;

        if (!$agency) {
            return redirect()->back()->withErrors([
                'message' => 'آژانس یافت نشد.'
            ]);
        }

        $request->validate([
            // Personal Information
            'tazkira_number' => 'required|string|max:255',
            'gender' => 'required|string|in:male,female',
            'birth_date' => 'required|date|before:today',

            // Agency Information
            'establishment_date' => 'required|date|before:today',

            // Document Image URLs
            'agency_logo_url' => 'required|string',
            'office_exterior_url' => 'required|string',
            'owner_photo_url' => 'required|string',
            'business_license_url' => 'nullable|string',
            'tazkira_image_url' => 'required|string',

            // Additional Addresses
            'additional_addresses' => 'nullable|array',
            'additional_addresses.*.city' => 'required_with:additional_addresses|string|max:255',
            'additional_addresses.*.address' => 'required_with:additional_addresses|string|max:500',
        ], [
            'tazkira_number.required' => 'شماره تذکره الزامی است',
            'gender.required' => 'جنسیت الزامی است',
            'gender.in' => 'جنسیت نامعتبر است',
            'birth_date.required' => 'تاریخ تولد الزامی است',
            'birth_date.date' => 'فرمت تاریخ تولد صحیح نیست',
            'birth_date.before' => 'تاریخ تولد باید قبل از امروز باشد',
            'establishment_date.required' => 'تاریخ تاسیس آژانس الزامی است',
            'establishment_date.date' => 'فرمت تاریخ تاسیس صحیح نیست',
            'establishment_date.before' => 'تاریخ تاسیس باید قبل از امروز باشد',
            'agency_logo_url.required' => 'تصویر لوگوی آژانس الزامی است',
            'office_exterior_url.required' => 'تصویر نمای بیرون دفتر الزامی است',
            'owner_photo_url.required' => 'تصویر صاحب آژانس الزامی است',
            'tazkira_image_url.required' => 'تصویر تذکره الزامی است',
        ]);


        // Update agency with KYC information
        $agency->update([
            'tazkira_number' => $request->tazkira_number,
            'gender' => $request->gender,
            'birth_date' => $request->birth_date,
            'establishment_date' => $request->establishment_date,
            'agency_logo_path' => $request->agency_logo_url,
            'office_exterior_path' => $request->office_exterior_url,
            'owner_photo_path' => $request->owner_photo_url,
            'business_license_path' => $request->business_license_url,
            'tazkira_image_path' => $request->tazkira_image_url,
            'additional_addresses' => json_encode($request->additional_addresses ?? []),
            'kyc_status' => 'pending',
            'kyc_submitted_at' => now(),
        ]);

        return redirect()->back()->with('success', 'مدارک احراز هویت با موفقیت ارسال شد.');
    }

    public function update(Request $request)
    {
        $user = Auth::user();
        $agency = $user->agency;

        if (!$agency) {
            return redirect()->back()->withErrors([
                'message' => 'آژانس یافت نشد.'
            ]);
        }

        $request->validate([
            // Personal Information
            'tazkira_number' => 'required|string|max:255',
            'gender' => 'required|string|in:male,female',
            'birth_date' => 'required|date|before:today',

            // Agency Information
            'establishment_date' => 'required|date|before:today',

            // Document Image URLs (optional for update)
            'agency_logo_url' => 'nullable|string',
            'office_exterior_url' => 'nullable|string',
            'owner_photo_url' => 'nullable|string',
            'business_license_url' => 'nullable|string',
            'tazkira_image_url' => 'nullable|string',

            // Additional Addresses
            'additional_addresses' => 'nullable|array',
            'additional_addresses.*.city' => 'required_with:additional_addresses|string|max:255',
            'additional_addresses.*.address' => 'required_with:additional_addresses|string|max:500',
        ], [
            'tazkira_number.required' => 'شماره تذکره الزامی است',
            'gender.required' => 'جنسیت الزامی است',
            'gender.in' => 'جنسیت نامعتبر است',
            'birth_date.required' => 'تاریخ تولد الزامی است',
            'birth_date.date' => 'فرمت تاریخ تولد صحیح نیست',
            'birth_date.before' => 'تاریخ تولد باید قبل از امروز باشد',
            'establishment_date.required' => 'تاریخ تاسیس آژانس الزامی است',
            'establishment_date.date' => 'فرمت تاریخ تاسیس صحیح نیست',
            'establishment_date.before' => 'تاریخ تاسیس باید قبل از امروز باشد',
        ]);


        $updateData = [
            'tazkira_number' => $request->tazkira_number,
            'gender' => $request->gender,
            'birth_date' => $request->birth_date,
            'establishment_date' => $request->establishment_date,
            'additional_addresses' => json_encode($request->additional_addresses ?? []),
        ];

        // Handle image URLs (only if provided)
        if ($request->filled('agency_logo_url')) {
            $updateData['agency_logo_path'] = $request->agency_logo_url;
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
        if ($request->filled('tazkira_image_url')) {
            $updateData['tazkira_image_path'] = $request->tazkira_image_url;
        }

        // If any images were updated or additional addresses changed, update KYC status to pending
        $hasImageUpdates = $request->filled('agency_logo_url') || $request->filled('office_exterior_url') ||
            $request->filled('owner_photo_url') || $request->filled('business_license_url') || $request->filled('tazkira_image_url');

        // Check if additional addresses have changed
        $currentAddresses = json_decode($agency->additional_addresses ?? '[]', true);
        $newAddresses = $request->additional_addresses ?? [];
        $addressesChanged = json_encode($currentAddresses) !== json_encode($newAddresses);

        if ($hasImageUpdates || $addressesChanged) {
            $updateData['kyc_status'] = 'pending';
            $updateData['kyc_submitted_at'] = now();
        }

        $agency->update($updateData);

        return redirect()->back()->with('success', 'مدارک احراز هویت با موفقیت به‌روزرسانی شد.');
    }
}

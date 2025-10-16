<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Agency;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class KycReviewController extends Controller
{
    public function index()
    {
        $agencies = Agency::with(['users', 'kycApprovedBy'])
            ->whereNotNull('kyc_submitted_at')
            ->orderBy('kyc_submitted_at', 'desc')
            ->get();

        return Inertia::render('Admin/Agencies/KycReview', [
            'agencies' => $agencies
        ]);
    }

    public function approve(Request $request, Agency $agency)
    {
        $request->validate([
            'kyc_notes' => 'nullable|string|max:1000',
        ]);

        // Check if KYC documents have been submitted
        if (!$agency->kyc_submitted_at) {
            return redirect()->back()->withErrors([
                'message' => 'مدارک احراز هویت هنوز ارسال نشده است.'
            ]);
        }

        $agency->approveKyc(Auth::user());

        if ($request->kyc_notes) {
            $agency->update(['kyc_notes' => $request->kyc_notes]);
        }

        return redirect()->back()->with('success', 'مدارک احراز هویت آژانس تایید شد.');
    }

    public function reject(Request $request, Agency $agency)
    {
        $request->validate([
            'kyc_notes' => 'required|string|max:1000',
        ], [
            'kyc_notes.required' => 'دلیل رد KYC الزامی است',
        ]);

        // Check if KYC documents have been submitted
        if (!$agency->kyc_submitted_at) {
            return redirect()->back()->withErrors([
                'message' => 'مدارک احراز هویت هنوز ارسال نشده است.'
            ]);
        }

        $agency->rejectKyc($request->kyc_notes, Auth::user());

        return redirect()->back()->with('success', 'مدارک احراز هویت آژانس رد شد.');
    }

    public function setUnderReview(Agency $agency)
    {
        $agency->update([
            'kyc_status' => 'under_review',
            'kyc_approved_by' => Auth::id(),
        ]);

        return redirect()->back()->with('success', 'وضعیت آژانس به "در حال بررسی" تغییر یافت.');
    }
}

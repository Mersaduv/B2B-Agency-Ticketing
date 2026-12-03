<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Agency;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class AgencyManagementController extends Controller
{
    public function index(Request $request)
    {
        $query = Agency::with(['users', 'approvedBy', 'kycApprovedBy']);

        // Filter by status
        if ($request->has('status') && $request->status !== '') {
            $query->where('status', $request->status);
        }

        // Filter by KYC status
        if ($request->has('kyc_status') && $request->kyc_status !== '') {
            $query->where('kyc_status', $request->kyc_status);
        }

        // Search by name or email
        if ($request->has('search') && $request->search !== '') {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('license_number', 'like', "%{$search}%");
            });
        }

        $agencies = $query->orderBy('created_at', 'desc')->paginate(15);

        return Inertia::render('Admin/Agencies/Index', [
            'agencies' => $agencies,
            'filters' => $request->only(['status', 'kyc_status', 'search']),
            'statusOptions' => [
                ['value' => 'pending', 'label' => 'در انتظار تایید'],
                ['value' => 'approved', 'label' => 'تایید شده'],
                ['value' => 'suspended', 'label' => 'معلق'],
                ['value' => 'rejected', 'label' => 'رد شده'],
            ],
            'kycStatusOptions' => [
                ['value' => 'pending', 'label' => 'در انتظار احراز هویت'],
                ['value' => 'approved', 'label' => 'احراز هویت تایید شده'],
                ['value' => 'rejected', 'label' => 'احراز هویت رد شده'],
                ['value' => 'under_review', 'label' => 'در حال بررسی'],
            ],
        ]);
    }

    public function show(Agency $agency)
    {
        $agency->load([
            'users' => function ($query) {
                $query->orderBy('created_at', 'desc');
            },
            'users.roles',
            'approvedBy',
            'kycApprovedBy'
        ]);

        return Inertia::render('Admin/Agencies/Show', [
            'agency' => $agency,
        ]);
    }

    public function update(Request $request, Agency $agency)
    {
        $request->validate([
            'business_type' => 'nullable|string|in:travel_agency,bus_company,transport_company',
            'registration_number' => 'nullable|string|max:255',
            'establishment_date' => 'nullable|date|before:today',
        ], [
            'business_type.in' => 'نوع کسب و کار نامعتبر است',
            'registration_number.max' => 'شماره ثبت نباید بیش از 255 کاراکتر باشد',
            'establishment_date.date' => 'فرمت تاریخ تاسیس صحیح نیست',
            'establishment_date.before' => 'تاریخ تاسیس باید قبل از امروز باشد',
        ]);

        $agency->update([
            'business_type' => $request->business_type,
            'registration_number' => $request->registration_number,
            'establishment_date' => $request->establishment_date,
        ]);

        return redirect()->back()->with('success', 'اطلاعات تکمیلی آژانس به‌روزرسانی شد.');
    }

    public function approve(Request $request, Agency $agency)
    {
        // If agency doesn't have a proper license number, generate one
        if (!$agency->license_number || strpos($agency->license_number, 'PENDING-') === 0) {
            $licenseNumber = \App\Services\LicenseNumberGenerator::generateSequentialAgencyLicenseNumber();
        } else {
            $licenseNumber = $agency->license_number;
        }

        $agency->update([
            'status' => 'approved',
            'license_number' => $licenseNumber,
            'approved_at' => now(),
            'approved_by' => Auth::id(),
        ]);

        return redirect()->back()->with('success', 'آژانس با موفقیت تایید شد.');
    }

    public function reject(Request $request, Agency $agency)
    {
        $request->validate([
            'rejection_reason' => 'required|string|max:1000',
        ], [
            'rejection_reason.required' => 'دلیل رد الزامی است',
        ]);

        $agency->update([
            'status' => 'rejected',
            'rejection_reason' => $request->rejection_reason,
        ]);

        return redirect()->back()->with('success', 'آژانس رد شد.');
    }

    public function suspend(Request $request, Agency $agency)
    {
        $request->validate([
            'suspension_reason' => 'required|string|max:1000',
        ], [
            'suspension_reason.required' => 'دلیل تعلیق الزامی است',
        ]);

        $agency->update([
            'status' => 'suspended',
            'suspension_reason' => $request->suspension_reason,
        ]);

        return redirect()->back()->with('success', 'آژانس معلق شد.');
    }

    public function unsuspend(Request $request, Agency $agency)
    {
        $request->validate([
            'unsuspend_reason' => 'required|string|max:1000',
        ], [
            'unsuspend_reason.required' => 'دلیل لغو تعلیق الزامی است',
        ]);

        $agency->update([
            'status' => 'approved',
            'suspension_reason' => null,
        ]);

        return redirect()->back()->with('success', 'تعلیق آژانس لغو شد.');
    }

    public function approveKyc(Request $request, Agency $agency)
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

    public function rejectKyc(Request $request, Agency $agency)
    {
        $request->validate([
            'kyc_notes' => 'required|string|max:1000',
        ], [
            'kyc_notes.required' => 'دلیل رد احراز هویت الزامی است',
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

    public function updateKycStatus(Request $request, Agency $agency)
    {
        $request->validate([
            'kyc_status' => 'required|in:pending,approved,rejected,under_review',
            'kyc_notes' => 'nullable|string|max:1000',
        ]);

        $updateData = [
            'kyc_status' => $request->kyc_status,
        ];

        if ($request->kyc_notes) {
            $updateData['kyc_notes'] = $request->kyc_notes;
        }

        if ($request->kyc_status === 'approved') {
            $updateData['kyc_approved_at'] = now();
            $updateData['kyc_approved_by'] = Auth::id();
        }

        $agency->update($updateData);

        return redirect()->back()->with('success', 'وضعیت مدارک احراز هویت به‌روزرسانی شد.');
    }

    public function users(Request $request)
    {
        $query = User::with(['agency', 'roles'])
            ->whereNotNull('agency_id');

        // Filter by agency
        if ($request->has('agency') && $request->agency !== '') {
            $query->where('agency_id', $request->agency);
        }

        // Filter by status
        if ($request->has('status') && $request->status !== '') {
            $query->where('status', $request->status);
        }

        // Filter by role
        if ($request->has('role') && $request->role !== '') {
            $query->whereHas('roles', function ($q) use ($request) {
                $q->where('roles.id', $request->role);
            });
        }

        // Search by name, email, or phone
        if ($request->has('search') && $request->search !== '') {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('fullname', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('phone_number', 'like', "%{$search}%");
            });
        }

        // Sort
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        $users = $query->paginate(20);

        // Get agencies for filter dropdown
        $agencies = Agency::select('id', 'name')->orderBy('name')->get();

        // Get roles for filter dropdown
        $roles = \App\Models\Role::where('scope', 'agency')
            ->select('id', 'display_name')
            ->orderBy('display_name')
            ->get();

        return Inertia::render('Admin/Agencies/Users', [
            'users' => $users,
            'agencies' => $agencies,
            'roles' => $roles,
            'filters' => $request->only(['agency', 'status', 'role', 'search', 'sort_by', 'sort_order']),
            'statusOptions' => [
                ['value' => 'active', 'label' => 'فعال'],
                ['value' => 'inactive', 'label' => 'غیرفعال'],
                ['value' => 'suspended', 'label' => 'معلق'],
            ],
        ]);
    }

    public function destroy(Agency $agency)
    {
        if ($agency->users()->count() > 0) {
            return redirect()->back()->withErrors([
                'message' => 'نمی‌توان آژانسی که دارای کاربر است را حذف کرد. ابتدا کاربران آژانس را حذف کنید.',
            ]);
        }

        if ($agency->bookings()->exists()) {
            return redirect()->back()->withErrors([
                'message' => 'نمی‌توان آژانسی که بلیت دارد را حذف کرد (حفظ یکپارچگی مالی/فروش).',
            ]);
        }

        if ($agency->walletTransactions()->exists()) {
            return redirect()->back()->withErrors([
                'message' => 'نمی‌توان آژانسی که تراکنش کیف‌پول دارد را حذف کرد.',
            ]);
        }

        if ($agency->topupRequests()->exists()) {
            return redirect()->back()->withErrors([
                'message' => 'نمی‌توان آژانسی که درخواست شارژ دارد را حذف کرد.',
            ]);
        }

        $agencyName = $agency->name;
        $agency->delete();

        return redirect()->route('admin.agencies.index')->with('success', "آژانس '{$agencyName}' با موفقیت حذف شد.");
    }
}

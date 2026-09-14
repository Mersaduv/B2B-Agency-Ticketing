<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Company;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class TransportCompanyController extends Controller
{
    /**
     * Display a listing of transport companies.
     */
    public function index(Request $request)
    {
        $query = Company::where('type', 'transport')
            ->with(['users' => function ($query) {
                $query->whereHas('roles', function ($q) {
                    $q->whereIn('name', ['transport_admin', 'transport_manager']);
                })->orWhere(function ($q) {
                    $q->whereIn('role', ['transport_admin', 'transport_manager']);
                });
            }])
            ->withCount('users')
            ->orderBy('created_at', 'desc');

        // Filter by status
        if ($request->has('status') && $request->status !== 'all') {
            if ($request->status === 'active') {
                $query->where('is_active', true);
            } elseif ($request->status === 'inactive') {
                $query->where('is_active', false);
            }
        }

        // Filter by verification status
        if ($request->has('verification_status') && $request->verification_status !== 'all') {
            $query->where('verification_status', $request->verification_status);
        }

        // Search
        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('license_number', 'like', "%{$search}%");
            });
        }

        $companies = $query->paginate(15)->withQueryString();

        // Statistics
        $stats = [
            'total' => Company::where('type', 'transport')->count(),
            'active' => Company::where('type', 'transport')->where('is_active', true)->count(),
            'inactive' => Company::where('type', 'transport')->where('is_active', false)->count(),
            'verification_pending' => Company::where('type', 'transport')->where('verification_status', 'pending')->count(),
            'verification_approved' => Company::where('type', 'transport')->where('verification_status', 'approved')->count(),
            'verification_rejected' => Company::where('type', 'transport')->where('verification_status', 'rejected')->count(),
            'total_users' => User::whereNotNull('company_id')->whereHas('company', function ($q) {
                $q->where('type', 'transport');
            })->count(),
        ];

        return Inertia::render('Admin/TransportCompanies/Index', [
            'companies' => $companies,
            'stats' => $stats,
            'filters' => [
                'status' => $request->status ?? 'all',
                'verification_status' => $request->verification_status ?? 'all',
                'search' => $request->search ?? '',
            ],
        ]);
    }

    /**
     * Display the specified transport company.
     */
    public function show(Company $company)
    {
        if ($company->type !== 'transport') {
            abort(404);
        }

        // Load all related data with proper relationships
        $company->load([
            'users' => function ($query) {
                $query->orderBy('created_at', 'desc');
            },
            'users.roles',
            'vehicles' => function ($query) {
                $query->orderBy('created_at', 'desc');
            },
            'routes' => function ($query) {
                $query->orderBy('created_at', 'desc');
            },
            'trips' => function ($query) {
                $query->orderBy('created_at', 'desc')->limit(10);
            }
        ]);

        return Inertia::render('Admin/TransportCompanies/Show', [
            'company' => $company,
        ]);
    }

    /**
     * Update the specified transport company.
     */
    public function update(Request $request, Company $company)
    {
        if ($company->type !== 'transport') {
            abort(404);
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:companies,email,' . $company->id,
            'phone' => 'required|string|max:20',
            'telephone' => 'nullable|string|max:20',
            'fax' => 'nullable|string|max:20',
            'city' => 'nullable|string|max:255',
            'address' => 'required|string|max:500',
            'description' => 'nullable|string|max:1000',
            'license_number' => 'required|string|max:255',
        ]);

        $company->update($request->only([
            'name',
            'email',
            'phone',
            'telephone',
            'fax',
            'city',
            'address',
            'description',
            'license_number',
        ]));

        return redirect()->back()->with('success', 'اطلاعات شرکت با موفقیت به‌روزرسانی شد.');
    }

    /**
     * Approve the transport company.
     */
    public function approve(Company $company)
    {
        if ($company->type !== 'transport') {
            abort(404);
        }

        $company->update([
            'is_active' => true,
            'verification_status' => 'approved',
            'verification_approved_at' => $company->verification_approved_at ?? now(),
        ]);

        return redirect()->back()->with('success', 'شرکت حمل‌ونقل با موفقیت تأیید شد.');
    }

    /**
     * Reject the transport company.
     */
    public function reject(Request $request, Company $company)
    {
        if ($company->type !== 'transport') {
            abort(404);
        }

        $request->validate([
            'reason' => 'required|string|max:500',
        ]);

        $company->update([
            'is_active' => false,
            'verification_status' => 'rejected',
            'verification_notes' => $request->reason,
        ]);

        return redirect()->back()->with('success', 'شرکت حمل‌ونقل رد شد.');
    }

    /**
     * Suspend the transport company.
     */
    public function suspend(Request $request, Company $company)
    {
        if ($company->type !== 'transport') {
            abort(404);
        }

        $request->validate([
            'reason' => 'required|string|max:500',
        ]);

        $company->update([
            'is_active' => false,
        ]);

        return redirect()->back()->with('success', 'شرکت حمل‌ونقل به حالت تعلیق درآمد.');
    }

    /**
     * Unsuspend the transport company.
     */
    public function unsuspend(Request $request, Company $company)
    {
        if ($company->type !== 'transport') {
            abort(404);
        }

        $request->validate([
            'unsuspend_reason' => 'required|string|max:500',
        ], [
            'unsuspend_reason.required' => 'دلیل لغو تعلیق الزامی است',
        ]);

        $company->update([
            'is_active' => true,
            'verification_status' => 'approved',
            'verification_approved_at' => $company->verification_approved_at ?? now(),
        ]);

        return redirect()->back()->with('success', 'تعلیق شرکت حمل‌ونقل برداشته شد.');
    }

    /**
     * Approve verification of transport company.
     */
    public function approveVerification(Request $request, Company $company)
    {
        if ($company->type !== 'transport') {
            abort(404);
        }

        $request->validate([
            'notes' => 'nullable|string|max:500',
        ]);

        $company->update([
            'verification_status' => 'approved',
            'verification_approved_at' => now(),
            'verification_notes' => $request->notes,
            'is_active' => true,
        ]);

        return redirect()->back()->with('success', 'احراز هویت شرکت با موفقیت تأیید شد.');
    }

    /**
     * Reject verification of transport company.
     */
    public function rejectVerification(Request $request, Company $company)
    {
        if ($company->type !== 'transport') {
            abort(404);
        }

        $request->validate([
            'reason' => 'required|string|max:500',
        ]);

        $company->update([
            'verification_status' => 'rejected',
            'verification_notes' => $request->reason,
        ]);

        return redirect()->back()->with('success', 'احراز هویت شرکت رد شد.');
    }

    /**
     * Set verification under review.
     */
    public function setUnderReview(Company $company)
    {
        if ($company->type !== 'transport') {
            abort(404);
        }

        $company->update([
            'verification_status' => 'under_review',
        ]);

        return redirect()->back()->with('success', 'وضعیت احراز هویت به "در حال بررسی" تغییر یافت.');
    }

    /**
     * Display verification review page.
     */
    public function verificationReview()
    {
        $companies = Company::where('type', 'transport')
            ->whereIn('verification_status', ['pending', 'under_review'])
            ->with(['users' => function ($query) {
                $query->whereHas('roles', function ($q) {
                    $q->whereIn('name', ['transport_admin', 'transport_manager']);
                })->orWhere(function ($q) {
                    $q->whereIn('role', ['transport_admin', 'transport_manager']);
                });
            }])
            ->orderBy('verification_submitted_at', 'desc')
            ->paginate(10);

        return Inertia::render('Admin/TransportCompanies/VerificationReview', [
            'companies' => $companies,
        ]);
    }

    /**
     * Display transport company users.
     */
    public function users(Request $request)
    {
        $query = User::with(['company', 'roles'])
            ->whereNotNull('company_id')
            ->whereHas('company', function ($q) {
                $q->where('type', 'transport');
            });

        // Filter by company
        if ($request->has('company') && $request->company !== '') {
            $query->where('company_id', $request->company);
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

        // Get companies for filter dropdown
        $companies = Company::where('type', 'transport')
            ->select('id', 'name')
            ->orderBy('name')
            ->get();

        // Get roles for filter dropdown
        $roles = \App\Models\Role::where('scope', 'transport')
            ->select('id', 'display_name')
            ->orderBy('display_name')
            ->get();

        return Inertia::render('Admin/TransportCompanies/Users', [
            'users' => $users,
            'companies' => $companies,
            'roles' => $roles,
            'filters' => $request->only(['company', 'status', 'role', 'search', 'sort_by', 'sort_order']),
            'statusOptions' => [
                ['value' => 'active', 'label' => 'فعال'],
                ['value' => 'inactive', 'label' => 'غیرفعال'],
                ['value' => 'suspended', 'label' => 'معلق'],
            ],
        ]);
    }
}

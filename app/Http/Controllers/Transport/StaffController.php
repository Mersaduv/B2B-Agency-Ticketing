<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Inertia\Inertia;

class StaffController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        $company = $user->company;

        if (!$company) {
            return redirect()->route('transport.dashboard')->withErrors([
                'message' => 'شرکت حمل‌ونقل یافت نشد.'
            ]);
        }

        $query = User::where('company_id', $company->id);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('fullname', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }
        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }
        if ($request->filled('role') && $request->role !== 'all') {
            $query->where('role', $request->role);
        }

        $staff = $query
            ->orderByDesc('created_at')
            ->paginate(\App\Support\PageLoadPolicy::LIST_PAGE_SIZE)
            ->withQueryString();

        return Inertia::render('Transport/Staff/Index', [
            'staff' => $staff,
            'company' => $company->only(['id', 'name']),
            'filters' => $request->only(['search', 'status', 'role']),
            'stats' => [
                'total' => User::where('company_id', $company->id)->count(),
                'active' => User::where('company_id', $company->id)->where('status', 'active')->count(),
                'managers' => User::where('company_id', $company->id)->where('role', 'transport_manager')->count(),
                'inactive' => User::where('company_id', $company->id)->where('status', '!=', 'active')->count(),
            ],
        ]);
    }

    public function create()
    {
        $user = Auth::user();
        $company = $user->company;

        if (!$company) {
            return redirect()->route('transport.dashboard')->withErrors([
                'message' => 'شرکت حمل‌ونقل یافت نشد.'
            ]);
        }

        return Inertia::render('Transport/Staff/Create', [
            'company' => $company,
        ]);
    }

    public function store(Request $request)
    {
        $user = Auth::user();
        $company = $user->company;

        if (!$company) {
            return redirect()->back()->withErrors([
                'message' => 'شرکت حمل‌ونقل یافت نشد.'
            ]);
        }

        $request->validate([
            'fullname' => 'required|string|max:255',
            'username' => 'required|string|max:255|unique:users,username',
            'email' => 'required|string|email|max:255|unique:users,email',
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'role' => 'required|string|in:transport_admin,transport_manager,transport_staff',
            'status' => 'required|string|in:active,inactive,suspended',
        ], [
            'fullname.required' => 'نام کامل الزامی است',
            'username.required' => 'نام کاربری الزامی است',
            'username.unique' => 'این نام کاربری قبلاً استفاده شده است',
            'email.required' => 'ایمیل الزامی است',
            'email.email' => 'فرمت ایمیل صحیح نیست',
            'email.unique' => 'این ایمیل قبلاً استفاده شده است',
            'password.required' => 'رمز عبور الزامی است',
            'password.confirmed' => 'تایید رمز عبور مطابقت ندارد',
            'role.required' => 'نقش الزامی است',
            'role.in' => 'نقش انتخاب شده معتبر نیست',
            'status.required' => 'وضعیت الزامی است',
            'status.in' => 'وضعیت انتخاب شده معتبر نیست',
        ]);

        User::create([
            'name' => $request->username,
            'fullname' => $request->fullname,
            'username' => $request->username,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'company_id' => $company->id,
            'role' => $request->role,
            'status' => $request->status,
        ]);

        return redirect()->route('transport.staff.index')
            ->with('success', 'کارمند با موفقیت ایجاد شد.');
    }

    public function edit(User $staff)
    {
        $currentUser = Auth::user();
        $company = $currentUser->company;

        if (!$company) {
            return redirect()->route('transport.dashboard')->withErrors([
                'message' => 'شرکت حمل‌ونقل یافت نشد.'
            ]);
        }

        // Check if staff belongs to this company
        if ($staff->company_id !== $company->id) {
            return redirect()->route('transport.staff.index')
                ->withErrors(['message' => 'دسترسی غیرمجاز']);
        }

        return Inertia::render('Transport/Staff/Edit', [
            'staff' => $staff,
            'company' => $company,
        ]);
    }

    public function update(Request $request, User $staff)
    {
        $currentUser = Auth::user();
        $company = $currentUser->company;

        if (!$company) {
            return redirect()->back()->withErrors([
                'message' => 'شرکت حمل‌ونقل یافت نشد.'
            ]);
        }

        // Check if staff belongs to this company
        if ($staff->company_id !== $company->id) {
            return redirect()->route('transport.staff.index')
                ->withErrors(['message' => 'دسترسی غیرمجاز']);
        }

        $request->validate([
            'fullname' => 'required|string|max:255',
            'username' => 'required|string|max:255|unique:users,username,' . $staff->id,
            'email' => 'required|string|email|max:255|unique:users,email,' . $staff->id,
            'password' => 'nullable|confirmed|min:8',
            'role' => 'required|string|in:transport_admin,transport_manager,transport_staff',
            'status' => 'required|string|in:active,inactive,suspended',
        ], [
            'fullname.required' => 'نام کامل الزامی است',
            'username.required' => 'نام کاربری الزامی است',
            'username.unique' => 'این نام کاربری قبلاً استفاده شده است',
            'email.required' => 'ایمیل الزامی است',
            'email.email' => 'فرمت ایمیل صحیح نیست',
            'email.unique' => 'این ایمیل قبلاً استفاده شده است',
            'password.confirmed' => 'تایید رمز عبور مطابقت ندارد',
            'password.min' => 'رمز عبور باید حداقل 8 کاراکتر باشد',
            'role.required' => 'نقش الزامی است',
            'role.in' => 'نقش انتخاب شده معتبر نیست',
            'status.required' => 'وضعیت الزامی است',
            'status.in' => 'وضعیت انتخاب شده معتبر نیست',
        ]);

        $updateData = [
            'name' => $request->username,
            'fullname' => $request->fullname,
            'username' => $request->username,
            'email' => $request->email,
            'role' => $request->role,
            'status' => $request->status,
        ];

        // Only update password if provided
        if ($request->filled('password')) {
            $updateData['password'] = Hash::make($request->password);
        }

        $staff->update($updateData);

        return redirect()->route('transport.staff.index')
            ->with('success', 'کارمند با موفقیت به‌روزرسانی شد.');
    }

    public function updateStatus(Request $request, User $staff)
    {
        $currentUser = Auth::user();
        $company = $currentUser->company;

        if (!$company) {
            return redirect()->back()->withErrors([
                'message' => 'شرکت حمل‌ونقل یافت نشد.'
            ]);
        }

        // Check if staff belongs to this company
        if ($staff->company_id !== $company->id) {
            return redirect()->route('transport.staff.index')
                ->withErrors(['message' => 'دسترسی غیرمجاز']);
        }

        $request->validate([
            'status' => 'required|string|in:active,inactive,suspended',
        ], [
            'status.required' => 'وضعیت الزامی است',
            'status.in' => 'وضعیت انتخاب شده معتبر نیست',
        ]);

        $staff->update([
            'status' => $request->status,
        ]);

        return redirect()->route('transport.staff.index')
            ->with('success', 'وضعیت کارمند با موفقیت به‌روزرسانی شد.');
    }

    public function destroy(User $staff)
    {
        $currentUser = Auth::user();
        $company = $currentUser->company;

        if (!$company) {
            return redirect()->back()->withErrors([
                'message' => 'شرکت حمل‌ونقل یافت نشد.'
            ]);
        }

        // Check if staff belongs to this company
        if ($staff->company_id !== $company->id) {
            return redirect()->route('transport.staff.index')
                ->withErrors(['message' => 'دسترسی غیرمجاز']);
        }

        // Prevent deleting the current user
        if ($staff->id === $currentUser->id) {
            return redirect()->route('transport.staff.index')
                ->withErrors(['message' => 'نمی‌توانید خودتان را حذف کنید']);
        }

        try {
            $staff->delete();
        } catch (\Throwable $e) {
            return redirect()->route('transport.staff.index')
                ->withErrors(['message' => 'حذف کارمند به دلیل وابستگی‌های دیتابیس امکان‌پذیر نیست.']);
        }

        return redirect()->route('transport.staff.index')
            ->with('success', 'کارمند با موفقیت حذف شد.');
    }
}


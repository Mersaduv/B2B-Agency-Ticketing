<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Role;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Inertia\Inertia;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        $agency = $user->agency;

        if (!$agency) {
            return redirect()->route('dashboard')->withErrors([
                'message' => 'آژانس یافت نشد.'
            ]);
        }

        $query = User::where('agency_id', $agency->id)
            ->where('id', '!=', $user->id)
            ->with(['roles:id,display_name']);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('fullname', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $users = $query
            ->orderByDesc('created_at')
            ->paginate(\App\Support\PageLoadPolicy::LIST_PAGE_SIZE)
            ->withQueryString()
            ->through(function ($member) {
                return [
                    'id' => $member->id,
                    'name' => $member->name,
                    'fullname' => $member->fullname,
                    'username' => $member->username,
                    'email' => $member->email,
                    'role' => $member->role,
                    'status' => $member->status,
                    'last_login_at' => $member->last_login_at,
                    'created_at' => $member->created_at,
                    'updated_at' => $member->updated_at,
                    'roles' => $member->roles->map(fn ($role) => [
                        'id' => $role->id,
                        'display_name' => $role->display_name,
                    ]),
                    'effective_role' => $member->getEffectiveRole(),
                    'role_display_name' => $member->getRoleDisplayName(),
                ];
            });

        $availableRoles = Role::active()
            ->where(function ($q) {
                $q->whereIn('display_name', [
                    'agency_manager',
                    'agency_agent',
                    'agency_counter',
                    'مدیر آژانس',
                    'کارمند آژانس',
                    'صندوق‌دار',
                    'ایجنت آژانس',
                ]);
            })
            ->orderBy('created_at', 'desc')
            ->get(['id', 'display_name']);

        if ($availableRoles->isEmpty()) {
            $availableRoles = Role::active()->orderBy('created_at', 'desc')->limit(20)->get(['id', 'display_name']);
        }

        return Inertia::render('Agency/Users/Index', [
            'users' => $users,
            'agency' => $agency->only(['id', 'name']),
            'availableRoles' => $availableRoles,
            'filters' => $request->only(['search']),
        ]);
    }

    public function create()
    {
        $user = Auth::user();
        $agency = $user->agency;

        if (!$agency) {
            return redirect()->route('dashboard')->withErrors([
                'message' => 'آژانس یافت نشد.'
            ]);
        }

        // Get available roles for the form
        $availableRoles = Role::active()
            ->whereIn('name', ['agency_manager', 'agency_agent', 'agency_counter'])
            ->orderBy('created_at', 'desc')
            ->get();

        return Inertia::render('Agency/Users/Create', [
            'agency' => $agency,
            'availableRoles' => $availableRoles,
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
            'fullname' => 'required|string|max:255',
            'username' => 'required|string|max:255|unique:users,username',
            'email' => 'required|string|email|max:255|unique:users,email',
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'role' => 'required|string|in:agency_manager,agency_agent,agency_counter',
            'role_id' => 'prohibited',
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

        $newUser = User::create([
            'name' => $request->username,
            'fullname' => $request->fullname,
            'username' => $request->username,
            'email' => $request->email,
            'password' => $request->password, // hashed cast on User model
            'agency_id' => $agency->id,
            'role' => $request->role,
            'status' => $request->status,
        ]);

        $agencyRole = Role::query()
            ->where('name', $request->role)
            ->where(function ($q) {
                $q->where('scope', 'agency')->orWhereNull('scope');
            })
            ->first();

        if ($agencyRole) {
            $newUser->assignRole($agencyRole);
        }

        return redirect()->route('agency.users.index')
            ->with('success', 'کاربر با موفقیت ایجاد شد.');
    }

    public function edit(User $user)
    {
        $currentUser = Auth::user();
        $agency = $currentUser->agency;

        if (!$agency) {
            return redirect()->route('dashboard')->withErrors([
                'message' => 'آژانس یافت نشد.'
            ]);
        }

        // Check if user belongs to this agency
        if ($user->agency_id !== $agency->id) {
            return redirect()->route('agency.users.index')
                ->withErrors(['message' => 'دسترسی غیرمجاز']);
        }

        return Inertia::render('Agency/Users/Edit', [
            'user' => $user,
            'agency' => $agency,
        ]);
    }

    public function update(Request $request, User $user)
    {
        $currentUser = Auth::user();
        $agency = $currentUser->agency;

        if (!$agency) {
            return redirect()->back()->withErrors([
                'message' => 'آژانس یافت نشد.'
            ]);
        }

        // Check if user belongs to this agency
        if ($user->agency_id !== $agency->id) {
            return redirect()->route('agency.users.index')
                ->withErrors(['message' => 'دسترسی غیرمجاز']);
        }

        $request->validate([
            'fullname' => 'required|string|max:255',
            'username' => 'required|string|max:255|unique:users,username,' . $user->id,
            'email' => 'required|string|email|max:255|unique:users,email,' . $user->id,
            'password' => 'nullable|confirmed|min:8',
            'role' => 'required|string|in:agency_manager,agency_agent,agency_counter',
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

        // Only update password if provided (User model hashed cast)
        if ($request->filled('password')) {
            $updateData['password'] = $request->password;
        }

        $user->update($updateData);

        return redirect()->route('agency.users.index')
            ->with('success', 'کاربر با موفقیت به‌روزرسانی شد.');
    }

    public function destroy(User $user)
    {
        $currentUser = Auth::user();
        $agency = $currentUser->agency;

        if (!$agency) {
            return redirect()->back()->withErrors([
                'message' => 'آژانس یافت نشد.'
            ]);
        }

        // Check if user belongs to this agency
        if ($user->agency_id !== $agency->id) {
            return redirect()->route('agency.users.index')
                ->withErrors(['message' => 'دسترسی غیرمجاز']);
        }

        // Prevent deleting the current user
        if ($user->id === $currentUser->id) {
            return redirect()->route('agency.users.index')
                ->withErrors(['message' => 'نمی‌توانید خودتان را حذف کنید']);
        }

        try {
            $user->delete();
        } catch (\Throwable $e) {
            return redirect()->route('agency.users.index')
                ->withErrors(['message' => 'حذف کاربر به دلیل وابستگی‌های دیتابیس امکان‌پذیر نیست.']);
        }

        return redirect()->route('agency.users.index')
            ->with('success', 'کاربر با موفقیت حذف شد.');
    }
}

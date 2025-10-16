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
    public function index()
    {
        $user = Auth::user();
        $agency = $user->agency;

        if (!$agency) {
            return redirect()->route('dashboard')->withErrors([
                'message' => 'آژانس یافت نشد.'
            ]);
        }

        // Get all users belonging to this agency
        $users = User::where('agency_id', $agency->id)
            ->where('id', '!=', $user->id) // Exclude current user
            ->with(['roles'])
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($user) {
                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'fullname' => $user->fullname,
                    'username' => $user->username,
                    'email' => $user->email,
                    'role' => $user->role, // Keep old role for backward compatibility
                    'status' => $user->status,
                    'last_login_at' => $user->last_login_at,
                    'created_at' => $user->created_at,
                    'updated_at' => $user->updated_at,
                    'roles' => $user->roles->map(function ($role) {
                        return [
                            'id' => $role->id,
                            'name' => $role->name,
                            'display_name' => $role->display_name,
                        ];
                    }),
                    'effective_role' => $user->getEffectiveRole(),
                    'role_display_name' => $user->getRoleDisplayName(),
                ];
            });

        // Get available roles for the form
        $availableRoles = Role::active()
            ->whereIn('name', ['agency_manager', 'agency_agent', 'agency_counter'])
            ->orderBy('created_at', 'desc')
            ->get();

        return Inertia::render('Agency/Users/Index', [
            'users' => $users,
            'agency' => $agency,
            'availableRoles' => $availableRoles,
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
            'role_id' => 'nullable|exists:roles,id',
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
            'password' => Hash::make($request->password),
            'agency_id' => $agency->id,
            'role' => $request->role,
            'status' => $request->status,
        ]);

        // Assign role if provided
        if ($request->has('role_id') && $request->role_id) {
            $role = Role::find($request->role_id);
            if ($role) {
                $newUser->assignRole($role);
            }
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

        // Only update password if provided
        if ($request->filled('password')) {
            $updateData['password'] = Hash::make($request->password);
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

        $user->delete();

        return redirect()->route('agency.users.index')
            ->with('success', 'کاربر با موفقیت حذف شد.');
    }
}

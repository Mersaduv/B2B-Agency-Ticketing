<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Permission;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class PermissionController extends Controller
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

        // Get agency-specific roles
        $agencyRoles = Role::agency()
            ->with(['permissions'])
            ->get()
            ->map(function ($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'display_name' => $role->display_name,
                    'description' => $role->description,
                    'permissions_count' => $role->permissions->count(),
                    'permissions' => $role->permissions->map(function ($permission) {
                        return [
                            'id' => $permission->id,
                            'name' => $permission->name,
                            'display_name' => $permission->display_name,
                            'group' => $permission->group,
                        ];
                    }),
                ];
            });

        // Get all permissions grouped by group
        $permissions = Permission::active()
            ->agency()
            ->ordered()
            ->get()
            ->groupBy('group')
            ->map(function ($groupPermissions) {
                return $groupPermissions->map(function ($permission) {
                    return [
                        'id' => $permission->id,
                        'name' => $permission->name,
                        'display_name' => $permission->display_name,
                        'description' => $permission->description,
                        'group' => $permission->group,
                    ];
                });
            });

        return Inertia::render('Agency/Permissions/Index', [
            'agencyRoles' => $agencyRoles,
            'permissions' => $permissions,
            'agency' => $agency,
        ]);
    }

    public function show(Role $role)
    {
        $user = Auth::user();
        $agency = $user->agency;

        if (!$agency) {
            return redirect()->route('dashboard')->withErrors([
                'message' => 'آژانس یافت نشد.'
            ]);
        }

        // Check if role is agency-specific
        if (!in_array($role->name, ['agency_manager', 'agency_agent', 'agency_counter'])) {
            return redirect()->route('agency.staff.permissions')
                ->withErrors(['message' => 'دسترسی غیرمجاز']);
        }

        $role->load(['permissions', 'users']);

        $roleData = [
            'id' => $role->id,
            'name' => $role->name,
            'display_name' => $role->display_name,
            'description' => $role->description,
            'permissions' => $role->permissions->map(function ($permission) {
                return [
                    'id' => $permission->id,
                    'name' => $permission->name,
                    'display_name' => $permission->display_name,
                    'group' => $permission->group,
                ];
            }),
            'users' => $role->users->where('agency_id', $agency->id)->map(function ($user) {
                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'fullname' => $user->fullname,
                    'email' => $user->email,
                    'status' => $user->status,
                ];
            }),
            'stats' => [
                'users_count' => $role->users->where('agency_id', $agency->id)->count(),
                'permissions_count' => $role->permissions->count(),
            ],
        ];

        return Inertia::render('Agency/Permissions/Show', [
            'role' => $roleData,
            'agency' => $agency,
        ]);
    }

    public function edit(Role $role)
    {
        $user = Auth::user();
        $agency = $user->agency;

        if (!$agency) {
            return redirect()->route('dashboard')->withErrors([
                'message' => 'آژانس یافت نشد.'
            ]);
        }

        // Check if role is agency-specific
        if (!in_array($role->name, ['agency_manager', 'agency_agent', 'agency_counter'])) {
            return redirect()->route('agency.staff.permissions')
                ->withErrors(['message' => 'دسترسی غیرمجاز']);
        }

        $role->load('permissions');

        // Get all permissions that agency can manage
        $permissions = Permission::active()
            ->whereIn('group', ['agency', 'users', 'staff', 'bookings', 'wallet', 'reports'])
            ->ordered()
            ->get()
            ->groupBy('group')
            ->map(function ($groupPermissions) {
                return $groupPermissions->map(function ($permission) {
                    return [
                        'id' => $permission->id,
                        'name' => $permission->name,
                        'display_name' => $permission->display_name,
                        'description' => $permission->description,
                        'group' => $permission->group,
                    ];
                });
            });

        $roleData = [
            'id' => $role->id,
            'name' => $role->name,
            'display_name' => $role->display_name,
            'description' => $role->description,
            'permissions' => $role->permissions->pluck('id')->toArray(),
        ];

        return Inertia::render('Agency/Permissions/Edit', [
            'role' => $roleData,
            'permissions' => $permissions,
            'agency' => $agency,
        ]);
    }

    public function update(Request $request, Role $role)
    {
        $user = Auth::user();
        $agency = $user->agency;

        if (!$agency) {
            return redirect()->back()->withErrors([
                'message' => 'آژانس یافت نشد.'
            ]);
        }

        // Check if role is agency-specific
        if (!in_array($role->name, ['agency_manager', 'agency_agent', 'agency_counter'])) {
            return redirect()->route('agency.staff.permissions')
                ->withErrors(['message' => 'دسترسی غیرمجاز']);
        }

        $request->validate([
            'permissions' => 'array',
            'permissions.*' => 'exists:permissions,id',
        ], [
            'permissions.array' => 'مجوزها باید به صورت آرایه ارسال شوند',
            'permissions.*.exists' => 'یکی از مجوزهای انتخاب شده معتبر نیست',
        ]);

        // Filter permissions to only allow agency-specific ones
        $allowedPermissionIds = Permission::whereIn('group', ['agency', 'users', 'staff', 'bookings', 'wallet', 'reports'])
            ->pluck('id')
            ->toArray();

        $filteredPermissions = array_intersect($request->permissions ?? [], $allowedPermissionIds);

        $role->syncPermissions($filteredPermissions);

        return redirect()->route('agency.staff.permissions')
            ->with('success', 'مجوزهای نقش با موفقیت به‌روزرسانی شد.');
    }

    public function assignToUser(Request $request, User $user)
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
            return redirect()->route('agency.permissions.index')
                ->withErrors(['message' => 'دسترسی غیرمجاز']);
        }

        $request->validate([
            'role_id' => 'required|exists:roles,id',
        ], [
            'role_id.required' => 'نقش الزامی است',
            'role_id.exists' => 'نقش انتخاب شده معتبر نیست',
        ]);

        $role = Role::find($request->role_id);

        // Check if role is agency-specific
        if (!in_array($role->name, ['agency_manager', 'agency_agent', 'agency_counter'])) {
            return redirect()->back()
                ->withErrors(['message' => 'نقش انتخاب شده مجاز نیست']);
        }

        $user->syncRoles([$role->id]);

        return redirect()->back()
            ->with('success', 'نقش با موفقیت به کاربر تخصیص داده شد.');
    }
}

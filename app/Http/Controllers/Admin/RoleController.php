<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Permission;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class RoleController extends Controller
{
    public function index(Request $request)
    {
        $query = Role::with(['permissions', 'users']);

        // Search filter
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('display_name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        // Status filter
        if ($request->filled('status') && $request->status !== 'all') {
            if ($request->status === 'active') {
                $query->where('is_active', true);
            } elseif ($request->status === 'inactive') {
                $query->where('is_active', false);
            }
        }

        // Scope filter
        if ($request->filled('scope') && $request->scope !== 'all') {
            $query->where('scope', $request->scope);
        }

        // System role filter
        if ($request->filled('system_role') && $request->system_role !== 'all') {
            if ($request->system_role === 'system') {
                $query->whereIn('display_name', ['مدیر کل سیستم', 'مدیر سیستم', 'مدیر آژانس', 'کارمند آژانس', 'صندوق‌دار', 'مدیر شرکت ترانسپورتی', 'مدیر عملیات حمل‌ونقل']);
            } elseif ($request->system_role === 'custom') {
                $query->whereNotIn('display_name', ['مدیر کل سیستم', 'مدیر سیستم', 'مدیر آژانس', 'کارمند آژانس', 'صندوق‌دار', 'مدیر شرکت ترانسپورتی', 'مدیر عملیات حمل‌ونقل']);
            }
        }

        // Sorting
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');

        if (in_array($sortBy, ['display_name', 'is_active', 'created_at', 'permissions_count', 'users_count'])) {
            if ($sortBy === 'permissions_count') {
                $query->withCount('permissions')->orderBy('permissions_count', $sortOrder);
            } elseif ($sortBy === 'users_count') {
                $query->withCount('users')->orderBy('users_count', $sortOrder);
            } else {
                $query->orderBy($sortBy, $sortOrder);
            }
        } else {
            $query->ordered();
        }

        // Pagination
        $roles = $query->paginate(15)->through(function ($role) {
            return [
                'id' => $role->id,
                'display_name' => $role->display_name,
                'description' => $role->description,
                'is_active' => $role->is_active,
                'scope' => $role->scope,
                'permissions_count' => $role->permissions->count(),
                'users_count' => $role->users->count(),
                'is_system_role' => $role->isSystemRole(),
                'created_at' => $role->created_at,
                'updated_at' => $role->updated_at,
            ];
        });

        // Get statistics
        $stats = [
            'total' => Role::count(),
            'active' => Role::where('is_active', true)->count(),
            'inactive' => Role::where('is_active', false)->count(),
            'system' => Role::whereIn('display_name', ['مدیر کل سیستم', 'مدیر سیستم', 'مدیر آژانس', 'کارمند آژانس', 'صندوق‌دار', 'مدیر شرکت ترانسپورتی', 'مدیر عملیات حمل‌ونقل'])->count(),
        ];

        return Inertia::render('Admin/Roles/Index', [
            'roles' => $roles,
            'stats' => $stats,
        ]);
    }

    public function create()
    {
        $permissions = Permission::active()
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

        return Inertia::render('Admin/Roles/Create', [
            'permissions' => $permissions,
            'permissionGroups' => Permission::getGroups(),
            'isSuperAdmin' => auth()->user()->hasRole('مدیر کل سیستم'),
        ]);
    }

    public function store(Request $request)
    {
        $scopeOptions = ['admin', 'agency', 'transport'];
        if (auth()->user()->hasRole('مدیر کل سیستم')) {
            $scopeOptions[] = 'system';
        }

        $request->validate([
            'display_name' => 'required|string|max:255|unique:roles,display_name',
            'description' => 'nullable|string',
            'scope' => 'required|in:' . implode(',', $scopeOptions),
            'is_active' => 'boolean',
            'permissions' => 'array',
            'permissions.*' => 'exists:permissions,id',
        ], [
            'display_name.required' => 'نام نقش الزامی است',
            'display_name.unique' => 'این نام نقش قبلاً استفاده شده است',
            'scope.required' => 'بخش نقش الزامی است',
            'scope.in' => 'نقش برای باید یکی از موارد معتبر باشد',
            'permissions.array' => 'مجوزها باید به صورت آرایه ارسال شوند',
            'permissions.*.exists' => 'یکی از مجوزهای انتخاب شده معتبر نیست',
        ]);

        DB::transaction(function () use ($request) {
            $role = Role::create([
                'display_name' => $request->display_name,
                'description' => $request->description,
                'scope' => $request->scope,
                'is_active' => $request->boolean('is_active', true),
            ]);

            if ($request->has('permissions')) {
                $role->syncPermissions($request->permissions);
            }
        });

        return redirect()->route('admin.roles.index')
            ->with('success', 'نقش با موفقیت ایجاد شد.');
    }

    public function edit(Role $role)
    {
        $permissions = Permission::active()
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
            'display_name' => $role->display_name,
            'description' => $role->description,
            'scope' => $role->scope,
            'is_active' => $role->is_active,
            'permissions' => $role->permissions->pluck('id')->toArray(),
        ];

        return Inertia::render('Admin/Roles/Edit', [
            'role' => $roleData,
            'permissions' => $permissions,
            'permissionGroups' => Permission::getGroups(),
            'isSuperAdmin' => auth()->user()->hasRole('مدیر کل سیستم'),
        ]);
    }

    public function show(Role $role)
    {
        $role->load(['permissions', 'users']);

        $roleData = [
            'id' => $role->id,
            'display_name' => $role->display_name,
            'description' => $role->description,
            'is_active' => $role->is_active,
            'is_system_role' => $role->isSystemRole(),
            'permissions' => $role->permissions->map(function ($permission) {
                return [
                    'id' => $permission->id,
                    'name' => $permission->name,
                    'display_name' => $permission->display_name,
                    'group' => $permission->group,
                ];
            }),
            'users' => $role->users->map(function ($user) {
                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'fullname' => $user->fullname,
                    'email' => $user->email,
                    'status' => $user->status,
                ];
            }),
            'stats' => $role->getStats(),
            'created_at' => $role->created_at,
            'updated_at' => $role->updated_at,
        ];

        return Inertia::render('Admin/Roles/Show', [
            'role' => $roleData,
        ]);
    }


    public function update(Request $request, Role $role)
    {
        $scopeOptions = ['admin', 'agency', 'transport'];
        if (auth()->user()->hasRole('مدیر کل سیستم')) {
            $scopeOptions[] = 'system';
        }

        $request->validate([
            'display_name' => 'required|string|max:255|unique:roles,display_name,' . $role->id,
            'description' => 'nullable|string',
            'scope' => 'required|in:' . implode(',', $scopeOptions),
            'is_active' => 'boolean',
            'permissions' => 'array',
            'permissions.*' => 'exists:permissions,id',
        ], [
            'display_name.required' => 'نام نقش الزامی است',
            'display_name.unique' => 'این نام نقش قبلاً استفاده شده است',
            'scope.required' => 'بخش نقش الزامی است',
            'scope.in' => 'نقش برای باید یکی از موارد معتبر باشد',
            'permissions.array' => 'مجوزها باید به صورت آرایه ارسال شوند',
            'permissions.*.exists' => 'یکی از مجوزهای انتخاب شده معتبر نیست',
        ]);

        // Prevent editing system roles
        if ($role->isSystemRole()) {
            return redirect()->back()
                ->withErrors(['message' => 'نمی‌توانید نقش‌های سیستم را ویرایش کنید.']);
        }

        DB::transaction(function () use ($request, $role) {
            $role->update([
                'display_name' => $request->display_name,
                'description' => $request->description,
                'scope' => $request->scope,
                'is_active' => $request->boolean('is_active', true),
            ]);

            if ($request->has('permissions')) {
                $role->syncPermissions($request->permissions);
            }
        });

        return redirect()->route('admin.roles.index')
            ->with('success', 'نقش با موفقیت به‌روزرسانی شد.');
    }

    public function destroy(Role $role)
    {
        // Prevent deleting system roles
        if ($role->isSystemRole()) {
            return redirect()->back()
                ->withErrors(['message' => 'نمی‌توانید نقش‌های سیستم را حذف کنید.']);
        }

        // Check if role has users
        if ($role->users()->count() > 0) {
            return redirect()->back()
                ->withErrors(['message' => 'نمی‌توانید نقشی که کاربر دارد را حذف کنید.']);
        }

        $role->delete();

        return redirect()->route('admin.roles.index')
            ->with('success', 'نقش با موفقیت حذف شد.');
    }

    public function toggleStatus(Role $role)
    {
        // Prevent toggling system roles
        if ($role->isSystemRole()) {
            return redirect()->back()
                ->withErrors(['message' => 'نمی‌توانید وضعیت نقش‌های سیستم را تغییر دهید.']);
        }

        $role->update(['is_active' => !$role->is_active]);

        $status = $role->is_active ? 'فعال' : 'غیرفعال';
        return redirect()->back()
            ->with('success', "نقش {$role->display_name} {$status} شد.");
    }

    public function duplicate(Role $role)
    {
        $newRole = $role->replicate();
        $newRole->display_name = $role->display_name . ' (کپی)';
        $newRole->save();

        // Copy permissions
        $newRole->syncPermissions($role->permissions->pluck('id')->toArray());

        return redirect()->route('admin.roles.edit', $newRole)
            ->with('success', 'نقش با موفقیت کپی شد.');
    }
}

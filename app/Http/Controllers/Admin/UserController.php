<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Role;
use App\Models\Agency;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $request->get('per_page', 10);
        $search = $request->get('search');
        $status = $request->get('status');
        $agency = $request->get('agency');
        $role = $request->get('role');
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');

        $query = User::with(['agency', 'company', 'roles']);

        // Search filter
        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('fullname', 'like', "%{$search}%");
            });
        }

        // Status filter
        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        // Agency filter
        if ($agency && $agency !== 'all') {
            $query->where('agency_id', $agency);
        }

        // Role filter
        if ($role && $role !== 'all') {
            $query->whereHas('roles', function ($q) use ($role) {
                $q->where('roles.id', $role);
            });
        }

        // Sort
        $allowedSortFields = ['name', 'email', 'fullname', 'status', 'created_at'];
        if (in_array($sortBy, $allowedSortFields)) {
            $query->orderBy($sortBy, $sortOrder);
        } else {
            $query->orderBy('created_at', 'desc');
        }

        $users = $query->paginate($perPage)
            ->through(function ($user) {
                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'fullname' => $user->fullname,
                    'email' => $user->email,
                    'username' => $user->username,
                    'status' => $user->status,
                    'role' => $user->role, // Backward compatibility
                    'agency' => $user->agency ? [
                        'id' => $user->agency->id,
                        'name' => $user->agency->name,
                        'city' => $user->agency->city,
                    ] : null,
                    'company' => $user->company ? [
                        'id' => $user->company->id,
                        'name' => $user->company->name,
                        'city' => $user->city ?? null,
                    ] : null,
                    'roles' => $user->roles->map(function ($role) {
                        return [
                            'id' => $role->id,
                            'name' => $role->name,
                            'display_name' => $role->display_name,
                            'scope' => $role->scope,
                        ];
                    }),
                    'created_at' => $user->created_at,
                    'updated_at' => $user->updated_at,
                ];
            });

        $agencies = Agency::select('id', 'name', 'city')
            ->orderBy('name')
            ->get();

        $roles = Role::active()
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'display_name' => $role->display_name,
                    'scope' => $role->scope,
                ];
            });


        // Get overall stats (not just current page)
        $stats = [
            'total' => User::count(),
            'active' => User::where('status', 'active')->count(),
            'inactive' => User::where('status', 'inactive')->count(),
            'suspended' => User::where('status', 'suspended')->count(),
        ];

        return Inertia::render('Admin/Users/Index', [
            'users' => $users,
            'stats' => $stats,
            'agencies' => $agencies,
            'roles' => $roles,
        ]);
    }

    public function create()
    {
        $agencies = Agency::select('id', 'name', 'city')
            ->orderBy('name')
            ->get();

        $companies = \App\Models\Company::select('id', 'name', 'city')
            ->orderBy('name')
            ->get();

        $roles = Role::active()
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'display_name' => $role->display_name,
                    'scope' => $role->scope,
                ];
            });

        return Inertia::render('Admin/Users/Create', [
            'agencies' => $agencies,
            'companies' => $companies,
            'roles' => $roles,
        ]);
    }

    public function store(Request $request)
    {
        // Get role to check if agency/company is required
        $role = Role::find($request->role_id);
        $isAgencyRole = $role && $role->scope === 'agency';
        $isTransportRole = $role && $role->scope === 'transport';

        $request->validate([
            'name' => 'required|string|max:255',
            'fullname' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'phone_number' => 'nullable|string|max:20',
            'password' => 'required|string|min:8|confirmed',
            'agency_id' => $isAgencyRole ? 'required|exists:agencies,id' : 'nullable|exists:agencies,id',
            'company_id' => $isTransportRole ? 'required|exists:companies,id' : 'nullable|exists:companies,id',
            'role_id' => 'required|exists:roles,id',
            'status' => 'required|in:active,inactive,suspended',
        ], [
            'name.required' => 'نام کاربری الزامی است',
            'fullname.required' => 'نام کامل الزامی است',
            'email.required' => 'ایمیل الزامی است',
            'email.unique' => 'این ایمیل قبلاً استفاده شده است',
            'password.required' => 'رمز عبور الزامی است',
            'password.min' => 'رمز عبور باید حداقل 8 کاراکتر باشد',
            'password.confirmed' => 'تکرار رمز عبور مطابقت ندارد',
            'agency_id.required' => 'برای نقش‌های آژانس، انتخاب آژانس الزامی است',
            'agency_id.exists' => 'آژانس انتخاب شده معتبر نیست',
            'company_id.required' => 'برای نقش‌های شرکت ترانسپورتی، انتخاب شرکت الزامی است',
            'company_id.exists' => 'شرکت انتخاب شده معتبر نیست',
            'role_id.required' => 'نقش الزامی است',
            'role_id.exists' => 'نقش انتخاب شده معتبر نیست',
            'status.required' => 'وضعیت الزامی است',
        ]);

        DB::transaction(function () use ($request) {
            $user = User::create([
                'name' => $request->name,
                'fullname' => $request->fullname,
                'email' => $request->email,
                'phone_number' => $request->phone_number,
                'password' => Hash::make($request->password),
                'agency_id' => $request->agency_id,
                'company_id' => $request->company_id,
                'role' => $request->role, // Backward compatibility
                'primary_role_id' => $request->role_id,
                'status' => $request->status,
            ]);

            // Assign role
            if ($request->role_id) {
                $role = Role::find($request->role_id);
                if ($role) {
                    $user->roles()->attach($role->id);
                }
            }
        });

        return redirect()->route('admin.users.index')
            ->with('success', 'کاربر با موفقیت ایجاد شد.');
    }

    public function show(User $user)
    {
        $user->load(['agency', 'company', 'roles']);

        $userData = [
            'id' => $user->id,
            'name' => $user->name,
            'fullname' => $user->fullname,
            'username' => $user->username,
            'email' => $user->email,
            'phone_number' => $user->phone_number,
            'status' => $user->status,
            'role' => $user->role,
            'primary_role_id' => $user->primary_role_id,
            'last_login_at' => $user->last_login_at,
            'agency' => $user->agency ? [
                'id' => $user->agency->id,
                'name' => $user->agency->name,
                'city' => $user->agency->city,
            ] : null,
            'company' => $user->company ? [
                'id' => $user->company->id,
                'name' => $user->company->name,
                'city' => $user->company->city ?? null,
            ] : null,
            'roles' => $user->roles->map(function ($role) {
                return [
                    'id' => $role->id,
                    'display_name' => $role->display_name,
                    'scope' => $role->scope,
                ];
            }),
            'created_at' => $user->created_at,
            'updated_at' => $user->updated_at,
        ];

        return Inertia::render('Admin/Users/Show', [
            'user' => $userData,
        ]);
    }

    public function edit(User $user)
    {
        $agencies = Agency::select('id', 'name', 'city')
            ->orderBy('name')
            ->get();

        $companies = \App\Models\Company::select('id', 'name', 'city')
            ->orderBy('name')
            ->get();

        $roles = Role::active()
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'display_name' => $role->display_name,
                    'scope' => $role->scope,
                ];
            });

        // Get user's primary role
        $primaryRole = $user->roles()->first();

        $userData = [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'fullname' => $user->fullname,
            'email' => $user->email,
            'phone_number' => $user->phone_number,
            'status' => $user->status,
            'role' => $user->role, // Backward compatibility
            'role_id' => $primaryRole ? $primaryRole->id : null,
            'primary_role_id' => $user->primary_role_id,
            'agency_id' => $user->agency_id,
            'company_id' => $user->company_id,
        ];

        return Inertia::render('Admin/Users/Edit', [
            'user' => $userData,
            'agencies' => $agencies,
            'companies' => $companies,
            'roles' => $roles,
        ]);
    }

    public function update(Request $request, User $user)
    {
        // Get role to check if agency/company is required
        $role = Role::find($request->role_id);
        $isAgencyRole = $role && $role->scope === 'agency';
        $isTransportRole = $role && $role->scope === 'transport';

        $request->validate([
            'name' => 'required|string|max:255',
            'username' => 'required|string|max:255|unique:users,username,' . $user->id,
            'fullname' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email,' . $user->id,
            'phone_number' => 'nullable|string|max:20',
            'password' => 'nullable|string|min:8|confirmed',
            'agency_id' => $isAgencyRole ? 'required|exists:agencies,id' : 'nullable|exists:agencies,id',
            'company_id' => $isTransportRole ? 'required|exists:companies,id' : 'nullable|exists:companies,id',
            'role_id' => 'required|exists:roles,id',
            'status' => 'required|in:active,inactive,suspended',
        ], [
            'name.required' => 'نام نمایشی الزامی است',
            'username.required' => 'نام کاربری الزامی است',
            'username.unique' => 'این نام کاربری قبلاً استفاده شده است',
            'fullname.required' => 'نام کامل الزامی است',
            'email.required' => 'ایمیل الزامی است',
            'email.unique' => 'این ایمیل قبلاً استفاده شده است',
            'password.min' => 'رمز عبور باید حداقل 8 کاراکتر باشد',
            'password.confirmed' => 'تکرار رمز عبور مطابقت ندارد',
            'agency_id.required' => 'برای نقش‌های آژانس، انتخاب آژانس الزامی است',
            'agency_id.exists' => 'آژانس انتخاب شده معتبر نیست',
            'company_id.required' => 'برای نقش‌های شرکت ترانسپورتی، انتخاب شرکت الزامی است',
            'company_id.exists' => 'شرکت انتخاب شده معتبر نیست',
            'role_id.required' => 'نقش الزامی است',
            'role_id.exists' => 'نقش انتخاب شده معتبر نیست',
            'status.required' => 'وضعیت الزامی است',
        ]);

        DB::transaction(function () use ($request, $user) {
            $updateData = [
                'name' => $request->name,
                'username' => $request->username,
                'fullname' => $request->fullname,
                'email' => $request->email,
                'phone_number' => $request->phone_number,
                'agency_id' => $request->agency_id,
                'company_id' => $request->company_id,
                'role' => $request->role, // Backward compatibility
                'primary_role_id' => $request->role_id,
                'status' => $request->status,
            ];

            if ($request->filled('password')) {
                $updateData['password'] = Hash::make($request->password);
            }

            $user->update($updateData);

            // Update roles
            if ($request->role_id) {
                $role = Role::find($request->role_id);
                if ($role) {
                    $user->roles()->sync([$role->id]);
                }
            }
        });

        return redirect()->route('admin.users.index')
            ->with('success', 'کاربر با موفقیت به‌روزرسانی شد.');
    }

    public function destroy(User $user)
    {
        // Prevent deleting system users
        if ($user->isAdmin() || $user->email === 'admin@example.com') {
            return redirect()->back()
                ->withErrors(['message' => 'نمی‌توانید کاربران سیستم را حذف کنید.']);
        }

        // FK: support_tickets.user_id / support_ticket_messages.user_id are RESTRICT
        if (\Illuminate\Support\Facades\Schema::hasTable('support_tickets')
            && \Illuminate\Support\Facades\DB::table('support_tickets')->where('user_id', $user->id)->exists()) {
            return redirect()->back()
                ->withErrors(['message' => 'این کاربر تیکت پشتیبانی دارد و قابل حذف نیست.']);
        }

        if (\Illuminate\Support\Facades\Schema::hasTable('support_ticket_messages')
            && \Illuminate\Support\Facades\DB::table('support_ticket_messages')->where('user_id', $user->id)->exists()) {
            return redirect()->back()
                ->withErrors(['message' => 'این کاربر پیام تیکت پشتیبانی دارد و قابل حذف نیست.']);
        }

        try {
            $user->delete();
        } catch (\Throwable $e) {
            return redirect()->back()
                ->withErrors(['message' => 'حذف کاربر به دلیل وابستگی‌های دیتابیس امکان‌پذیر نیست.']);
        }

        return redirect()->route('admin.users.index')
            ->with('success', 'کاربر با موفقیت حذف شد.');
    }

    public function toggleStatus(User $user)
    {
        $user->update([
            'status' => $user->status === 'active' ? 'inactive' : 'active'
        ]);

        return redirect()->back()
            ->with('success', 'وضعیت کاربر با موفقیت تغییر کرد.');
    }
}

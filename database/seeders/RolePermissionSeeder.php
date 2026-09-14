<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Role;
use App\Models\Permission;

class RolePermissionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Create permissions
        $permissions = [
            // Admin permissions
            [
                'name' => 'admin.access',
                'display_name' => 'دسترسی به پنل مدیریت',
                'description' => 'دسترسی کامل به پنل مدیریت سیستم',
                'group' => 'admin',
                'scope' => 'admin',
                'is_system_permission' => true,
            ],
            [
                'name' => 'admin.roles.manage',
                'display_name' => 'مدیریت نقش‌ها',
                'description' => 'ایجاد، ویرایش و حذف نقش‌ها',
                'group' => 'admin',
            ],
            [
                'name' => 'admin.permissions.manage',
                'display_name' => 'مدیریت مجوزها',
                'description' => 'ایجاد، ویرایش و حذف مجوزها',
                'group' => 'admin',
            ],
            [
                'name' => 'admin.users.manage',
                'display_name' => 'مدیریت کاربران',
                'description' => 'ایجاد، ویرایش و حذف کاربران',
                'group' => 'admin',
            ],
            [
                'name' => 'admin.agencies.manage',
                'display_name' => 'مدیریت آژانس‌ها',
                'description' => 'تایید، رد و مدیریت آژانس‌ها',
                'group' => 'admin',
            ],
            [
                'name' => 'admin.reports.view',
                'display_name' => 'مشاهده گزارش‌ها',
                'description' => 'دسترسی به گزارش‌های سیستم',
                'group' => 'admin',
            ],

            // Agency permissions
            [
                'name' => 'agency.dashboard.view',
                'display_name' => 'مشاهده داشبورد آژانس',
                'description' => 'دسترسی به داشبورد آژانس',
                'group' => 'agency',
                'sort_order' => 10,
            ],
            [
                'name' => 'agency.profile.manage',
                'display_name' => 'مدیریت پروفایل آژانس',
                'description' => 'ویرایش اطلاعات آژانس',
                'group' => 'agency',
                'sort_order' => 11,
            ],
            [
                'name' => 'agency.kyc.manage',
                'display_name' => 'مدیریت احراز هویت',
                'description' => 'ارسال و مدیریت مدارک احراز هویت',
                'group' => 'agency',
                'sort_order' => 12,
            ],

            // User management permissions
            [
                'name' => 'users.view',
                'display_name' => 'مشاهده کاربران',
                'description' => 'مشاهده لیست کاربران',
                'group' => 'users',
                'sort_order' => 20,
            ],
            [
                'name' => 'users.create',
                'display_name' => 'ایجاد کاربر',
                'description' => 'ایجاد کاربر جدید',
                'group' => 'users',
                'sort_order' => 21,
            ],
            [
                'name' => 'users.edit',
                'display_name' => 'ویرایش کاربر',
                'description' => 'ویرایش اطلاعات کاربر',
                'group' => 'users',
                'sort_order' => 22,
            ],
            [
                'name' => 'users.delete',
                'display_name' => 'حذف کاربر',
                'description' => 'حذف کاربر',
                'group' => 'users',
                'sort_order' => 23,
            ],
            [
                'name' => 'users.roles.assign',
                'display_name' => 'تخصیص نقش',
                'description' => 'تخصیص نقش به کاربر',
                'group' => 'users',
                'sort_order' => 24,
            ],

            // Staff management permissions
            [
                'name' => 'staff.view',
                'display_name' => 'مشاهده کارکنان',
                'description' => 'مشاهده لیست کارکنان',
                'group' => 'staff',
                'sort_order' => 30,
            ],
            [
                'name' => 'staff.create',
                'display_name' => 'ایجاد کارمند',
                'description' => 'ایجاد کارمند جدید',
                'group' => 'staff',
                'sort_order' => 31,
            ],
            [
                'name' => 'staff.edit',
                'display_name' => 'ویرایش کارمند',
                'description' => 'ویرایش اطلاعات کارمند',
                'group' => 'staff',
                'sort_order' => 32,
            ],
            [
                'name' => 'staff.delete',
                'display_name' => 'حذف کارمند',
                'description' => 'حذف کارمند',
                'group' => 'staff',
                'sort_order' => 33,
            ],
            [
                'name' => 'staff.status.manage',
                'display_name' => 'مدیریت وضعیت کارمند',
                'description' => 'تغییر وضعیت کارمند',
                'group' => 'staff',
                'sort_order' => 34,
            ],

            // Booking permissions
            [
                'name' => 'bookings.view',
                'display_name' => 'مشاهده بلیت‌ها',
                'description' => 'مشاهده لیست بلیت‌ها',
                'group' => 'bookings',
                'sort_order' => 40,
            ],
            [
                'name' => 'bookings.create',
                'display_name' => 'صدور بلیت',
                'description' => 'صدور بلیت جدید',
                'group' => 'bookings',
                'sort_order' => 41,
            ],
            [
                'name' => 'bookings.edit',
                'display_name' => 'ویرایش بلیت',
                'description' => 'ویرایش بلیت',
                'group' => 'bookings',
                'sort_order' => 42,
            ],
            [
                'name' => 'bookings.cancel',
                'display_name' => 'لغو بلیت',
                'description' => 'لغو بلیت',
                'group' => 'bookings',
                'sort_order' => 43,
            ],

            // Transport permissions
            [
                'name' => 'transport.dashboard.view',
                'display_name' => 'مشاهده داشبورد ترانسپورت',
                'description' => 'دسترسی به داشبورد شرکت حمل‌ونقل',
                'group' => 'transport',
                'sort_order' => 45,
            ],
            [
                'name' => 'transport.fleet.manage',
                'display_name' => 'مدیریت وسایط',
                'description' => 'مدیریت کامل وسایط',
                'group' => 'transport',
                'sort_order' => 46,
            ],
            [
                'name' => 'transport.routes.manage',
                'display_name' => 'مدیریت مسیرها',
                'description' => 'مدیریت مسیرهای حمل‌ونقل',
                'group' => 'transport',
                'sort_order' => 47,
            ],
            [
                'name' => 'transport.trips.manage',
                'display_name' => 'مدیریت سفرها',
                'description' => 'مدیریت سفرها و برنامه‌ریزی',
                'group' => 'transport',
                'sort_order' => 48,
            ],
            [
                'name' => 'transport.drivers.manage',
                'display_name' => 'مدیریت رانندگان',
                'description' => 'مدیریت رانندگان و پرسنل',
                'group' => 'transport',
                'sort_order' => 49,
            ],

            // Wallet permissions
            [
                'name' => 'wallet.view',
                'display_name' => 'مشاهده کیف پول',
                'description' => 'مشاهده موجودی کیف پول',
                'group' => 'wallet',
                'sort_order' => 50,
            ],
            [
                'name' => 'wallet.topup',
                'display_name' => 'درخواست کریدیت',
                'description' => 'ارسال درخواست کریدیت کیف پول',
                'group' => 'wallet',
                'sort_order' => 51,
            ],
            [
                'name' => 'wallet.transactions.view',
                'display_name' => 'مشاهده تراکنش‌ها',
                'description' => 'مشاهده تاریخچه تراکنش‌ها',
                'group' => 'wallet',
                'sort_order' => 52,
            ],

            // Reports permissions
            [
                'name' => 'reports.view',
                'display_name' => 'مشاهده گزارش‌ها',
                'description' => 'مشاهده گزارش‌های آژانس',
                'group' => 'reports',
                'sort_order' => 60,
            ],
            [
                'name' => 'reports.export',
                'display_name' => 'خروجی گزارش',
                'description' => 'خروجی گرفتن از گزارش‌ها',
                'group' => 'reports',
                'sort_order' => 61,
            ],

            // Admin extended permissions
            [
                'name' => 'admin.trips.manage',
                'display_name' => 'مدیریت سفرها (ادمین)',
                'description' => 'مشاهده و مدیریت سفرها در پنل ادمین',
                'group' => 'admin',
                'scope' => 'admin',
            ],
            [
                'name' => 'admin.bookings.manage',
                'display_name' => 'مدیریت بلیت‌ها (ادمین)',
                'description' => 'مشاهده و مدیریت همه بلیت‌ها',
                'group' => 'admin',
                'scope' => 'admin',
            ],
            [
                'name' => 'admin.wallet.manage',
                'display_name' => 'مدیریت کیف پول (ادمین)',
                'description' => 'مدیریت درخواست‌های کریدیت و تراکنش‌ها',
                'group' => 'admin',
                'scope' => 'admin',
            ],
            [
                'name' => 'admin.cities.manage',
                'display_name' => 'مدیریت شهرها',
                'description' => 'ایجاد و ویرایش شهرها',
                'group' => 'admin',
                'scope' => 'admin',
            ],
            [
                'name' => 'admin.manifests.view',
                'display_name' => 'مشاهده مانیفست‌ها',
                'description' => 'دسترسی به مانیفست سفرها',
                'group' => 'admin',
                'scope' => 'admin',
            ],
            [
                'name' => 'admin.transport-companies.manage',
                'display_name' => 'مدیریت شرکت‌های حمل‌ونقل',
                'description' => 'تایید و مدیریت شرکت‌های ترانسپورت',
                'group' => 'admin',
                'scope' => 'admin',
            ],
            [
                'name' => 'admin.kyc.review',
                'display_name' => 'بررسی احراز هویت آژانس',
                'description' => 'بررسی و تایید مدارک آژانس‌ها',
                'group' => 'admin',
                'scope' => 'admin',
            ],
            [
                'name' => 'admin.impersonation.use',
                'display_name' => 'ورود به عنوان کاربر',
                'description' => 'Impersonation آژانس‌ها',
                'group' => 'admin',
                'scope' => 'admin',
            ],
            [
                'name' => 'admin.audit-logs.view',
                'display_name' => 'مشاهده لاگ فعالیت‌ها',
                'description' => 'دسترسی به گزارش فعالیت‌های سیستم',
                'group' => 'admin',
                'scope' => 'admin',
            ],
            [
                'name' => 'admin.approval-workflows.manage',
                'display_name' => 'مدیریت گردش کار تایید',
                'description' => 'مدیریت approval workflows',
                'group' => 'admin',
                'scope' => 'admin',
            ],

            // Transport extended permissions
            [
                'name' => 'transport.inventory.manage',
                'display_name' => 'مدیریت موجودی صندلی',
                'description' => 'موجودی، hold و صندلی‌های مسدود',
                'group' => 'transport',
                'sort_order' => 50,
            ],
            [
                'name' => 'transport.pricing.manage',
                'display_name' => 'مدیریت قیمت‌گذاری',
                'description' => 'تعرفه، تخفیف و کمیسیون',
                'group' => 'transport',
                'sort_order' => 51,
            ],
            [
                'name' => 'transport.integration.manage',
                'display_name' => 'مدیریت ادغام و API',
                'description' => 'کلید API و کانال‌های فروش',
                'group' => 'transport',
                'sort_order' => 52,
            ],
            [
                'name' => 'transport.operations.manage',
                'display_name' => 'مدیریت عملیات',
                'description' => 'چک‌این، تاخیر و حوادث',
                'group' => 'transport',
                'sort_order' => 53,
            ],
            [
                'name' => 'transport.finance.manage',
                'display_name' => 'مدیریت مالی',
                'description' => 'فروش، پرداخت و فاکتور',
                'group' => 'transport',
                'sort_order' => 54,
            ],
            [
                'name' => 'transport.compliance.manage',
                'display_name' => 'مدیریت انطباق',
                'description' => 'گواهینامه‌ها و audit trail',
                'group' => 'transport',
                'sort_order' => 55,
            ],
            [
                'name' => 'transport.settings.manage',
                'display_name' => 'تنظیمات ترانسپورت',
                'description' => 'اعلان‌ها و لاگ‌های شرکت',
                'group' => 'transport',
                'sort_order' => 56,
            ],
            [
                'name' => 'transport.planning.manage',
                'display_name' => 'برنامه‌ریزی و تحلیل',
                'description' => 'planning و capacity',
                'group' => 'transport',
                'sort_order' => 57,
            ],
            [
                'name' => 'transport.schedules.manage',
                'display_name' => 'مدیریت برنامه‌های تکراری',
                'description' => 'schedules و generate trip',
                'group' => 'transport',
                'sort_order' => 58,
            ],
            [
                'name' => 'transport.verification.manage',
                'display_name' => 'مدیریت احراز هویت شرکت',
                'description' => 'ارسال مدارک verification',
                'group' => 'transport',
                'sort_order' => 59,
            ],
            [
                'name' => 'transport.company-profile.manage',
                'display_name' => 'مدیریت پروفایل شرکت',
                'description' => 'ویرایش اطلاعات شرکت',
                'group' => 'transport',
                'sort_order' => 60,
            ],
        ];

        foreach ($permissions as $permission) {
            Permission::updateOrCreate(
                ['name' => $permission['name']],
                $permission
            );
        }

        // Create roles
        $roles = [
            [
                'display_name' => 'مدیر کل سیستم',
                'description' => 'دسترسی کامل به تمام بخش‌های سیستم',
                'scope' => 'system',
                'is_system_role' => true,
            ],
            [
                'display_name' => 'مدیر سیستم',
                'description' => 'مدیریت کلی سیستم',
                'scope' => 'admin',
                'is_system_role' => true,
            ],
            [
                'display_name' => 'مدیر آژانس',
                'description' => 'مدیریت کامل آژانس',
                'scope' => 'agency',
                'is_system_role' => true,
            ],
            [
                'display_name' => 'کارمند آژانس',
                'description' => 'دسترسی کامل به امکانات آژانس',
                'scope' => 'agency',
                'is_system_role' => true,
            ],
            [
                'display_name' => 'صندوق‌دار',
                'description' => 'دسترسی محدود به صدور بلیت و تراکنش‌ها',
                'scope' => 'agency',
                'is_system_role' => true,
            ],
            [
                'display_name' => 'مدیر شرکت حمل‌ونقل',
                'description' => 'مدیریت کامل شرکت حمل‌ونقل',
                'scope' => 'transport',
                'is_system_role' => true,
            ],
            [
                'display_name' => 'مدیر عملیات حمل‌ونقل',
                'description' => 'مدیریت عملیات و وسایط شرکت حمل‌ونقل',
                'scope' => 'transport',
                'is_system_role' => true,
            ],
        ];

        foreach ($roles as $role) {
            Role::updateOrCreate(
                ['display_name' => $role['display_name']],
                $role
            );
        }

        // Assign permissions to roles
        $this->assignPermissionsToRoles();
    }

    private function assignPermissionsToRoles(): void
    {
        // Super Admin - All permissions
        $superAdmin = Role::where('display_name', 'مدیر کل سیستم')->first();
        $allPermissions = Permission::all();
        $superAdmin->syncPermissions($allPermissions->pluck('id')->toArray());

        // Admin - All permissions except super-admin-only access flag (super admin gets all via separate role)
        $admin = Role::where('display_name', 'مدیر سیستم')->first();
        $adminPermissions = Permission::whereNotIn('name', [])->get();
        $admin->syncPermissions($adminPermissions->pluck('id')->toArray());

        // Agency Manager - Full agency permissions
        $agencyManager = Role::where('display_name', 'مدیر آژانس')->first();
        $agencyManagerPermissions = Permission::whereIn('name', [
            'agency.dashboard.view',
            'agency.profile.manage',
            'agency.kyc.manage',
            'users.view',
            'users.create',
            'users.edit',
            'users.delete',
            'users.roles.assign',
            'staff.view',
            'staff.create',
            'staff.edit',
            'staff.delete',
            'staff.status.manage',
            'bookings.view',
            'bookings.create',
            'bookings.edit',
            'bookings.cancel',
            'wallet.view',
            'wallet.topup',
            'wallet.transactions.view',
            'reports.view',
            'reports.export',
        ])->get();
        $agencyManager->syncPermissions($agencyManagerPermissions->pluck('id')->toArray());

        // Agency Agent - Most agency permissions
        $agencyAgent = Role::where('display_name', 'کارمند آژانس')->first();
        $agencyAgentPermissions = Permission::whereIn('name', [
            'agency.dashboard.view',
            'agency.profile.manage',
            'agency.kyc.manage',
            'users.view',
            'users.create',
            'users.edit',
            'staff.view',
            'staff.create',
            'staff.edit',
            'bookings.view',
            'bookings.create',
            'bookings.edit',
            'bookings.cancel',
            'wallet.view',
            'wallet.topup',
            'wallet.transactions.view',
            'reports.view',
            'reports.export',
        ])->get();
        $agencyAgent->syncPermissions($agencyAgentPermissions->pluck('id')->toArray());

        // Agency Counter - Limited permissions
        $agencyCounter = Role::where('display_name', 'صندوق‌دار')->first();
        $agencyCounterPermissions = Permission::whereIn('name', [
            'agency.dashboard.view',
            'bookings.view',
            'bookings.create',
            'bookings.edit',
            'wallet.view',
            'wallet.transactions.view',
        ])->get();
        $agencyCounter->syncPermissions($agencyCounterPermissions->pluck('id')->toArray());

        // Transport Admin - Full transport permissions
        $transportAdmin = Role::where('display_name', 'مدیر شرکت حمل‌ونقل')->first();
        if ($transportAdmin) {
            $transportAdminPermissions = Permission::whereIn('name', [
                'transport.dashboard.view',
                'transport.fleet.manage',
                'transport.routes.manage',
                'transport.trips.manage',
                'transport.drivers.manage',
                'transport.inventory.manage',
                'transport.pricing.manage',
                'transport.integration.manage',
                'transport.operations.manage',
                'transport.finance.manage',
                'transport.compliance.manage',
                'transport.settings.manage',
                'transport.planning.manage',
                'transport.schedules.manage',
                'transport.verification.manage',
                'transport.company-profile.manage',
                'users.view',
                'users.create',
                'users.edit',
                'users.delete',
                'users.roles.assign',
                'staff.view',
                'staff.create',
                'staff.edit',
                'staff.delete',
                'staff.status.manage',
                'reports.view',
                'reports.export',
            ])->get();
            $transportAdmin->syncPermissions($transportAdminPermissions->pluck('id')->toArray());
        }

        // Transport Manager - Most transport permissions
        $transportManager = Role::where('display_name', 'مدیر عملیات حمل‌ونقل')->first();
        if ($transportManager) {
            $transportManagerPermissions = Permission::whereIn('name', [
                'transport.dashboard.view',
                'transport.fleet.manage',
                'transport.routes.manage',
                'transport.trips.manage',
                'transport.drivers.manage',
                'transport.inventory.manage',
                'transport.pricing.manage',
                'transport.operations.manage',
                'transport.planning.manage',
                'transport.schedules.manage',
                'transport.verification.manage',
                'transport.company-profile.manage',
                'users.view',
                'users.create',
                'users.edit',
                'staff.view',
                'staff.create',
                'staff.edit',
                'reports.view',
                'reports.export',
            ])->get();
            $transportManager->syncPermissions($transportManagerPermissions->pluck('id')->toArray());
        }
    }
}

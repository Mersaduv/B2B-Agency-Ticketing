<?php

namespace Tests\Unit;

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class UserRoleRelationPerformanceTest extends TestCase
{
    use DatabaseTransactions;

    public function test_has_role_uses_loaded_roles_without_extra_query(): void
    {
        $role = Role::query()->firstOrCreate(
            ['display_name' => 'مدیر شرکت حمل‌ونقل'],
            [
                'description' => 'Transport admin',
                'guard_name' => 'web',
                'is_active' => true,
                'scope' => 'transport',
                'is_system_role' => true,
            ]
        );

        $user = User::factory()->create([
            'status' => 'active',
            'role' => 'transport_admin',
        ]);
        $user->roles()->syncWithoutDetaching([$role->id]);
        $user->load('roles');

        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->assertTrue($user->hasRole('مدیر شرکت حمل‌ونقل'));
        $this->assertTrue($user->hasAnyRole(['مدیر شرکت حمل‌ونقل', 'مدیر سیستم']));
        $this->assertContains('مدیر شرکت حمل‌ونقل', $user->getRoleNames());
        $queries = DB::getQueryLog();

        $this->assertCount(0, $queries);
    }

    public function test_get_permission_names_uses_loaded_role_permissions(): void
    {
        $permission = Permission::query()->firstOrCreate(
            ['name' => 'manage_routes_perf_test'],
            [
                'display_name' => 'مدیریت مسیرها',
                'group' => 'transport',
                'guard_name' => 'web',
                'is_active' => true,
            ]
        );

        $role = Role::query()->firstOrCreate(
            ['display_name' => 'مدیر شرکت حمل‌ونقل'],
            [
                'description' => 'Transport admin',
                'guard_name' => 'web',
                'is_active' => true,
                'scope' => 'transport',
                'is_system_role' => true,
            ]
        );
        $role->permissions()->syncWithoutDetaching([$permission->id]);

        $user = User::factory()->create([
            'status' => 'active',
            'role' => 'transport_admin',
        ]);
        $user->roles()->syncWithoutDetaching([$role->id]);
        $user->load('roles.permissions');

        DB::flushQueryLog();
        DB::enableQueryLog();
        $names = $user->getPermissionNames();
        $queries = DB::getQueryLog();

        $this->assertContains('manage_routes_perf_test', $names);
        $this->assertCount(0, $queries);
    }
}

<?php

namespace Tests\Feature;

use App\Models\City;
use App\Models\Company;
use App\Models\Role;
use App\Models\Route;
use App\Models\Trip;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class TransportRoutesPerformanceTest extends TestCase
{
    use DatabaseTransactions;

    protected function createTransportUser(array $companyOverrides = []): User
    {
        $company = Company::factory()->create(array_merge([
            'verification_status' => 'approved',
            'is_active' => true,
        ], $companyOverrides));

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
            'company_id' => $company->id,
            'role' => 'transport_admin',
            'status' => 'active',
            'fullname' => 'Transport Admin',
            'username' => 'transport_admin_'.uniqid(),
        ]);

        $user->roles()->syncWithoutDetaching([$role->id]);

        return $user->fresh(['roles', 'company']);
    }

    protected function createCity(string $name): City
    {
        return City::query()->create([
            'name' => $name,
            'name_en' => $name,
            'province' => 'Kabul',
            'country' => 'Afghanistan',
            'is_active' => true,
        ]);
    }

    protected function createRouteFor(User $user, City $origin, City $destination, array $overrides = []): Route
    {
        return Route::query()->create(array_merge([
            'company_id' => $user->company_id,
            'origin_city_id' => $origin->id,
            'destination_city_id' => $destination->id,
            'distance_km' => 100,
            'estimated_duration_min' => 120,
            'is_active' => true,
            'created_by' => $user->id,
        ], $overrides));
    }

    protected function createTripFor(Route $route): Trip
    {
        return Trip::query()->create([
            'company_id' => $route->company_id,
            'route_id' => $route->id,
            'trip_code' => 'T'.strtoupper(substr(uniqid(), -8)),
            'bus_number' => 'B-'.rand(100, 999),
            'bus_type' => 'Regular',
            'departure_time' => '08:00:00',
            'arrival_time' => '12:00:00',
            'departure_date' => now()->addDay()->toDateString(),
            'price' => 500,
            'base_price' => 500,
            'total_seats' => 40,
            'available_seats' => 40,
            'is_active' => true,
            'status' => 'scheduled',
        ]);
    }

    public function test_transport_user_can_login_and_reach_dashboard(): void
    {
        $user = $this->createTransportUser();

        $response = $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $this->assertAuthenticatedAs($user);
        $response->assertRedirect(route('transport.dashboard', absolute: false));
    }

    public function test_shared_auth_user_payload_is_slim_on_routes_page(): void
    {
        $user = $this->createTransportUser();
        $origin = $this->createCity('Perf Origin '.uniqid());
        $destination = $this->createCity('Perf Dest '.uniqid());
        $this->createRouteFor($user, $origin, $destination);

        $this->actingAs($user)
            ->get(route('transport.routes.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Transport/Routes/Index')
                ->has('auth.user', fn (Assert $authUser) => $authUser
                    ->where('id', $user->id)
                    ->where('email', $user->email)
                    ->where('company_id', $user->company_id)
                    ->has('company', fn (Assert $company) => $company
                        ->where('id', $user->company_id)
                        ->where('verification_status', 'approved')
                        ->has('name')
                        ->etc()
                    )
                    ->missing('password')
                    ->missing('remember_token')
                    ->etc()
                )
                ->has('auth.roles')
                ->has('auth.permissions')
            );
    }

    public function test_routes_index_uses_with_count_pagination_and_no_nested_trips(): void
    {
        $user = $this->createTransportUser();
        $suffix = uniqid();

        $cities = [];
        for ($i = 1; $i <= 16; $i++) {
            $cities[] = $this->createCity("PerfCity {$suffix}-{$i}");
        }

        for ($i = 0; $i < 15; $i++) {
            $route = $this->createRouteFor($user, $cities[$i], $cities[$i + 1], [
                'is_active' => $i % 2 === 0,
                'distance_km' => 50 + $i,
            ]);
            if ($i === 0) {
                $this->createTripFor($route);
                $this->createTripFor($route);
            }
        }

        $queryCount = 0;
        DB::listen(function () use (&$queryCount) {
            $queryCount++;
        });

        $response = $this->actingAs($user)->get(route('transport.routes.index'));

        $response->assertOk();
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Transport/Routes/Index')
            ->has('routes.data', 12)
            ->where('routes.total', 15)
            ->where('routes.per_page', 12)
            ->where('stats.total', 15)
            ->where('stats.trips_total', 2)
            ->has('routes.data.0', fn (Assert $route) => $route
                ->has('id')
                ->has('trips_count')
                ->has('origin_city')
                ->has('destination_city')
                ->missing('trips')
                ->etc()
            )
            ->has('stats')
            ->has('cities')
            ->has('filters')
        );

        $this->assertLessThan(40, $queryCount, "Expected lean query count, got {$queryCount}");
    }

    public function test_routes_index_page_two_and_active_filter(): void
    {
        $user = $this->createTransportUser();
        $suffix = uniqid();
        $cities = [];
        for ($i = 1; $i <= 16; $i++) {
            $cities[] = $this->createCity("FilterCity {$suffix}-{$i}");
        }
        for ($i = 0; $i < 15; $i++) {
            $this->createRouteFor($user, $cities[$i], $cities[$i + 1], [
                'is_active' => $i < 8,
            ]);
        }

        $this->actingAs($user)
            ->get(route('transport.routes.index', ['page' => 2]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('routes.current_page', 2)
                ->has('routes.data', 3)
            );

        $this->actingAs($user)
            ->get(route('transport.routes.index', ['status' => 'active']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('stats.total', 8)
                ->where('stats.active', 8)
                ->has('routes.data', 8)
            );
    }

    public function test_routes_index_returns_trips_count_without_loading_trip_rows(): void
    {
        $user = $this->createTransportUser();
        $origin = $this->createCity('CountOrigin '.uniqid());
        $destination = $this->createCity('CountDest '.uniqid());
        $route = $this->createRouteFor($user, $origin, $destination);
        $this->createTripFor($route);
        $this->createTripFor($route);
        $this->createTripFor($route);

        $this->actingAs($user)
            ->get(route('transport.routes.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('routes.data.0.trips_count', 3)
                ->where('stats.trips_total', 3)
                ->where('stats.avg_trips', 3)
            );
    }
}

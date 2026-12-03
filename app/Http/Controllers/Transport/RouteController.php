<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\City;
use App\Models\Route;
use App\Models\Stop;
use App\Models\Trip;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;

class RouteController extends Controller
{
    public function index(Request $request)
    {
        $companyId = auth()->user()->company_id;

        $query = Route::query()
            ->select([
                'id',
                'company_id',
                'origin_city_id',
                'destination_city_id',
                'distance_km',
                'estimated_duration_min',
                'is_active',
                'created_at',
                'updated_at',
            ])
            ->with([
                'originCity:id,name',
                'destinationCity:id,name',
            ])
            ->withCount('trips')
            ->where('company_id', $companyId);

        $this->applyRouteFilters($query, $request);

        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc') === 'asc' ? 'asc' : 'desc';
        $allowedSorts = ['created_at', 'updated_at', 'distance_km', 'estimated_duration_min', 'trips_count'];
        if (! in_array($sortBy, $allowedSorts, true)) {
            $sortBy = 'created_at';
        }
        $query->orderBy($sortBy, $sortOrder);

        $statsBase = Route::query()->where('company_id', $companyId);
        $this->applyRouteFilters($statsBase, $request);

        $totalRoutes = (clone $statsBase)->count();
        $activeRoutes = (clone $statsBase)->where('is_active', true)->count();
        $tripsTotal = Trip::query()
            ->whereIn('route_id', (clone $statsBase)->select('routes.id'))
            ->count();

        $routes = $query
            ->paginate(12)
            ->withQueryString()
            ->through(fn (Route $route) => [
                'id' => $route->id,
                'is_active' => (bool) $route->is_active,
                'distance_km' => $route->distance_km,
                'estimated_duration_min' => $route->estimated_duration_min,
                'trips_count' => (int) $route->trips_count,
                'created_at' => optional($route->created_at)?->toISOString(),
                'updated_at' => optional($route->updated_at)?->toISOString(),
                'origin_city' => $route->originCity
                    ? ['id' => $route->originCity->id, 'name' => $route->originCity->name]
                    : null,
                'destination_city' => $route->destinationCity
                    ? ['id' => $route->destinationCity->id, 'name' => $route->destinationCity->name]
                    : null,
            ]);

        return Inertia::render('Transport/Routes/Index', [
            'routes' => $routes,
            'stats' => [
                'total' => $totalRoutes,
                'active' => $activeRoutes,
                'trips_total' => $tripsTotal,
                'avg_trips' => $totalRoutes > 0 ? (int) round($tripsTotal / $totalRoutes) : 0,
            ],
            'cities' => City::forAutocomplete(),
            'filters' => $request->only([
                'search',
                'status',
                'origin_city',
                'destination_city',
                'sort_by',
                'sort_order',
            ]),
        ]);
    }

    protected function applyRouteFilters(Builder $query, Request $request): void
    {
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->whereHas('originCity', function ($cityQuery) use ($search) {
                    $cityQuery->where('name', 'like', "%{$search}%");
                })->orWhereHas('destinationCity', function ($cityQuery) use ($search) {
                    $cityQuery->where('name', 'like', "%{$search}%");
                });
            });
        }

        if ($request->filled('status')) {
            if ($request->status === 'active') {
                $query->where('is_active', true);
            } elseif ($request->status === 'inactive') {
                $query->where('is_active', false);
            }
        }

        if ($request->filled('origin_city')) {
            $query->where('origin_city_id', $request->origin_city);
        }

        if ($request->filled('destination_city')) {
            $query->where('destination_city_id', $request->destination_city);
        }
    }

    public function create()
    {
        $cities = \App\Models\City::forAutocomplete();

        return Inertia::render('Transport/Routes/Create', [
            'cities' => $cities
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'origin_city_id' => 'required|exists:cities,id',
            'destination_city_id' => 'required|exists:cities,id|different:origin_city_id',
            'distance_km' => 'required|numeric|min:1',
            'estimated_duration_hours' => 'required|numeric|min:0.5',
            'is_active' => 'boolean',
        ], [
            'origin_city_id.required' => 'شهر مبدا الزامی است',
            'origin_city_id.exists' => 'شهر مبدا انتخاب شده معتبر نیست',
            'destination_city_id.required' => 'شهر مقصد الزامی است',
            'destination_city_id.exists' => 'شهر مقصد انتخاب شده معتبر نیست',
            'destination_city_id.different' => 'شهر مقصد باید متفاوت از شهر مبدا باشد',
            'distance_km.required' => 'فاصله الزامی است',
            'distance_km.numeric' => 'فاصله باید عدد باشد',
            'distance_km.min' => 'فاصله باید حداقل 1 کیلومتر باشد',
            'estimated_duration_hours.required' => 'مدت زمان الزامی است',
            'estimated_duration_hours.numeric' => 'مدت زمان باید عدد باشد',
            'estimated_duration_hours.min' => 'مدت زمان باید حداقل 0.5 ساعت باشد',
        ]);

        Route::create([
            'company_id' => auth()->user()->company_id,
            'origin_city_id' => $request->origin_city_id,
            'destination_city_id' => $request->destination_city_id,
            'distance_km' => $request->distance_km,
            'estimated_duration_min' => $request->estimated_duration_hours ? $request->estimated_duration_hours * 60 : null, // Convert hours to minutes for storage
            'is_active' => $request->is_active ?? true,
            'created_by' => auth()->id()
        ]);

        return redirect()->route('transport.routes.index')
            ->with('success', 'مسیر با موفقیت اضافه شد.');
    }

    public function show(Route $route)
    {
        $route->load(['trips', 'originCity', 'destinationCity']);

        return Inertia::render('Transport/Routes/Show', [
            'route' => $route
        ]);
    }

    public function edit(Route $route)
    {
        $cities = \App\Models\City::forAutocomplete();
        $route->load(['originCity', 'destinationCity']);

        return Inertia::render('Transport/Routes/Edit', [
            'routeData' => $route,
            'cities' => $cities
        ]);
    }

    public function update(Request $request, Route $route)
    {
        $request->validate([
            'origin_city_id' => 'required|exists:cities,id',
            'destination_city_id' => 'required|exists:cities,id|different:origin_city_id',
            'distance_km' => 'required|numeric|min:1',
            'estimated_duration_hours' => 'required|numeric|min:0.5',
            'is_active' => 'boolean',
        ], [
            'origin_city_id.required' => 'شهر مبدا الزامی است',
            'origin_city_id.exists' => 'شهر مبدا انتخاب شده معتبر نیست',
            'destination_city_id.required' => 'شهر مقصد الزامی است',
            'destination_city_id.exists' => 'شهر مقصد انتخاب شده معتبر نیست',
            'destination_city_id.different' => 'شهر مقصد باید متفاوت از شهر مبدا باشد',
            'distance_km.required' => 'فاصله الزامی است',
            'distance_km.numeric' => 'فاصله باید عدد باشد',
            'distance_km.min' => 'فاصله باید حداقل 1 کیلومتر باشد',
            'estimated_duration_hours.required' => 'مدت زمان الزامی است',
            'estimated_duration_hours.numeric' => 'مدت زمان باید عدد باشد',
            'estimated_duration_hours.min' => 'مدت زمان باید حداقل 0.5 ساعت باشد',
        ]);

        $route->update([
            'origin_city_id' => $request->origin_city_id,
            'destination_city_id' => $request->destination_city_id,
            'distance_km' => $request->distance_km,
            'estimated_duration_min' => $request->estimated_duration_hours ? $request->estimated_duration_hours * 60 : null,
            'is_active' => $request->is_active ?? true,
        ]);

        return redirect()->route('transport.routes.index')
            ->with('success', 'مسیر با موفقیت به‌روزرسانی شد.');
    }

    public function destroy(Route $route)
    {
        if ($route->company_id !== auth()->user()->company_id) {
            abort(403);
        }

        $inUse = $route->trips()->exists()
            || \App\Models\TripSchedule::where('route_id', $route->id)->exists();

        if ($inUse) {
            return redirect()->route('transport.routes.index')
                ->with('error', 'این مسیر در سفر یا برنامه زمانی استفاده شده و قابل حذف نیست. می‌توانید آن را غیرفعال کنید.');
        }

        $route->delete();

        return redirect()->route('transport.routes.index')
            ->with('success', 'مسیر با موفقیت حذف شد.');
    }

    public function stops()
    {
        $stops = Stop::where('company_id', auth()->user()->company_id)
            ->orderBy('name')
            ->get();

        return Inertia::render('Transport/Routes/Stops', [
            'stops' => $stops
        ]);
    }

    public function storeStop(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'address' => 'required|string|max:500',
            'city' => 'required|string|max:255',
            'province' => 'required|string|max:255',
            'coordinates' => 'nullable|string|max:100',
            'is_terminal' => 'boolean',
        ]);

        Stop::create([
            'company_id' => auth()->user()->company_id,
            'name' => $request->name,
            'address' => $request->address,
            'city' => $request->city,
            'province' => $request->province,
            'coordinates' => $request->coordinates,
            'is_terminal' => $request->is_terminal ?? false,
        ]);

        return redirect()->route('transport.routes.stops')
            ->with('success', 'ایستگاه با موفقیت اضافه شد.');
    }

    public function updateStop(Request $request, Stop $stop)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'address' => 'required|string|max:500',
            'city' => 'required|string|max:255',
            'province' => 'required|string|max:255',
            'coordinates' => 'nullable|string|max:100',
            'is_terminal' => 'boolean',
        ]);

        $stop->update([
            'name' => $request->name,
            'address' => $request->address,
            'city' => $request->city,
            'province' => $request->province,
            'coordinates' => $request->coordinates,
            'is_terminal' => $request->is_terminal ?? false,
        ]);

        return redirect()->route('transport.routes.stops')
            ->with('success', 'ایستگاه با موفقیت به‌روزرسانی شد.');
    }

    public function destroyStop(Stop $stop)
    {
        $stop->delete();

        return redirect()->route('transport.routes.stops')
            ->with('success', 'ایستگاه با موفقیت حذف شد.');
    }

    public function analytics()
    {
        return redirect()->route('transport.planning.index');
    }

    public function schedule()
    {
        $routes = Route::where('company_id', auth()->user()->company_id)
            ->where('is_active', true)
            ->with(['trips' => function($query) {
                $query->where('status', 'published')
                      ->orderBy('departure_time');
            }])
            ->get();

        return Inertia::render('Transport/Routes/Schedule', [
            'routes' => $routes
        ]);
    }

    public function planning()
    {
        $routes = Route::where('company_id', auth()->user()->company_id)
            ->where('is_active', true)
            ->get();

        $vehicles = \App\Models\Vehicle::where('company_id', auth()->user()->company_id)
            ->where('is_active', true)
            ->get();

        $drivers = \App\Models\Driver::where('company_id', auth()->user()->company_id)
            ->where('is_active', true)
            ->get();

        return Inertia::render('Transport/Routes/Planning', [
            'routes' => $routes,
            'vehicles' => $vehicles,
            'drivers' => $drivers
        ]);
    }
}

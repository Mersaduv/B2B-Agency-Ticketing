<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Driver;
use App\Models\Route;
use App\Models\Trip;
use App\Models\Vehicle;
use App\Support\FinanceMetrics;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PlanningController extends Controller
{
    public function index()
    {
        $companyId = auth()->user()->company_id;
        $today = Carbon::today()->toDateString();
        $from30 = Carbon::today()->subDays(30)->toDateString();

        $routeStats = Route::query()
            ->where('company_id', $companyId)
            ->selectRaw('COUNT(*) as total_routes')
            ->selectRaw('SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_routes')
            ->first();

        $vehicleStats = Vehicle::query()
            ->where('company_id', $companyId)
            ->selectRaw('COUNT(*) as total_vehicles')
            ->selectRaw("SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as available_vehicles")
            ->first();

        $driverStats = Driver::query()
            ->where('company_id', $companyId)
            ->selectRaw('COUNT(*) as total_drivers')
            ->selectRaw("SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as available_drivers")
            ->first();

        $tripStats = Trip::query()
            ->where('company_id', $companyId)
            ->selectRaw("SUM(CASE WHEN departure_date >= ? THEN 1 ELSE 0 END) as scheduled_trips", [$today])
            ->selectRaw("SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as pending_trips")
            ->first();

        $stats = [
            'total_routes' => (int) ($routeStats->total_routes ?? 0),
            'active_routes' => (int) ($routeStats->active_routes ?? 0),
            'total_vehicles' => (int) ($vehicleStats->total_vehicles ?? 0),
            'available_vehicles' => (int) ($vehicleStats->available_vehicles ?? 0),
            'total_drivers' => (int) ($driverStats->total_drivers ?? 0),
            'available_drivers' => (int) ($driverStats->available_drivers ?? 0),
            'scheduled_trips' => (int) ($tripStats->scheduled_trips ?? 0),
            'pending_trips' => (int) ($tripStats->pending_trips ?? 0),
        ];

        $upcomingTrips = Trip::query()
            ->select([
                'id', 'route_id', 'vehicle_id', 'driver_id',
                'departure_date', 'departure_time', 'status',
                'total_seats', 'available_seats', 'bus_number',
            ])
            ->with([
                'route:id,origin_city_id,destination_city_id',
                'route.originCity:id,name',
                'route.destinationCity:id,name',
                'vehicle:id,bus_number,bus_type',
                'driver:id,name',
            ])
            ->where('company_id', $companyId)
            ->whereDate('departure_date', '>=', $today)
            ->where('status', '!=', 'cancelled')
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->limit(10)
            ->get();

        // Aggregate occupancy + revenue in SQL (no hydrating all bookings/trips).
        $occupancyByRoute = Trip::query()
            ->where('company_id', $companyId)
            ->whereDate('departure_date', '>=', $from30)
            ->where('status', '!=', 'cancelled')
            ->selectRaw('route_id')
            ->selectRaw('AVG(CASE WHEN total_seats > 0 THEN ((total_seats - available_seats) / total_seats) * 100 ELSE 0 END) as occupancy_rate')
            ->groupBy('route_id')
            ->pluck('occupancy_rate', 'route_id');

        $revenueByRoute = FinanceMetrics::paidScope(
            Booking::query()->where('bookings.operator_id', $companyId)
        )
            ->join('trips', 'trips.id', '=', 'bookings.trip_id')
            ->where('trips.company_id', $companyId)
            ->whereDate('bookings.booking_date', '>=', $from30)
            ->selectRaw('trips.route_id as route_id')
            ->selectRaw('COALESCE(SUM(bookings.final_amount), 0) as revenue')
            ->selectRaw('COUNT(*) as bookings_count')
            ->groupBy('trips.route_id')
            ->get()
            ->keyBy('route_id');

        $tripCounts = Trip::query()
            ->where('company_id', $companyId)
            ->selectRaw('route_id, COUNT(*) as trips_count')
            ->groupBy('route_id')
            ->pluck('trips_count', 'route_id');

        $routePerformance = Route::query()
            ->select(['id', 'origin_city_id', 'destination_city_id'])
            ->with(['originCity:id,name', 'destinationCity:id,name'])
            ->where('company_id', $companyId)
            ->get()
            ->map(function ($route) use ($occupancyByRoute, $revenueByRoute, $tripCounts) {
                $rev = $revenueByRoute->get($route->id);

                return [
                    'id' => $route->id,
                    'origin' => $route->originCity?->name,
                    'destination' => $route->destinationCity?->name,
                    'origin_city' => $route->originCity ? ['name' => $route->originCity->name] : null,
                    'destination_city' => $route->destinationCity ? ['name' => $route->destinationCity->name] : null,
                    'trips_count' => (int) ($tripCounts[$route->id] ?? 0),
                    'bookings_count' => (int) ($rev->bookings_count ?? 0),
                    'occupancy_rate' => round((float) ($occupancyByRoute[$route->id] ?? 0), 1),
                    'revenue' => (float) ($rev->revenue ?? 0),
                ];
            })
            ->sortByDesc('revenue')
            ->take(5)
            ->values();

        return Inertia::render('Transport/Planning/Index', [
            'stats' => $stats,
            'upcomingTrips' => $upcomingTrips,
            'routePerformance' => $routePerformance,
        ]);
    }

    public function routes()
    {
        $companyId = auth()->user()->company_id;
        $today = Carbon::today()->toDateString();

        $routes = Route::query()
            ->select(['id', 'origin_city_id', 'destination_city_id', 'is_active', 'distance_km', 'estimated_duration_min'])
            ->with(['originCity:id,name', 'destinationCity:id,name'])
            ->withCount([
                'trips as upcoming_trips' => fn ($q) => $q->whereDate('departure_date', '>=', $today)
                    ->where('status', '!=', 'cancelled'),
            ])
            ->where('company_id', $companyId)
            ->orderByDesc('is_active')
            ->get();

        $nextTrips = Trip::query()
            ->select(['id', 'route_id', 'departure_date', 'departure_time', 'status'])
            ->where('company_id', $companyId)
            ->whereDate('departure_date', '>=', $today)
            ->where('status', '!=', 'cancelled')
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->get()
            ->unique('route_id')
            ->keyBy('route_id');

        $routes = $routes->map(function ($route) use ($nextTrips) {
            $next = $nextTrips->get($route->id);

            return [
                'id' => $route->id,
                'is_active' => (bool) $route->is_active,
                'origin_city' => $route->originCity ? ['name' => $route->originCity->name] : null,
                'destination_city' => $route->destinationCity ? ['name' => $route->destinationCity->name] : null,
                'upcoming_trips' => (int) $route->upcoming_trips,
                'next_trip' => $next ? [
                    'id' => $next->id,
                    'departure_date' => $next->departure_date,
                    'departure_time' => $next->departure_time,
                    'status' => $next->status,
                ] : null,
            ];
        });

        return Inertia::render('Transport/Planning/Routes', [
            'routes' => $routes,
        ]);
    }

    public function vehicles()
    {
        $companyId = auth()->user()->company_id;
        $from = Carbon::today()->toDateString();
        $to = Carbon::today()->addDays(7)->toDateString();

        $counts = Trip::query()
            ->where('company_id', $companyId)
            ->whereDate('departure_date', '>=', $from)
            ->whereDate('departure_date', '<=', $to)
            ->where('status', '!=', 'cancelled')
            ->whereNotNull('vehicle_id')
            ->selectRaw('vehicle_id, COUNT(*) as c')
            ->groupBy('vehicle_id')
            ->pluck('c', 'vehicle_id');

        $vehicles = Vehicle::query()
            ->select(['id', 'bus_number', 'bus_type', 'seat_capacity', 'status', 'model'])
            ->where('company_id', $companyId)
            ->orderBy('bus_number')
            ->get()
            ->map(function ($vehicle) use ($counts) {
                $scheduled = (int) ($counts[$vehicle->id] ?? 0);

                return [
                    'id' => $vehicle->id,
                    'bus_number' => $vehicle->bus_number,
                    'bus_type' => $vehicle->bus_type,
                    'model' => $vehicle->model,
                    'seat_capacity' => $vehicle->seat_capacity,
                    'status' => $vehicle->status,
                    'scheduled_trips' => $scheduled,
                    'utilization' => round($scheduled / 7 * 100, 1),
                ];
            });

        return Inertia::render('Transport/Planning/Vehicles', [
            'vehicles' => $vehicles,
        ]);
    }

    public function drivers()
    {
        $companyId = auth()->user()->company_id;
        $from = Carbon::today()->toDateString();
        $to = Carbon::today()->addDays(7)->toDateString();

        $counts = Trip::query()
            ->where('company_id', $companyId)
            ->whereDate('departure_date', '>=', $from)
            ->whereDate('departure_date', '<=', $to)
            ->where('status', '!=', 'cancelled')
            ->whereNotNull('driver_id')
            ->selectRaw('driver_id, COUNT(*) as c')
            ->groupBy('driver_id')
            ->pluck('c', 'driver_id');

        $drivers = Driver::query()
            ->select(['id', 'name', 'phone', 'license_number', 'status'])
            ->where('company_id', $companyId)
            ->orderBy('name')
            ->get()
            ->map(function ($driver) use ($counts) {
                $scheduled = (int) ($counts[$driver->id] ?? 0);

                return [
                    'id' => $driver->id,
                    'name' => $driver->name,
                    'phone' => $driver->phone,
                    'license_number' => $driver->license_number,
                    'status' => $driver->status,
                    'scheduled_trips' => $scheduled,
                    'workload' => round($scheduled / 7 * 100, 1),
                ];
            });

        return Inertia::render('Transport/Planning/Drivers', [
            'drivers' => $drivers,
        ]);
    }

    public function capacity()
    {
        $companyId = auth()->user()->company_id;
        $from = Carbon::today()->toDateString();
        $to = Carbon::today()->addDays(29)->toDateString();
        $weekTo = Carbon::today()->addDays(7)->toDateString();

        $dailyRows = Trip::query()
            ->where('company_id', $companyId)
            ->whereDate('departure_date', '>=', $from)
            ->whereDate('departure_date', '<=', $to)
            ->whereIn('status', ['scheduled', 'published', 'active', 'draft'])
            ->selectRaw('DATE(departure_date) as d')
            ->selectRaw('COUNT(*) as trips_count')
            ->selectRaw('COALESCE(SUM(total_seats), 0) as total_capacity')
            ->selectRaw('COALESCE(SUM(GREATEST(total_seats - available_seats, 0)), 0) as total_bookings')
            ->groupBy('d')
            ->get()
            ->keyBy(fn ($row) => (string) $row->d);

        $capacityData = [];
        for ($i = 0; $i < 30; $i++) {
            $date = Carbon::today()->addDays($i)->toDateString();
            $row = $dailyRows->get($date);
            $totalCapacity = (int) ($row->total_capacity ?? 0);
            $totalBookings = (int) ($row->total_bookings ?? 0);
            $capacityData[] = [
                'date' => $date,
                'total_capacity' => $totalCapacity,
                'total_bookings' => $totalBookings,
                'utilization' => $totalCapacity > 0 ? ($totalBookings / $totalCapacity) * 100 : 0,
                'trips_count' => (int) ($row->trips_count ?? 0),
            ];
        }

        $routeAgg = Trip::query()
            ->where('company_id', $companyId)
            ->whereDate('departure_date', '>=', $from)
            ->whereDate('departure_date', '<=', $weekTo)
            ->whereIn('status', ['scheduled', 'published', 'active', 'draft'])
            ->selectRaw('route_id')
            ->selectRaw('COUNT(*) as scheduled_trips')
            ->selectRaw('COALESCE(SUM(total_seats), 0) as week_capacity')
            ->selectRaw('COALESCE(SUM(available_seats), 0) as week_available')
            ->groupBy('route_id')
            ->get()
            ->keyBy('route_id');

        $routeCapacity = Route::query()
            ->select(['id', 'origin_city_id', 'destination_city_id'])
            ->with(['originCity:id,name', 'destinationCity:id,name'])
            ->where('company_id', $companyId)
            ->get()
            ->map(function ($route) use ($routeAgg) {
                $agg = $routeAgg->get($route->id);
                $totalCapacity = (int) ($agg->week_capacity ?? 0);
                $available = (int) ($agg->week_available ?? 0);
                $booked = max($totalCapacity - $available, 0);

                return [
                    'id' => $route->id,
                    'origin_city' => $route->originCity ? ['name' => $route->originCity->name] : null,
                    'destination_city' => $route->destinationCity ? ['name' => $route->destinationCity->name] : null,
                    'capacity_utilization' => $totalCapacity > 0 ? ($booked / $totalCapacity) * 100 : 0,
                    'scheduled_trips' => (int) ($agg->scheduled_trips ?? 0),
                ];
            });

        return Inertia::render('Transport/Planning/Capacity', [
            'capacity_data' => $capacityData,
            'route_capacity' => $routeCapacity,
        ]);
    }

    public function revenue()
    {
        $companyId = auth()->user()->company_id;
        $from = Carbon::today()->subDays(29)->toDateString();
        $to = Carbon::today()->toDateString();

        $dailyRows = FinanceMetrics::dailySeries(
            FinanceMetrics::companyBookings($companyId),
            $from,
            $to
        );

        $revenueData = collect($dailyRows)->map(fn ($row) => [
            'date' => $row['date'],
            'revenue' => $row['amount'],
            'bookings' => $row['tickets'],
            'average_ticket' => $row['tickets'] > 0 ? $row['amount'] / $row['tickets'] : 0,
        ])->all();

        $routeAgg = FinanceMetrics::paidScope(
            Booking::query()->where('bookings.operator_id', $companyId)
        )
            ->join('trips', 'trips.id', '=', 'bookings.trip_id')
            ->where('trips.company_id', $companyId)
            ->whereDate('bookings.booking_date', '>=', $from)
            ->whereDate('bookings.booking_date', '<=', $to)
            ->selectRaw('trips.route_id as route_id')
            ->selectRaw('COALESCE(SUM(bookings.final_amount), 0) as revenue')
            ->selectRaw('COUNT(*) as bookings_count')
            ->groupBy('trips.route_id')
            ->get()
            ->keyBy('route_id');

        $routeRevenue = Route::query()
            ->select(['id', 'origin_city_id', 'destination_city_id'])
            ->with(['originCity:id,name', 'destinationCity:id,name'])
            ->where('company_id', $companyId)
            ->get()
            ->map(function ($route) use ($routeAgg) {
                $agg = $routeAgg->get($route->id);

                return [
                    'id' => $route->id,
                    'origin_city' => $route->originCity ? ['name' => $route->originCity->name] : null,
                    'destination_city' => $route->destinationCity ? ['name' => $route->destinationCity->name] : null,
                    'revenue' => (float) ($agg->revenue ?? 0),
                    'bookings_count' => (int) ($agg->bookings_count ?? 0),
                ];
            })
            ->sortByDesc('revenue')
            ->values();

        return Inertia::render('Transport/Planning/Revenue', [
            'revenue_data' => $revenueData,
            'route_revenue' => $routeRevenue,
        ]);
    }

    public function report(Request $request)
    {
        $companyId = auth()->user()->company_id;
        $dateFrom = $request->get('date_from', Carbon::today()->format('Y-m-d'));
        $dateTo = $request->get('date_to', Carbon::today()->addDays(30)->format('Y-m-d'));

        $summary = Trip::query()
            ->where('company_id', $companyId)
            ->whereBetween('departure_date', [$dateFrom, $dateTo])
            ->selectRaw('COUNT(*) as total_trips')
            ->selectRaw("SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published_trips")
            ->selectRaw("SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft_trips")
            ->first();

        $money = FinanceMetrics::paidScope(
            Booking::query()->where('bookings.operator_id', $companyId)
        )
            ->join('trips', 'trips.id', '=', 'bookings.trip_id')
            ->where('trips.company_id', $companyId)
            ->whereBetween('trips.departure_date', [$dateFrom, $dateTo])
            ->selectRaw('COUNT(*) as total_bookings')
            ->selectRaw('COALESCE(SUM(bookings.final_amount), 0) as total_revenue')
            ->first();

        $bookingAgg = Booking::query()
            ->selectRaw('trip_id')
            ->selectRaw('COUNT(*) as bookings_count')
            ->selectRaw("COALESCE(SUM(CASE WHEN status != 'cancelled' THEN final_amount ELSE 0 END), 0) as revenue_sum")
            ->whereIn('trip_id', function ($q) use ($companyId, $dateFrom, $dateTo) {
                $q->select('id')
                    ->from('trips')
                    ->where('company_id', $companyId)
                    ->whereBetween('departure_date', [$dateFrom, $dateTo]);
            })
            ->groupBy('trip_id')
            ->get()
            ->keyBy('trip_id');

        $trips = Trip::query()
            ->select([
                'id', 'route_id', 'vehicle_id', 'driver_id',
                'status', 'departure_date', 'departure_time', 'bus_number',
            ])
            ->with([
                'route:id,origin_city_id,destination_city_id',
                'route.originCity:id,name',
                'route.destinationCity:id,name',
                'vehicle:id,bus_number,bus_type',
                'driver:id,name',
            ])
            ->where('company_id', $companyId)
            ->whereBetween('departure_date', [$dateFrom, $dateTo])
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->limit(100)
            ->get()
            ->map(function ($trip) use ($bookingAgg) {
                $agg = $bookingAgg->get($trip->id);

                return [
                    'id' => $trip->id,
                    'status' => $trip->status,
                    'departure_date' => $trip->departure_date,
                    'departure_time' => $trip->departure_time,
                    'route' => $trip->route,
                    'vehicle' => $trip->vehicle,
                    'driver' => $trip->driver,
                    'bookings_count' => (int) ($agg->bookings_count ?? 0),
                    'revenue' => (float) ($agg->revenue_sum ?? 0),
                ];
            });

        return Inertia::render('Transport/Planning/Report', [
            'report' => [
                'period' => [
                    'from' => $dateFrom,
                    'to' => $dateTo,
                ],
                'summary' => [
                    'total_trips' => (int) ($summary->total_trips ?? 0),
                    'published_trips' => (int) ($summary->published_trips ?? 0),
                    'draft_trips' => (int) ($summary->draft_trips ?? 0),
                    'total_bookings' => (int) ($money->total_bookings ?? 0),
                    'total_revenue' => (float) ($money->total_revenue ?? 0),
                ],
                'trips' => $trips,
            ],
        ]);
    }
}

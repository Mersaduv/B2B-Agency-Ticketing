<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Route;
use App\Models\Vehicle;
use App\Models\Driver;
use App\Models\Trip;
use App\Models\Booking;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Carbon\Carbon;

class PlanningController extends Controller
{
    /**
     * Display planning dashboard
     */
    public function index()
    {
        $companyId = auth()->user()->company_id;

        // Get planning statistics
        $stats = [
            'total_routes' => Route::where('company_id', $companyId)->count(),
            'active_routes' => Route::where('company_id', $companyId)->where('is_active', true)->count(),
            'total_vehicles' => Vehicle::where('company_id', $companyId)->count(),
            'available_vehicles' => Vehicle::where('company_id', $companyId)->where('status', 'active')->count(),
            'total_drivers' => Driver::where('company_id', $companyId)->count(),
            'available_drivers' => Driver::where('company_id', $companyId)->where('status', 'active')->count(),
            'scheduled_trips' => Trip::where('company_id', $companyId)
                ->where('departure_date', '>=', Carbon::today())
                ->count(),
            'pending_trips' => Trip::where('company_id', $companyId)
                ->where('status', 'draft')
                ->count()
        ];

        // Get upcoming trips
        $upcomingTrips = Trip::where('company_id', $companyId)
            ->where('departure_date', '>=', Carbon::today())
            ->with(['route.originCity', 'route.destinationCity', 'vehicle', 'driver'])
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->take(10)
            ->get();

        $routePerformance = Route::where('company_id', $companyId)
            ->with(['originCity', 'destinationCity'])
            ->withCount(['trips', 'bookings'])
            ->with([
                'trips' => function ($query) {
                    $query->where('departure_date', '>=', Carbon::today()->subDays(30));
                },
                'bookings' => function ($query) {
                    $query->where('bookings.status', '!=', 'cancelled');
                },
            ])
            ->get()
            ->map(function ($route) {
                $route->occupancy_rate = $route->trips->avg(function ($trip) {
                    if ($trip->total_seats <= 0) {
                        return 0;
                    }

                    return (($trip->total_seats - $trip->available_seats) / $trip->total_seats) * 100;
                }) ?? 0;
                $route->revenue = $route->bookings->sum('final_amount');

                return $route;
            })
            ->sortByDesc('revenue')
            ->take(5)
            ->values();

        return Inertia::render('Transport/Planning/Index', [
            'stats' => $stats,
            'upcomingTrips' => $upcomingTrips,
            'routePerformance' => $routePerformance
        ]);
    }

    /**
     * Show route planning
     */
    public function routes()
    {
        $companyId = auth()->user()->company_id;

        $routes = Route::where('company_id', $companyId)
            ->with(['originCity', 'destinationCity', 'trips' => function ($query) {
                $query->where('departure_date', '>=', Carbon::today());
            }])
            ->get()
            ->map(function($route) {
                $route->upcoming_trips = $route->trips->count();
                $route->next_trip = $route->trips->sortBy('departure_date')->first();
                return $route;
            });

        return Inertia::render('Transport/Planning/Routes', [
            'routes' => $routes
        ]);
    }

    /**
     * Show vehicle planning
     */
    public function vehicles()
    {
        $companyId = auth()->user()->company_id;

        $vehicles = Vehicle::where('company_id', $companyId)
            ->with(['trips' => function($query) {
                $query->where('departure_date', '>=', Carbon::today())
                      ->where('departure_date', '<=', Carbon::today()->addDays(7));
            }])
            ->get()
            ->map(function($vehicle) {
                $vehicle->scheduled_trips = $vehicle->trips->count();
                $vehicle->utilization = $vehicle->trips->count() / 7 * 100; // Weekly utilization
                return $vehicle;
            });

        return Inertia::render('Transport/Planning/Vehicles', [
            'vehicles' => $vehicles
        ]);
    }

    /**
     * Show driver planning
     */
    public function drivers()
    {
        $companyId = auth()->user()->company_id;

        $drivers = Driver::where('company_id', $companyId)
            ->with(['trips' => function($query) {
                $query->where('departure_date', '>=', Carbon::today())
                      ->where('departure_date', '<=', Carbon::today()->addDays(7));
            }])
            ->get()
            ->map(function($driver) {
                $driver->scheduled_trips = $driver->trips->count();
                $driver->workload = $driver->trips->count() / 7 * 100; // Weekly workload
                return $driver;
            });

        return Inertia::render('Transport/Planning/Drivers', [
            'drivers' => $drivers
        ]);
    }

    /**
     * Show capacity planning
     */
    public function capacity()
    {
        $companyId = auth()->user()->company_id;

        // Get capacity analysis for next 30 days
        $capacityData = [];
        for ($i = 0; $i < 30; $i++) {
            $date = Carbon::today()->addDays($i);

            $trips = Trip::where('company_id', $companyId)
                ->whereDate('departure_date', $date)
                ->whereIn('status', ['scheduled', 'published', 'active', 'draft'])
                ->with(['bookings'])
                ->get();

            $totalCapacity = $trips->sum('total_seats');
            $totalBookings = $trips->sum(function($trip) {
                return $trip->bookings->count();
            });

            $capacityData[] = [
                'date' => $date->format('Y-m-d'),
                'total_capacity' => $totalCapacity,
                'total_bookings' => $totalBookings,
                'utilization' => $totalCapacity > 0 ? ($totalBookings / $totalCapacity) * 100 : 0,
                'trips_count' => $trips->count()
            ];
        }

        // Get route-wise capacity
        $routeCapacity = Route::where('company_id', $companyId)
            ->with(['trips' => function($query) {
                $query->where('departure_date', '>=', Carbon::today())
                      ->where('departure_date', '<=', Carbon::today()->addDays(7))
                      ->whereIn('status', ['scheduled', 'published', 'active', 'draft']);
            }])
            ->get()
            ->map(function($route) {
                $totalCapacity = $route->trips->sum('total_seats');
                $totalBookings = $route->trips->sum(function($trip) {
                    return $trip->bookings->count();
                });

                $route->capacity_utilization = $totalCapacity > 0 ? ($totalBookings / $totalCapacity) * 100 : 0;
                $route->scheduled_trips = $route->trips->count();
                return $route;
            });

        return Inertia::render('Transport/Planning/Capacity', [
            'capacity_data' => $capacityData,
            'route_capacity' => $routeCapacity
        ]);
    }

    /**
     * Show revenue planning
     */
    public function revenue()
    {
        $companyId = auth()->user()->company_id;

        // Get revenue data for last 30 days
        $revenueData = [];
        for ($i = 29; $i >= 0; $i--) {
            $date = Carbon::today()->subDays($i);

            $revenue = Booking::whereHas('trip', function ($query) use ($companyId) {
                $query->where('company_id', $companyId);
            })
            ->whereDate('created_at', $date)
            ->where('status', '!=', 'cancelled')
            ->sum('final_amount');

            $bookings = Booking::whereHas('trip', function($query) use ($companyId) {
                $query->where('company_id', $companyId);
            })
            ->whereDate('created_at', $date)
            ->count();

            $revenueData[] = [
                'date' => $date->format('Y-m-d'),
                'revenue' => $revenue,
                'bookings' => $bookings,
                'average_ticket' => $bookings > 0 ? $revenue / $bookings : 0
            ];
        }

        // Get route revenue
        $routeRevenue = Route::where('company_id', $companyId)
            ->with(['originCity', 'destinationCity'])
            ->with(['bookings' => function ($query) {
                $query->where('bookings.created_at', '>=', Carbon::today()->subDays(30))
                    ->where('bookings.status', '!=', 'cancelled');
            }])
            ->get()
            ->map(function ($route) {
                $route->revenue = $route->bookings->sum('final_amount');
                $route->bookings_count = $route->bookings->count();
                $route->average_ticket = $route->bookings_count > 0 ? $route->revenue / $route->bookings_count : 0;

                return $route;
            })
            ->sortByDesc('revenue')
            ->take(10)
            ->values();

        return Inertia::render('Transport/Planning/Revenue', [
            'revenue_data' => $revenueData,
            'route_revenue' => $routeRevenue
        ]);
    }

    /**
     * Generate planning report
     */
    public function report(Request $request)
    {
        $companyId = auth()->user()->company_id;
        $dateFrom = $request->get('date_from', Carbon::today()->format('Y-m-d'));
        $dateTo = $request->get('date_to', Carbon::today()->addDays(30)->format('Y-m-d'));

        $trips = Trip::where('company_id', $companyId)
            ->whereBetween('departure_date', [$dateFrom, $dateTo])
            ->with(['route', 'vehicle', 'driver', 'bookings'])
            ->get();

        $report = [
            'period' => [
                'from' => $dateFrom,
                'to' => $dateTo
            ],
            'summary' => [
                'total_trips' => $trips->count(),
                'published_trips' => $trips->where('status', 'published')->count(),
                'draft_trips' => $trips->where('status', 'draft')->count(),
                'total_bookings' => $trips->sum(function($trip) {
                    return $trip->bookings->count();
                }),
                'total_revenue' => $trips->sum(function($trip) {
                    return $trip->bookings->sum('total_amount');
                })
            ],
            'trips' => $trips
        ];

        return Inertia::render('Transport/Planning/Report', [
            'report' => $report
        ]);
    }
}

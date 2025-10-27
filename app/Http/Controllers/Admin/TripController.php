<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Trip;
use App\Models\Route;
use App\Models\Company;
use App\Models\Vehicle;
use App\Models\Booking;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class TripController extends Controller
{
    /**
     * Display a listing of trips
     */
    public function index(Request $request)
    {
        $query = Trip::with(['route', 'company', 'vehicle', 'bookings'])
            ->select('trips.*')
            ->join('companies', 'trips.company_id', '=', 'companies.id')
            ->join('routes', 'trips.route_id', '=', 'routes.id');

        // Filters
        if ($request->filled('company_id')) {
            $query->where('trips.company_id', $request->company_id);
        }

        if ($request->filled('route_id')) {
            $query->where('trips.route_id', $request->route_id);
        }

        if ($request->filled('status')) {
            $query->where('trips.status', $request->status);
        }

        if ($request->filled('date_from')) {
            $query->where('trips.departure_date', '>=', $request->date_from);
        }

        if ($request->filled('date_to')) {
            $query->where('trips.departure_date', '<=', $request->date_to);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('trips.trip_code', 'like', "%{$search}%")
                  ->orWhere('companies.name', 'like', "%{$search}%")
                  ->orWhere('routes.origin', 'like', "%{$search}%")
                  ->orWhere('routes.destination', 'like', "%{$search}%");
            });
        }

        $trips = $query->orderBy('trips.departure_date', 'desc')
            ->orderBy('trips.departure_time', 'desc')
            ->paginate(20);

        // Add computed fields
        $trips->getCollection()->transform(function ($trip) {
            $trip->occupancy_percentage = $trip->total_seats > 0
                ? round((($trip->total_seats - $trip->available_seats) / $trip->total_seats) * 100, 2)
                : 0;

            $trip->revenue = $trip->bookings->where('status', 'confirmed')->sum('total_amount');
            $trip->booking_count = $trip->bookings->count();

            return $trip;
        });

        // Get filter options
        $companies = Company::select('id', 'name')->orderBy('name')->get();
        $routes = Route::select('id', 'origin', 'destination')
            ->orderBy('origin')
            ->orderBy('destination')
            ->get();

        return Inertia::render('Admin/Trips/Index', [
            'trips' => $trips,
            'companies' => $companies,
            'routes' => $routes,
            'filters' => $request->only(['company_id', 'route_id', 'status', 'date_from', 'date_to', 'search'])
        ]);
    }

    /**
     * Show trip details
     */
    public function show(Trip $trip)
    {
        $trip->load([
            'route',
            'company',
            'vehicle',
            'bookings' => function($query) {
                $query->with('passenger');
            },
            'seats'
        ]);

        // Calculate statistics
        $stats = [
            'total_seats' => $trip->total_seats,
            'available_seats' => $trip->available_seats,
            'occupied_seats' => $trip->total_seats - $trip->available_seats,
            'occupancy_percentage' => $trip->total_seats > 0
                ? round((($trip->total_seats - $trip->available_seats) / $trip->total_seats) * 100, 2)
                : 0,
            'total_revenue' => $trip->bookings->where('status', 'confirmed')->sum('total_amount'),
            'confirmed_bookings' => $trip->bookings->where('status', 'confirmed')->count(),
            'pending_bookings' => $trip->bookings->where('status', 'pending')->count(),
            'cancelled_bookings' => $trip->bookings->where('status', 'cancelled')->count(),
        ];

        return Inertia::render('Admin/Trips/Show', [
            'trip' => $trip,
            'stats' => $stats
        ]);
    }

    /**
     * Show trip analytics
     */
    public function analytics(Request $request)
    {
        $dateFrom = $request->get('date_from', now()->subDays(30)->format('Y-m-d'));
        $dateTo = $request->get('date_to', now()->format('Y-m-d'));

        // Overall statistics
        $stats = [
            'total_trips' => Trip::whereBetween('departure_date', [$dateFrom, $dateTo])->count(),
            'active_trips' => Trip::whereBetween('departure_date', [$dateFrom, $dateTo])
                ->where('status', 'active')->count(),
            'completed_trips' => Trip::whereBetween('departure_date', [$dateFrom, $dateTo])
                ->where('status', 'completed')->count(),
            'total_revenue' => Booking::whereHas('trip', function($query) use ($dateFrom, $dateTo) {
                $query->whereBetween('departure_date', [$dateFrom, $dateTo]);
            })->where('status', 'confirmed')->sum('total_amount'),
            'total_bookings' => Booking::whereHas('trip', function($query) use ($dateFrom, $dateTo) {
                $query->whereBetween('departure_date', [$dateFrom, $dateTo]);
            })->count(),
        ];

        // Revenue by company
        $revenueByCompany = DB::table('trips')
            ->join('companies', 'trips.company_id', '=', 'companies.id')
            ->join('bookings', 'trips.id', '=', 'bookings.trip_id')
            ->whereBetween('trips.departure_date', [$dateFrom, $dateTo])
            ->where('bookings.status', 'confirmed')
            ->select('companies.name', DB::raw('SUM(bookings.total_amount) as revenue'))
            ->groupBy('companies.id', 'companies.name')
            ->orderBy('revenue', 'desc')
            ->get();

        // Trips by route
        $tripsByRoute = DB::table('trips')
            ->join('routes', 'trips.route_id', '=', 'routes.id')
            ->whereBetween('trips.departure_date', [$dateFrom, $dateTo])
            ->select(
                'routes.origin',
                'routes.destination',
                DB::raw('COUNT(trips.id) as trip_count'),
                DB::raw('AVG(trips.base_price) as avg_price')
            )
            ->groupBy('routes.id', 'routes.origin', 'routes.destination')
            ->orderBy('trip_count', 'desc')
            ->get();

        // Daily revenue trend
        $dailyRevenue = DB::table('trips')
            ->join('bookings', 'trips.id', '=', 'bookings.trip_id')
            ->whereBetween('trips.departure_date', [$dateFrom, $dateTo])
            ->where('bookings.status', 'confirmed')
            ->select(
                'trips.departure_date',
                DB::raw('SUM(bookings.total_amount) as revenue'),
                DB::raw('COUNT(bookings.id) as booking_count')
            )
            ->groupBy('trips.departure_date')
            ->orderBy('trips.departure_date')
            ->get();

        return Inertia::render('Admin/Trips/Analytics', [
            'stats' => $stats,
            'revenueByCompany' => $revenueByCompany,
            'tripsByRoute' => $tripsByRoute,
            'dailyRevenue' => $dailyRevenue,
            'filters' => [
                'date_from' => $dateFrom,
                'date_to' => $dateTo
            ]
        ]);
    }

    /**
     * Update trip status
     */
    public function updateStatus(Request $request, Trip $trip)
    {
        $request->validate([
            'status' => 'required|in:active,inactive,completed,cancelled'
        ]);

        $trip->update([
            'status' => $request->status,
            'updated_by' => auth()->id()
        ]);

        return redirect()->back()->with('success', 'وضعیت سفر با موفقیت به‌روزرسانی شد.');
    }

    /**
     * Get trip statistics for dashboard
     */
    public function getStats()
    {
        $today = now()->format('Y-m-d');
        $thisMonth = now()->format('Y-m');

        return response()->json([
            'today_trips' => Trip::where('departure_date', $today)->count(),
            'this_month_trips' => Trip::where('departure_date', 'like', $thisMonth . '%')->count(),
            'active_trips' => Trip::where('status', 'active')->count(),
            'total_revenue' => Booking::where('status', 'confirmed')->sum('total_amount'),
        ]);
    }
}

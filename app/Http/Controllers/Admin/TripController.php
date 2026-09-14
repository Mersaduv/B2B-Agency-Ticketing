<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Excel\TripExcelExportService;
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
    public function __construct(
        private readonly TripExcelExportService $tripExcelExportService
    ) {
    }

    /**
     * Apply common trip list filters.
     */
    private function applyTripFilters(Request $request, $query)
    {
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
            $query->where(function ($q) use ($search) {
                $q->where('trip_code', 'like', "%{$search}%")
                    ->orWhereHas('company', function ($company) use ($search) {
                        $company->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('route.originCity', function ($city) use ($search) {
                        $city->where('name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('route.destinationCity', function ($city) use ($search) {
                        $city->where('name', 'like', "%{$search}%");
                    });
            });
        }

        return $query;
    }

    /**
     * Display a listing of trips
     */
    public function index(Request $request)
    {
        $baseQuery = Trip::query();
        $this->applyTripFilters($request, $baseQuery);

        $stats = [
            'total' => (clone $baseQuery)->count(),
            'active' => (clone $baseQuery)->where('trips.status', 'active')->count(),
            'completed' => (clone $baseQuery)->where('trips.status', 'completed')->count(),
            'cancelled' => (clone $baseQuery)->where('trips.status', 'cancelled')->count(),
        ];

        $trips = (clone $baseQuery)->with(['route.originCity', 'route.destinationCity', 'company', 'vehicle', 'bookings'])
            ->orderBy('departure_date', 'desc')
            ->orderBy('departure_time', 'desc')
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
        $routes = Route::with(['originCity', 'destinationCity'])
            ->orderBy('id')
            ->get(['id', 'origin_city_id', 'destination_city_id']);

        return Inertia::render('Admin/Trips/Index', [
            'trips' => $trips,
            'stats' => $stats,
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
            'route.originCity',
            'route.destinationCity',
            'company',
            'vehicle',
            'bookings.seat',
            'bookings.passengers',
            'tripSeats',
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
            ->leftJoin('cities as origin_cities', 'routes.origin_city_id', '=', 'origin_cities.id')
            ->leftJoin('cities as dest_cities', 'routes.destination_city_id', '=', 'dest_cities.id')
            ->whereBetween('trips.departure_date', [$dateFrom, $dateTo])
            ->select(
                'origin_cities.name as origin',
                'dest_cities.name as destination',
                DB::raw('COUNT(trips.id) as trip_count'),
                DB::raw('AVG(trips.base_price) as avg_price')
            )
            ->groupBy('routes.id', 'origin_cities.name', 'dest_cities.name')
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
     * Export trips list to Excel
     */
    public function export(Request $request)
    {
        return $this->tripExcelExportService->exportTripsList($request);
    }

    /**
     * Export trip analytics to Excel
     */
    public function exportAnalytics(Request $request)
    {
        return $this->tripExcelExportService->exportAnalytics($request);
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

<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Route;
use App\Models\Trip;
use App\Models\Vehicle;
use App\Support\DashboardMetrics;
use App\Support\FinanceMetrics;
use App\Support\PageLoadPolicy;
use App\Support\TransportDbRoutines;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        $company = $user->company;
        $companyId = $user->company_id;
        $today = today()->toDateString();

        $upcomingTripsQuery = Trip::query()
            ->where('company_id', $companyId)
            ->whereDate('departure_date', '>=', $today)
            ->where('trips.status', '!=', 'cancelled');

        $capacityRow = (clone $upcomingTripsQuery)
            ->selectRaw('COALESCE(SUM(total_seats), 0) as capacity, COALESCE(SUM(GREATEST(total_seats - available_seats, 0)), 0) as occupied')
            ->first();
        $capacity = (int) ($capacityRow->capacity ?? 0);
        $paidSeats = (int) ($capacityRow->occupied ?? 0);
        $occupancyRate = $capacity > 0 ? round(($paidSeats / $capacity) * 100, 1) : 0;

        $summaryToday = TransportDbRoutines::bookingSummary($companyId, $today, $today);

        $upcomingTrips = Trip::query()
            ->select([
                'id', 'route_id', 'vehicle_id', 'departure_date', 'departure_time',
                'total_seats', 'available_seats', 'status', 'company_id',
            ])
            ->with([
                'route:id,origin_city_id,destination_city_id',
                'route.originCity:id,name',
                'route.destinationCity:id,name',
                'vehicle:id,bus_number,bus_type',
            ])
            ->where('company_id', $companyId)
            ->whereDate('departure_date', '>=', $today)
            ->where('trips.status', '!=', 'cancelled')
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->limit(PageLoadPolicy::DASHBOARD_LIST_LIMIT)
            ->get()
            ->map(function ($trip) {
                $total = (int) ($trip->total_seats ?: 0);
                $sold = max(0, $total - (int) ($trip->available_seats ?: 0));

                return [
                    'id' => $trip->id,
                    'origin' => $trip->route?->originCity?->name,
                    'destination' => $trip->route?->destinationCity?->name,
                    'departure_date' => $trip->departure_date,
                    'departure_time' => $trip->departure_time,
                    'vehicle' => $trip->vehicle?->bus_number ?? $trip->vehicle?->bus_type,
                    'occupancy' => $total > 0 ? round($sold / $total * 100, 1) : 0,
                    'sold' => $sold,
                    'total' => $total,
                ];
            });

        return Inertia::render('Transport/Dashboard', [
            'company' => [
                'id' => $company?->id,
                'name' => $company?->name,
                'verification_status' => $company?->verification_status,
            ],
            // Instant shell: only cheap aggregates for first paint.
            'stats' => [
                'activeTrips' => (clone $upcomingTripsQuery)->count(),
                'occupancyRate' => $occupancyRate,
                'capacity' => $capacity,
                'paidSeats' => $paidSeats,
                'todayRevenue' => $summaryToday['gross_revenue'],
                'todayTickets' => $summaryToday['tickets'],
                'totalTickets' => null,
                'revenue30' => null,
                'commission30' => null,
                'vehicles' => Vehicle::where('company_id', $companyId)->count(),
            ],
            'upcomingTrips' => $upcomingTrips,
            // Heavy charts/rankings load in a second partial request.
            'charts' => Inertia::defer(fn () => $this->buildCharts($companyId), 'charts'),
            'statsExtra' => Inertia::defer(fn () => $this->buildStatsExtra($companyId), 'charts'),
        ]);
    }

    private function buildStatsExtra(int $companyId): array
    {
        $from30 = today()->subDays(29)->toDateString();
        $to = today()->toDateString();
        $summary30 = TransportDbRoutines::bookingSummary($companyId, $from30, $to);
        $summaryAll = TransportDbRoutines::bookingSummary($companyId);

        return [
            'totalTickets' => $summaryAll['tickets'],
            'revenue30' => $summary30['gross_revenue'],
            'commission30' => $summary30['agency_commission'],
        ];
    }

    private function buildCharts(int $companyId): array
    {
        $from14 = today()->subDays(13)->toDateString();
        $from30 = today()->subDays(29)->toDateString();
        $today = today()->toDateString();

        $dailyPaid = collect(TransportDbRoutines::dailyRevenue($companyId, $from14, $today))
            ->map(fn (array $row) => [
                'date' => $row['date'],
                'amount' => $row['amount'],
                'count' => $row['count'] ?? $row['tickets'],
            ])
            ->all();

        $topAgencies = collect(TransportDbRoutines::agencyPerformance($companyId, $from30, $today))
            ->take(6)
            ->map(fn (array $row) => [
                'name' => $row['name'],
                'tickets' => $row['tickets'],
                'revenue' => $row['revenue'],
            ])
            ->values();

        $companyBookings = FinanceMetrics::companyBookings($companyId);

        $topRouteRows = FinanceMetrics::paidScope(clone $companyBookings)
            ->join('trips', 'trips.id', '=', 'bookings.trip_id')
            ->select('trips.route_id', DB::raw('COUNT(bookings.id) as tickets'), DB::raw('SUM(bookings.final_amount) as revenue'))
            ->whereDate('bookings.booking_date', '>=', $from30)
            ->groupBy('trips.route_id')
            ->orderByDesc('revenue')
            ->limit(6)
            ->get();

        $routes = Route::query()
            ->with(['originCity:id,name', 'destinationCity:id,name'])
            ->whereIn('id', $topRouteRows->pluck('route_id')->filter()->all())
            ->get()
            ->keyBy('id');

        $topRoutes = $topRouteRows->map(function ($row) use ($routes) {
            $route = $routes->get($row->route_id);

            return [
                'name' => ($route?->originCity?->name ?? '—').' → '.($route?->destinationCity?->name ?? '—'),
                'tickets' => (int) $row->tickets,
                'revenue' => (float) $row->revenue,
            ];
        });

        $seatCounts = TransportDbRoutines::upcomingSeatStatusCounts($companyId, $today);

        return [
            'dailyPaid' => $dailyPaid,
            'seatPie' => DashboardMetrics::pie([
                'paid' => 'فروخته',
                'booked' => 'صادرنشده',
                'hold' => 'رزرو موقت',
                'blocked' => 'مسدود',
                'free' => 'آزاد',
            ], $seatCounts),
            'topAgencies' => $topAgencies,
            'topRoutes' => $topRoutes,
        ];
    }
}

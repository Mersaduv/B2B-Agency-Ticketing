<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Driver;
use App\Models\Trip;
use App\Services\Excel\RtlExcelExporter;
use App\Support\AfghanDateFormatter;
use App\Support\FinanceMetrics;
use App\Support\PageLoadPolicy;
use App\Support\TransportDbRoutines;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ReportController extends Controller
{
    public function occupancy(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->toDateString());
        $dateTo = $request->input('date_to', today()->addDays(7)->toDateString());

        $base = Trip::query()
            ->where('company_id', $companyId)
            ->where('status', '!=', 'cancelled')
            ->whereDate('departure_date', '>=', $dateFrom)
            ->whereDate('departure_date', '<=', $dateTo);

        $agg = (clone $base)
            ->selectRaw('COUNT(*) as total_trips, COALESCE(SUM(total_seats), 0) as total_capacity, COALESCE(SUM(GREATEST(total_seats - COALESCE(available_seats, 0), 0)), 0) as occupied')
            ->first();
        $totalCapacity = (int) ($agg->total_capacity ?? 0);
        $occupied = (int) ($agg->occupied ?? 0);

        $stats = [
            'avg_occupancy' => $totalCapacity > 0 ? round(($occupied / $totalCapacity) * 100, 1) : 0,
            'total_trips' => (int) ($agg->total_trips ?? 0),
            'total_capacity' => $totalCapacity,
            'total_booked' => $occupied,
            'total_blocked' => (int) DB::table('trip_seats')
                ->join('trips', 'trips.id', '=', 'trip_seats.trip_id')
                ->where('trips.company_id', $companyId)
                ->where('trips.status', '!=', 'cancelled')
                ->whereDate('trips.departure_date', '>=', $dateFrom)
                ->whereDate('trips.departure_date', '<=', $dateTo)
                ->where('trip_seats.status', 'blocked')
                ->count(),
        ];

        $paginator = (clone $base)
            ->select([
                'id',
                'route_id',
                'driver_id',
                'vehicle_id',
                'departure_date',
                'departure_time',
                'status',
                'total_seats',
                'available_seats',
                'bus_number',
            ])
            ->with([
                'route:id,origin_city_id,destination_city_id',
                'route.originCity:id,name',
                'route.destinationCity:id,name',
                'driver:id,name',
                'vehicle:id,bus_number,bus_type',
            ])
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->paginate(PageLoadPolicy::LIST_PAGE_SIZE)
            ->withQueryString();

        $seatRows = collect();
        if ($paginator->count() > 0) {
            $seatRows = DB::table('trip_seats')
                ->selectRaw('trip_id, status, COUNT(*) as c')
                ->whereIn('trip_id', collect($paginator->items())->pluck('id'))
                ->whereIn('status', ['hold', 'booked', 'paid', 'blocked'])
                ->groupBy('trip_id', 'status')
                ->get()
                ->groupBy('trip_id');
        }

        $paginator->setCollection(
            $paginator->getCollection()->map(function ($trip) use ($seatRows) {
                $counts = [
                    'hold' => 0,
                    'booked' => 0,
                    'paid' => 0,
                    'blocked' => 0,
                ];
                foreach ($seatRows->get($trip->id, collect()) as $row) {
                    $counts[$row->status] = (int) $row->c;
                }

                $total = (int) ($trip->total_seats ?: 0);
                $sold = $counts['paid'];
                $hold = $counts['hold'];
                $blocked = $counts['blocked'];
                $pending = $counts['booked'];
                $free = $trip->available_seats !== null
                    ? max((int) $trip->available_seats, 0)
                    : max($total - $sold - $hold - $blocked - $pending, 0);

                return [
                    'id' => $trip->id,
                    'route' => [
                        'origin' => $trip->route?->originCity?->name,
                        'destination' => $trip->route?->destinationCity?->name,
                    ],
                    'departure_date' => $trip->departure_date,
                    'departure_time' => $trip->departure_time,
                    'status' => $trip->status,
                    'driver' => $trip->driver?->name,
                    'vehicle' => $trip->vehicle?->bus_number ?? $trip->bus_number ?? $trip->vehicle?->bus_type,
                    'total_seats' => $total,
                    'free_seats' => $free,
                    'sold_seats' => $sold,
                    'hold_seats' => $hold,
                    'pending_seats' => $pending,
                    'blocked_seats' => $blocked,
                    'booked_seats' => $sold,
                    'occupancy' => $total > 0 ? round((($total - $free) / $total) * 100, 1) : 0,
                ];
            })
        );

        return Inertia::render('Transport/Reports/Occupancy', [
            'trips' => $paginator,
            'stats' => $stats,
            'filters' => ['date_from' => $dateFrom, 'date_to' => $dateTo],
        ]);
    }

    public function revenue(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->subDays(13)->toDateString());
        $dateTo = $request->input('date_to', today()->toDateString());

        $summary = TransportDbRoutines::bookingSummary($companyId, $dateFrom, $dateTo);
        $daily = TransportDbRoutines::dailyRevenue($companyId, $dateFrom, $dateTo);

        $stats = [
            'total_revenue' => $summary['gross_revenue'],
            'agency_commission' => $summary['agency_commission'],
            'company_share' => $summary['company_share'],
            'refund_amount' => $summary['refund_amount'],
            'transport_net' => $summary['transport_net'],
            'total_bookings' => $summary['tickets'],
            'avg_daily' => count($daily) > 0 ? collect($daily)->avg('amount') : 0,
        ];

        return Inertia::render('Transport/Reports/Revenue', [
            'daily' => $daily,
            'stats' => $stats,
            'summary' => $summary,
            'filters' => ['date_from' => $dateFrom, 'date_to' => $dateTo],
        ]);
    }

    public function driverPerformance(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->subDays(30)->toDateString());
        $dateTo = $request->input('date_to', today()->toDateString());

        $tripStats = Trip::query()
            ->select(
                'driver_id',
                DB::raw('COUNT(*) as trips_count'),
                DB::raw("SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_trips"),
                DB::raw("SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled_trips")
            )
            ->where('company_id', $companyId)
            ->whereNotNull('driver_id')
            ->where('status', '!=', 'cancelled')
            ->whereDate('departure_date', '>=', $dateFrom)
            ->whereDate('departure_date', '<=', $dateTo)
            ->groupBy('driver_id')
            ->get()
            ->keyBy('driver_id');

        $bookingStats = Booking::query()
            ->join('trips', 'trips.id', '=', 'bookings.trip_id')
            ->where('trips.company_id', $companyId)
            ->whereNotNull('trips.driver_id')
            ->where('trips.status', '!=', 'cancelled')
            ->whereDate('trips.departure_date', '>=', $dateFrom)
            ->whereDate('trips.departure_date', '<=', $dateTo)
            ->where('bookings.payment_status', 'completed')
            ->whereIn('bookings.status', ['confirmed', 'completed'])
            ->select(
                'trips.driver_id',
                DB::raw('COUNT(*) as tickets_sold'),
                DB::raw('COALESCE(SUM(bookings.final_amount), 0) as revenue')
            )
            ->groupBy('trips.driver_id')
            ->get()
            ->keyBy('driver_id');

        $drivers = Driver::where('company_id', $companyId)
            ->get()
            ->map(function ($driver) use ($tripStats, $bookingStats) {
                $trips = $tripStats->get($driver->id);
                $bookings = $bookingStats->get($driver->id);

                return [
                    'id' => $driver->id,
                    'name' => $driver->name,
                    'phone' => $driver->phone,
                    'status' => $driver->status,
                    'experience_years' => $driver->experience_years,
                    'trips_count' => (int) ($trips->trips_count ?? 0),
                    'completed_trips' => (int) ($trips->completed_trips ?? 0),
                    'cancelled_trips' => (int) ($trips->cancelled_trips ?? 0),
                    'tickets_sold' => (int) ($bookings->tickets_sold ?? 0),
                    'revenue' => (float) ($bookings->revenue ?? 0),
                ];
            })
            ->sortByDesc('revenue')
            ->values();

        $stats = [
            'total_drivers' => $drivers->count(),
            'active_drivers' => $drivers->where('status', 'active')->count(),
            'total_revenue' => $drivers->sum('revenue'),
            'total_trips' => $drivers->sum('trips_count'),
        ];

        return Inertia::render('Transport/Reports/DriverPerformance', [
            'drivers' => $drivers,
            'stats' => $stats,
            'filters' => ['date_from' => $dateFrom, 'date_to' => $dateTo],
        ]);
    }

    public function agencies(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->subDays(30)->toDateString());
        $dateTo = $request->input('date_to', today()->toDateString());
        $perPage = PageLoadPolicy::LIST_PAGE_SIZE;
        $page = max(1, (int) $request->input('page', 1));

        $all = collect(TransportDbRoutines::agencyPerformance($companyId, $dateFrom, $dateTo));
        $summary = TransportDbRoutines::bookingSummary($companyId, $dateFrom, $dateTo);
        $slice = $all->slice(($page - 1) * $perPage, $perPage)->values();

        $paginator = new \Illuminate\Pagination\LengthAwarePaginator(
            $slice,
            $all->count(),
            $perPage,
            $page,
            ['path' => $request->url(), 'query' => $request->query()]
        );

        return Inertia::render('Transport/Reports/Agencies', [
            'agencies' => $paginator,
            'filters' => ['date_from' => $dateFrom, 'date_to' => $dateTo],
            'stats' => [
                'agencies' => $all->count(),
                'revenue' => $summary['gross_revenue'],
                'commission' => $summary['agency_commission'],
                'refunds' => $summary['refund_amount'],
            ],
        ]);
    }

    public function routes(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->subDays(30)->toDateString());
        $dateTo = $request->input('date_to', today()->toDateString());

        $routes = Booking::query()
            ->select(
                'trips.route_id',
                DB::raw('COUNT(bookings.id) as tickets'),
                DB::raw("SUM(CASE WHEN bookings.payment_status = 'completed' AND bookings.status IN ('confirmed','completed') THEN bookings.final_amount ELSE 0 END) as revenue")
            )
            ->join('trips', 'trips.id', '=', 'bookings.trip_id')
            ->where('trips.company_id', $companyId)
            ->whereDate('bookings.booking_date', '>=', $dateFrom)
            ->whereDate('bookings.booking_date', '<=', $dateTo)
            ->groupBy('trips.route_id')
            ->orderByDesc('revenue')
            ->get()
            ->map(function ($row) {
                $route = \App\Models\Route::with(['originCity', 'destinationCity'])->find($row->route_id);

                return [
                    'id' => $row->route_id,
                    'origin' => $route?->originCity?->name ?? '—',
                    'destination' => $route?->destinationCity?->name ?? '—',
                    'tickets' => (int) $row->tickets,
                    'revenue' => (float) $row->revenue,
                ];
            });

        return Inertia::render('Transport/Reports/Routes', [
            'routes' => $routes,
            'filters' => ['date_from' => $dateFrom, 'date_to' => $dateTo],
        ]);
    }

    public function export(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->subDays(13)->toDateString());
        $dateTo = $request->input('date_to', today()->toDateString());

        $bookings = Booking::with(['trip.route.originCity', 'trip.route.destinationCity', 'agency'])
            ->whereHas('trip', fn ($q) => $q->where('company_id', $companyId))
            ->whereDate('booking_date', '>=', $dateFrom)
            ->whereDate('booking_date', '<=', $dateTo)
            ->where('payment_status', 'completed')
            ->whereIn('status', ['confirmed', 'completed'])
            ->orderByDesc('booking_date')
            ->limit(3000)
            ->get();

        $headers = ['PNR', 'مسافر', 'آژانس', 'مبدا', 'مقصد', 'تاریخ سفر', 'مبلغ', 'وضعیت', 'تاریخ رزرو'];
        $rows = $bookings->map(fn ($b) => [
            $b->pnr_code ?? '—',
            $b->passenger_name ?? '—',
            $b->agency?->name ?? '—',
            $b->trip?->route?->originCity?->name ?? '—',
            $b->trip?->route?->destinationCity?->name ?? '—',
            AfghanDateFormatter::formatDate($b->trip?->departure_date),
            AfghanDateFormatter::formatCurrency($b->final_amount ?? 0),
            $b->status,
            AfghanDateFormatter::formatDateTime($b->booking_date ?? $b->created_at),
        ])->all();

        $title = 'گزارش فروش شرکت — '.AfghanDateFormatter::formatDateTime(now());

        return (new RtlExcelExporter())
            ->addSheet($title, $headers, $rows, [14, 20, 18, 14, 14, 16, 16, 12, 20])
            ->streamResponse('transport-sales-'.now()->format('Y-m-d').'.xlsx');
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Agency;
use App\Models\Booking;
use App\Models\Company;
use App\Models\Trip;
use App\Support\MetricsDbRoutines;
use App\Support\PageLoadPolicy;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $dateFrom = $request->input('date_from', today()->subDays(13)->toDateString());
        $dateTo = $request->input('date_to', today()->toDateString());
        $today = today()->toDateString();

        $summary = MetricsDbRoutines::platformBookingSummary($dateFrom, $dateTo);
        $summaryToday = MetricsDbRoutines::platformBookingSummary($today, $today);
        $statusBreakdown = MetricsDbRoutines::platformBookingStatusCounts($dateFrom, $dateTo);

        $stats = [
            'total_bookings' => $summary['total_bookings'],
            'confirmed_bookings' => $summary['confirmed_tickets'],
            'cancelled_bookings' => $summary['cancelled_tickets'],
            'completed_bookings' => $summary['completed_tickets'],
            'total_revenue' => $summary['gross_revenue'],
            'today_bookings' => $summaryToday['total_bookings'],
            'active_agencies' => Agency::where('status', 'approved')->count(),
            'active_companies' => Company::where('is_active', true)->count(),
            'total_trips' => Trip::count(),
        ];

        $dailyRevenue = collect(MetricsDbRoutines::platformDailyRevenue($dateFrom, $dateTo))
            ->map(fn ($row) => [
                'date' => $row['date'],
                'amount' => $row['amount'],
                'count' => $row['tickets'],
            ])->all();

        $topAgencies = MetricsDbRoutines::platformTopAgencies($dateFrom, $dateTo, 8);

        $recentBookings = Booking::query()
            ->select([
                'id', 'pnr_code', 'passenger_name', 'agency_id', 'trip_id',
                'final_amount', 'status', 'booking_date',
            ])
            ->with([
                'agency:id,name',
                'trip:id,route_id',
                'trip.route:id,origin_city_id,destination_city_id',
                'trip.route.originCity:id,name',
                'trip.route.destinationCity:id,name',
            ])
            ->whereDate('booking_date', '>=', $dateFrom)
            ->whereDate('booking_date', '<=', $dateTo)
            ->latest('booking_date')
            ->paginate(PageLoadPolicy::LIST_PAGE_SIZE)
            ->withQueryString()
            ->through(fn ($b) => [
                'id' => $b->id,
                'pnr_code' => $b->pnr_code,
                'passenger_name' => $b->passenger_name,
                'agency_name' => $b->agency?->name,
                'route' => ($b->trip?->route?->originCity?->name ?? '—').' ← '.($b->trip?->route?->destinationCity?->name ?? '—'),
                'final_amount' => (float) $b->final_amount,
                'status' => $b->status,
                'booking_date' => $b->booking_date?->toIso8601String(),
            ]);

        return Inertia::render('Admin/Reports/Index', [
            'stats' => $stats,
            'dailyRevenue' => $dailyRevenue,
            'topAgencies' => $topAgencies,
            'statusBreakdown' => $statusBreakdown,
            'recentBookings' => $recentBookings,
            'filters' => [
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
            ],
        ]);
    }
}

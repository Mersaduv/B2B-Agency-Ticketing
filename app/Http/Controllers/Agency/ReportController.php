<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Support\FinanceMetrics;
use App\Support\MetricsDbRoutines;
use App\Support\PageLoadPolicy;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $agencyId = Auth::user()->agency_id;
        $dateFrom = $request->input('date_from', today()->subDays(13)->toDateString());
        $dateTo = $request->input('date_to', today()->toDateString());
        $today = today()->toDateString();

        $summary = MetricsDbRoutines::agencyBookingSummary($agencyId, $dateFrom, $dateTo);
        $summaryToday = MetricsDbRoutines::agencyBookingSummary($agencyId, $today, $today);
        $statusBreakdown = MetricsDbRoutines::agencyBookingStatusCounts($agencyId, $dateFrom, $dateTo);

        $stats = [
            'total' => $summary['total_bookings'],
            'confirmed' => $summary['confirmed_tickets'],
            'cancelled' => $summary['cancelled_tickets'],
            'completed' => $summary['completed_tickets'],
            'pending' => $summary['pending_tickets'],
            'revenue' => $summary['gross_revenue'],
            'commission' => $summary['agency_commission'],
            'refunds' => $summary['refund_amount'],
            'today' => $summaryToday['total_bookings'],
        ];

        $dailyRevenue = collect(MetricsDbRoutines::agencyDailyRevenue($agencyId, $dateFrom, $dateTo))
            ->map(fn ($row) => [
                'date' => $row['date'],
                'amount' => $row['amount'],
                'commission' => $row['commission'],
                'count' => $row['tickets'],
            ])->all();

        $recent = Booking::query()
            ->select([
                'id', 'pnr_code', 'pnr', 'passenger_name', 'status', 'payment_status',
                'final_amount', 'agency_commission', 'trip_id', 'booking_date', 'created_at',
            ])
            ->with([
                'trip:id,route_id',
                'trip.route:id,origin_city_id,destination_city_id',
                'trip.route.originCity:id,name',
                'trip.route.destinationCity:id,name',
            ])
            ->where('agency_id', $agencyId)
            ->whereDate('booking_date', '>=', $dateFrom)
            ->whereDate('booking_date', '<=', $dateTo)
            ->latest('booking_date')
            ->paginate(PageLoadPolicy::LIST_PAGE_SIZE)
            ->withQueryString();

        $reconciliation = Auth::user()->agency
            ? FinanceMetrics::walletReconciliation(Auth::user()->agency)
            : null;

        return Inertia::render('Agency/Reports/Index', [
            'stats' => $stats,
            'summary' => $summary,
            'recent' => $recent,
            'dailyRevenue' => $dailyRevenue,
            'statusBreakdown' => $statusBreakdown,
            'reconciliation' => $reconciliation,
            'filters' => [
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
            ],
        ]);
    }
}

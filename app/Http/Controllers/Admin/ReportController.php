<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Agency;
use App\Models\Booking;
use App\Models\Company;
use App\Models\Trip;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $dateFrom = $request->input('date_from', today()->subDays(13)->toDateString());
        $dateTo = $request->input('date_to', today()->toDateString());

        $bookingQuery = Booking::query()
            ->whereDate('booking_date', '>=', $dateFrom)
            ->whereDate('booking_date', '<=', $dateTo);

        $stats = [
            'total_bookings' => (clone $bookingQuery)->count(),
            'confirmed_bookings' => (clone $bookingQuery)->where('status', 'confirmed')->count(),
            'cancelled_bookings' => (clone $bookingQuery)->where('status', 'cancelled')->count(),
            'completed_bookings' => (clone $bookingQuery)->where('status', 'completed')->count(),
            'total_revenue' => (clone $bookingQuery)->where('status', '!=', 'cancelled')->sum('final_amount'),
            'today_bookings' => Booking::whereDate('booking_date', today())->count(),
            'active_agencies' => Agency::where('status', 'approved')->count(),
            'active_companies' => Company::where('is_active', true)->count(),
            'total_trips' => Trip::count(),
        ];

        $dailyRevenue = [];
        $start = \Carbon\Carbon::parse($dateFrom);
        $end = \Carbon\Carbon::parse($dateTo);
        for ($date = $start->copy(); $date->lte($end); $date->addDay()) {
            $amount = Booking::whereDate('booking_date', $date)
                ->where('status', '!=', 'cancelled')
                ->sum('final_amount');
            $dailyRevenue[] = [
                'date' => $date->toDateString(),
                'amount' => (float) $amount,
                'count' => Booking::whereDate('booking_date', $date)->count(),
            ];
        }

        $topAgencies = Booking::query()
            ->select('agency_id', DB::raw('COUNT(*) as bookings_count'), DB::raw('SUM(final_amount) as revenue'))
            ->where('status', '!=', 'cancelled')
            ->whereDate('booking_date', '>=', $dateFrom)
            ->whereDate('booking_date', '<=', $dateTo)
            ->groupBy('agency_id')
            ->orderByDesc('revenue')
            ->limit(8)
            ->with('agency:id,name,city')
            ->get()
            ->map(fn ($row) => [
                'id' => $row->agency_id,
                'name' => $row->agency?->name ?? 'نامشخص',
                'city' => $row->agency?->city ?? '—',
                'bookings_count' => (int) $row->bookings_count,
                'revenue' => (float) $row->revenue,
            ]);

        $statusBreakdown = Booking::query()
            ->select('status', DB::raw('COUNT(*) as count'))
            ->whereDate('booking_date', '>=', $dateFrom)
            ->whereDate('booking_date', '<=', $dateTo)
            ->groupBy('status')
            ->pluck('count', 'status');

        $recentBookings = Booking::with(['agency:id,name', 'trip.route.originCity', 'trip.route.destinationCity'])
            ->whereDate('booking_date', '>=', $dateFrom)
            ->whereDate('booking_date', '<=', $dateTo)
            ->latest('booking_date')
            ->limit(15)
            ->get()
            ->map(fn ($b) => [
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

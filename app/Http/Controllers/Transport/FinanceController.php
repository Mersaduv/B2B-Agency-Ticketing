<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class FinanceController extends Controller
{
    public function salesDashboard()
    {
        $companyId = Auth::user()->company_id;

        $activeBookings = Booking::with(['agency', 'trip.route.originCity', 'trip.route.destinationCity'])
            ->whereHas('trip', fn ($q) => $q->where('company_id', $companyId))
            ->where('status', '!=', 'cancelled');

        $stats = [
            'tickets' => (clone $activeBookings)->count(),
            'revenue' => (float) (clone $activeBookings)->sum('final_amount'),
            'today_tickets' => (clone $activeBookings)->whereDate('created_at', today())->count(),
            'today_revenue' => (float) (clone $activeBookings)->whereDate('created_at', today())->sum('final_amount'),
            'week_revenue' => (float) (clone $activeBookings)
                ->whereDate('created_at', '>=', today()->subDays(6))
                ->sum('final_amount'),
            'cancelled' => Booking::whereHas('trip', fn ($q) => $q->where('company_id', $companyId))
                ->where('status', 'cancelled')
                ->count(),
        ];

        $dailyRevenue = [];
        for ($i = 13; $i >= 0; $i--) {
            $date = today()->subDays($i);
            $dayQuery = (clone $activeBookings)->whereDate('created_at', $date);
            $dailyRevenue[] = [
                'date' => $date->toDateString(),
                'amount' => (float) $dayQuery->sum('final_amount'),
                'count' => $dayQuery->count(),
            ];
        }

        $topAgencies = Booking::query()
            ->select('agency_id', DB::raw('COUNT(*) as tickets'), DB::raw('SUM(final_amount) as revenue'))
            ->whereHas('trip', fn ($q) => $q->where('company_id', $companyId))
            ->where('status', '!=', 'cancelled')
            ->groupBy('agency_id')
            ->orderByDesc('revenue')
            ->limit(5)
            ->get()
            ->load('agency')
            ->map(fn ($row) => [
                'name' => $row->agency?->name ?? '—',
                'tickets' => (int) $row->tickets,
                'revenue' => (float) $row->revenue,
            ]);

        $recentBookings = (clone $activeBookings)
            ->latest('created_at')
            ->limit(10)
            ->get()
            ->map(fn ($booking) => [
                'id' => $booking->id,
                'pnr' => $booking->pnr_code ?? $booking->pnr,
                'passenger' => $booking->passenger_name,
                'agency' => $booking->agency?->name,
                'route' => ($booking->trip?->route?->originCity?->name ?? '—')
                    .' → '
                    .($booking->trip?->route?->destinationCity?->name ?? '—'),
                'amount' => (float) $booking->final_amount,
                'created_at' => $booking->created_at?->toIso8601String(),
            ]);

        return Inertia::render('Transport/Finance/SalesDashboard', [
            'stats' => $stats,
            'dailyRevenue' => $dailyRevenue,
            'topAgencies' => $topAgencies,
            'recentBookings' => $recentBookings,
        ]);
    }

    public function payouts()
    {
        return $this->salesDashboard();
    }

    public function invoices()
    {
        return $this->salesDashboard();
    }

    public function refunds()
    {
        $companyId = Auth::user()->company_id;
        $refunds = Booking::whereHas('trip', fn ($q) => $q->where('company_id', $companyId))
            ->where('status', 'cancelled')
            ->latest()
            ->limit(50)
            ->get(['id', 'pnr_code', 'final_amount', 'cancelled_at', 'status']);

        return Inertia::render('Transport/Finance/Refunds', ['refunds' => $refunds]);
    }
}

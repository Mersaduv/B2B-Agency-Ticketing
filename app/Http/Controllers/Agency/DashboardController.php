<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Route;
use App\Models\TripSeat;
use App\Support\DashboardMetrics;
use App\Support\MetricsDbRoutines;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        $agency = $user->agency;
        $agencyId = $agency?->id;
        $today = today()->toDateString();
        $from30 = today()->subDays(29)->toDateString();

        $summaryToday = $agencyId
            ? MetricsDbRoutines::agencyBookingSummary($agencyId, $today, $today)
            : self::emptySummary();
        $summaryAll = $agencyId
            ? MetricsDbRoutines::agencyBookingSummary($agencyId)
            : self::emptySummary();

        $pendingAmount = $agencyId
            ? (float) Booking::query()->where('agency_id', $agencyId)->where('status', 'pending')->sum('final_amount')
            : 0;

        $openHolds = $agencyId
            ? TripSeat::query()
                ->where('held_by_agency_id', $agencyId)
                ->where('status', 'hold')
                ->whereNull('booking_id')
                ->count()
            : 0;

        $userCounts = $agency
            ? $agency->users()
                ->selectRaw('COUNT(*) as total_users')
                ->selectRaw("SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_users")
                ->first()
            : null;

        return Inertia::render('Agency/Dashboard', [
            'agency' => $agency ? [
                'id' => $agency->id,
                'name' => $agency->name,
                'kyc_status' => $agency->kyc_status,
            ] : null,
            'stats' => [
                'totalUsers' => (int) ($userCounts->total_users ?? 0),
                'activeUsers' => (int) ($userCounts->active_users ?? 0),
                'todayTickets' => $summaryToday['tickets'],
                'todayRevenue' => $summaryToday['gross_revenue'],
                'pendingTickets' => $summaryAll['pending_tickets'],
                'pendingAmount' => $pendingAmount,
                'walletBalance' => (float) ($agency?->wallet_balance ?? 0),
                'openHolds' => $openHolds,
                'totalTickets' => null,
                'revenue30' => null,
                'ledgerBalance' => null,
                'walletGap' => null,
            ],
            'statsExtra' => Inertia::defer(function () use ($agency, $agencyId, $from30, $today, $summaryAll) {
                $summary30 = $agencyId
                    ? MetricsDbRoutines::agencyBookingSummary($agencyId, $from30, $today)
                    : self::emptySummary();

                $credits = $agency
                    ? (float) $agency->walletTransactions()->where('type', 'credit')->where('status', 'completed')->sum('amount')
                    : 0;
                $debits = $agency
                    ? (float) $agency->walletTransactions()->where('type', 'debit')->where('status', 'completed')->sum('amount')
                    : 0;
                $ledger = round($credits - $debits, 2);
                $wallet = (float) ($agency?->wallet_balance ?? 0);

                return [
                    'totalTickets' => $summaryAll['tickets'],
                    'revenue30' => $summary30['gross_revenue'],
                    'ledgerBalance' => $ledger,
                    'walletGap' => round($wallet - $ledger, 2),
                ];
            }, 'charts'),
            'charts' => Inertia::defer(fn () => $this->buildCharts($agencyId), 'charts'),
        ]);
    }

    private function buildCharts(?int $agencyId): array
    {
        if (! $agencyId) {
            return [
                'dailyPaid' => [],
                'statusPie' => [],
                'topRoutes' => [],
            ];
        }

        $from14 = today()->subDays(13)->toDateString();
        $from30 = today()->subDays(29)->toDateString();
        $today = today()->toDateString();

        $dailyPaid = collect(MetricsDbRoutines::agencyDailyRevenue($agencyId, $from14, $today))
            ->map(fn (array $row) => [
                'date' => $row['date'],
                'amount' => $row['amount'],
                'count' => $row['tickets'],
            ])
            ->all();

        $statusPie = DashboardMetrics::pie([
            'confirmed' => 'تأییدشده',
            'pending' => 'در انتظار پرداخت',
            'cancelled' => 'لغوشده',
            'completed' => 'تکمیل‌شده',
        ], MetricsDbRoutines::agencyBookingStatusCounts($agencyId, $from30, $today));

        $topRouteRows = Booking::query()
            ->join('trips', 'trips.id', '=', 'bookings.trip_id')
            ->where('bookings.agency_id', $agencyId)
            ->where('bookings.payment_status', 'completed')
            ->whereIn('bookings.status', ['confirmed', 'completed'])
            ->whereDate('bookings.booking_date', '>=', $from30)
            ->select('trips.route_id', DB::raw('COUNT(bookings.id) as tickets'), DB::raw('SUM(bookings.final_amount) as revenue'))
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

        return [
            'dailyPaid' => $dailyPaid,
            'statusPie' => $statusPie,
            'topRoutes' => $topRoutes,
        ];
    }

    /**
     * @return array<string, float|int>
     */
    private static function emptySummary(): array
    {
        return [
            'tickets' => 0,
            'pending_tickets' => 0,
            'cancelled_tickets' => 0,
            'confirmed_tickets' => 0,
            'completed_tickets' => 0,
            'total_bookings' => 0,
            'gross_revenue' => 0.0,
            'agency_commission' => 0.0,
            'company_share' => 0.0,
            'refund_amount' => 0.0,
            'cancellation_fees' => 0.0,
            'transport_net' => 0.0,
            'settlement_net' => 0.0,
        ];
    }
}

<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\SettlementRun;
use App\Services\BookingService;
use App\Services\SettlementService;
use App\Support\FinanceMetrics;
use App\Support\TransportDbRoutines;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class FinanceController extends Controller
{
    public function salesDashboard()
    {
        $companyId = Auth::user()->company_id;
        $summary = TransportDbRoutines::bookingSummary($companyId);
        $today = today()->toDateString();
        $summaryToday = TransportDbRoutines::bookingSummary($companyId, $today, $today);
        $weekFrom = today()->subDays(6)->toDateString();
        $summaryWeek = TransportDbRoutines::bookingSummary($companyId, $weekFrom, $today);

        $allCompany = FinanceMetrics::companyBookings($companyId);
        $paid = FinanceMetrics::paidScope(clone $allCompany);

        $stats = [
            'tickets' => $summary['tickets'],
            'revenue' => $summary['gross_revenue'],
            'commission' => $summary['agency_commission'],
            'net' => $summary['company_share'],
            'transport_net' => $summary['transport_net'],
            'refund_amount' => $summary['refund_amount'],
            'cancellation_fees' => $summary['cancellation_fees'],
            'today_tickets' => $summaryToday['tickets'],
            'today_revenue' => $summaryToday['gross_revenue'],
            'week_revenue' => $summaryWeek['gross_revenue'],
            'pending' => $summary['pending_tickets'],
            'cancelled' => $summary['cancelled_tickets'],
            'unsettled_revenue' => (float) (clone $paid)->whereNull('settlement_run_id')->sum('final_amount'),
        ];

        $from14 = today()->subDays(13)->toDateString();
        $to14 = today()->toDateString();
        $dailyRevenue = collect(TransportDbRoutines::dailyRevenue($companyId, $from14, $to14))
            ->map(fn ($row) => [
                'date' => $row['date'],
                'amount' => $row['amount'],
                'count' => $row['tickets'],
            ])->all();

        $topAgencies = collect(TransportDbRoutines::agencyPerformance(
            $companyId,
            today()->subDays(30)->toDateString(),
            today()->toDateString()
        ))->take(5)->values()->all();

        $recentBookings = FinanceMetrics::paidScope(clone $allCompany)
            ->with(['agency', 'trip.route.originCity', 'trip.route.destinationCity'])
            ->latest('booking_date')
            ->limit(10)
            ->get()
            ->map(fn ($booking) => [
                'id' => $booking->id,
                'pnr' => $booking->pnr_code ?? $booking->pnr,
                'passenger' => $booking->passenger_name,
                'agency' => $booking->agency?->name,
                'route' => ($booking->trip?->route?->originCity?->name ?? '—')
                    .' ← '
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
        return $this->settlements(request());
    }

    public function invoices()
    {
        return $this->settlements(request());
    }

    public function settlements(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $from = $request->input('date_from', today()->startOfMonth()->toDateString());
        $to = $request->input('date_to', today()->endOfMonth()->toDateString());
        $service = app(SettlementService::class);
        $preview = $service->preview($companyId, $from, $to);
        $runs = SettlementRun::query()
            ->where('company_id', $companyId)
            ->with(['createdByUser:id,name', 'approvedByUser:id,name', 'paidByUser:id,name'])
            ->latest()
            ->limit(30)
            ->get();

        $monthPaid = FinanceMetrics::summarize(
            FinanceMetrics::companyBookings($companyId)
                ->whereDate('booking_date', '>=', $from)
                ->whereDate('booking_date', '<=', $to)
        );

        return Inertia::render('Transport/Finance/Settlements', [
            'preview' => array_merge($preview, [
                'period_from' => $from,
                'period_to' => $to,
                'formula' => 'خالص = ناخالص − کمیسیون آژانس − استرداد',
            ]),
            'monthSummary' => $monthPaid,
            'runs' => $runs,
            'filters' => ['date_from' => $from, 'date_to' => $to],
            'presets' => [
                'current_month' => [
                    'date_from' => today()->startOfMonth()->toDateString(),
                    'date_to' => today()->endOfMonth()->toDateString(),
                ],
                'previous_month' => [
                    'date_from' => today()->subMonthNoOverflow()->startOfMonth()->toDateString(),
                    'date_to' => today()->subMonthNoOverflow()->endOfMonth()->toDateString(),
                ],
                'last_30_days' => [
                    'date_from' => today()->subDays(29)->toDateString(),
                    'date_to' => today()->toDateString(),
                ],
            ],
        ]);
    }

    public function closeSettlement(Request $request)
    {
        $request->validate([
            'date_from' => 'required|date',
            'date_to' => 'required|date|after_or_equal:date_from',
            'notes' => 'nullable|string|max:1000',
        ]);

        try {
            $run = app(SettlementService::class)->close(
                Auth::user()->company_id,
                $request->date_from,
                $request->date_to,
                $request->notes
            );
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return redirect()
            ->route('transport.finance.settlements.show', $run->id)
            ->with('success', 'دوره تسویه بسته شد و برای تأیید ادمین آماده است.');
    }

    public function previewSettlement(Request $request)
    {
        $data = $request->validate([
            'date_from' => 'required|date',
            'date_to' => 'required|date|after_or_equal:date_from',
        ]);

        $companyId = Auth::user()->company_id;
        $service = app(SettlementService::class);
        $preview = $service->preview($companyId, $data['date_from'], $data['date_to']);
        $bookings = $service->previewBookings($companyId, $data['date_from'], $data['date_to'])
            ->map(fn (Booking $b) => [
                'id' => $b->id,
                'pnr' => $b->pnr_code ?: $b->pnr,
                'agency' => $b->agency?->name,
                'route' => ($b->trip?->route?->originCity?->name ?? '—')
                    .' → '
                    .($b->trip?->route?->destinationCity?->name ?? '—'),
                'status' => $b->status,
                'amount' => (float) $b->final_amount,
                'commission' => (float) $b->agency_commission,
                'refund' => (float) $b->refund_amount,
                'booking_date' => $b->booking_date?->toDateString(),
            ])
            ->values();

        return Inertia::render('Transport/Finance/SettlementShow', [
            'mode' => 'preview',
            'run' => null,
            'preview' => array_merge($preview, [
                'period_from' => $data['date_from'],
                'period_to' => $data['date_to'],
                'status' => 'draft',
                'formula' => 'خالص = ناخالص − کمیسیون آژانس − استرداد',
            ]),
            'bookings' => $bookings,
            'filters' => [
                'date_from' => $data['date_from'],
                'date_to' => $data['date_to'],
            ],
        ]);
    }

    public function showSettlement(int $id)
    {
        $run = SettlementRun::query()
            ->where('company_id', Auth::user()->company_id)
            ->with(['createdByUser:id,name', 'approvedByUser:id,name', 'paidByUser:id,name'])
            ->findOrFail($id);

        $bookings = app(SettlementService::class)->runBookings($run)->map(fn (Booking $b) => [
            'id' => $b->id,
            'pnr' => $b->pnr_code ?: $b->pnr,
            'agency' => $b->agency?->name,
            'route' => ($b->trip?->route?->originCity?->name ?? '—')
                .' → '
                .($b->trip?->route?->destinationCity?->name ?? '—'),
            'status' => $b->status,
            'amount' => (float) $b->final_amount,
            'commission' => (float) $b->agency_commission,
            'refund' => (float) $b->refund_amount,
            'booking_date' => $b->booking_date?->toDateString(),
        ]);

        return Inertia::render('Transport/Finance/SettlementShow', [
            'mode' => 'closed',
            'run' => $run,
            'preview' => null,
            'bookings' => $bookings,
            'filters' => [
                'date_from' => optional($run->period_from)->toDateString(),
                'date_to' => optional($run->period_to)->toDateString(),
            ],
        ]);
    }

    public function refunds(Request $request)
    {
        $companyId = Auth::user()->company_id;

        $query = Booking::query()
            ->with(['agency:id,name', 'trip.route.originCity', 'trip.route.destinationCity'])
            ->where(function ($q) use ($companyId) {
                $q->where('operator_id', $companyId)
                    ->orWhereHas('trip', fn ($t) => $t->where('company_id', $companyId));
            })
            ->where(function ($q) {
                $q->where('status', 'cancelled')
                    ->orWhere(function ($cancellable) {
                        $cancellable->whereIn('status', ['pending', 'confirmed']);
                    });
            });

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('pnr_code', 'like', "%{$search}%")
                    ->orWhere('passenger_name', 'like', "%{$search}%")
                    ->orWhere('passenger_phone', 'like', "%{$search}%");
            });
        }

        $view = $request->input('view', 'all');

        if ($view === 'cancellable') {
            $query->whereIn('status', ['pending', 'confirmed']);
        } elseif ($view === 'cancelled') {
            $query->where('status', 'cancelled');
        }
        // view=all → keep cancelled + cancellable from base query

        $refunds = $query->latest('cancelled_at')->latest('created_at')->paginate(25)->withQueryString()
            ->through(fn (Booking $b) => [
                'id' => $b->id,
                'pnr' => $b->pnr_code ?: $b->pnr,
                'passenger' => $b->passenger_name,
                'agency' => $b->agency?->name,
                'route' => ($b->trip?->route?->originCity?->name ?? '—')
                    .' → '
                    .($b->trip?->route?->destinationCity?->name ?? '—'),
                'final_amount' => (float) $b->final_amount,
                'refund_amount' => (float) $b->refund_amount,
                'cancellation_fee' => (float) $b->cancellation_fee,
                'status' => $b->status,
                'payment_status' => $b->payment_status,
                'cancelled_at' => $b->cancelled_at?->toIso8601String(),
                'cancellation_reason' => $b->cancellation_reason,
                'can_cancel' => $b->canBeCancelled(),
            ]);

        return Inertia::render('Transport/Finance/Refunds', [
            'refunds' => $refunds,
            'filters' => [
                'search' => $request->input('search'),
                'view' => $view,
            ],
            'stats' => [
                'cancelled' => Booking::query()
                    ->where(function ($q) use ($companyId) {
                        $q->where('operator_id', $companyId)
                            ->orWhereHas('trip', fn ($t) => $t->where('company_id', $companyId));
                    })
                    ->where('status', 'cancelled')
                    ->count(),
                'refund_total' => (float) FinanceMetrics::refundScope(
                    FinanceMetrics::companyBookings($companyId)
                )->sum('refund_amount'),
                'cancellation_fees' => (float) FinanceMetrics::refundScope(
                    FinanceMetrics::companyBookings($companyId)
                )->sum('cancellation_fee'),
            ],
        ]);
    }

    public function cancelBooking(Request $request, int $id, BookingService $bookingService)
    {
        $companyId = Auth::user()->company_id;
        $booking = Booking::query()
            ->whereKey($id)
            ->where(function ($q) use ($companyId) {
                $q->where('operator_id', $companyId)
                    ->orWhereHas('trip', fn ($t) => $t->where('company_id', $companyId));
            })
            ->firstOrFail();

        $data = $request->validate([
            'reason' => 'nullable|string|max:500',
        ]);

        try {
            $bookingService->cancelBooking($booking->id, $data['reason'] ?? 'لغو توسط شرکت حمل', Auth::id());
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'بلیت لغو شد.');
    }
}

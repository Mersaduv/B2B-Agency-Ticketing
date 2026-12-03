<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Agency;
use App\Models\Booking;
use App\Models\SupportTicket;
use App\Support\FinanceMetrics;
use App\Support\PageLoadPolicy;
use App\Support\TransportDbRoutines;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class CrmController extends Controller
{
    public function agencies(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $from = $request->input('date_from', today()->subDays(30)->toDateString());
        $to = $request->input('date_to', today()->toDateString());
        $perPage = PageLoadPolicy::LIST_PAGE_SIZE;
        $page = max(1, (int) $request->input('page', 1));

        $all = collect(TransportDbRoutines::agencyPerformance($companyId, $from, $to));

        $openTickets = SupportTicket::query()
            ->where('company_id', $companyId)
            ->where('panel', 'transport')
            ->whereIn('status', ['open', 'in_progress', 'answered'])
            ->whereNotNull('agency_id')
            ->select('agency_id', DB::raw('COUNT(*) as c'))
            ->groupBy('agency_id')
            ->pluck('c', 'agency_id');

        $mapped = $all->map(function (array $row) use ($openTickets) {
            $row['open_disputes'] = (int) ($openTickets[$row['id']] ?? 0);

            return $row;
        });

        $slice = $mapped->slice(($page - 1) * $perPage, $perPage)->values();
        $paginator = new LengthAwarePaginator(
            $slice,
            $mapped->count(),
            $perPage,
            $page,
            [
                'path' => $request->url(),
                'query' => $request->query(),
            ]
        );

        $summary = TransportDbRoutines::bookingSummary($companyId, $from, $to);

        return Inertia::render('Transport/Crm/Agencies', [
            'agencies' => $paginator,
            'filters' => ['date_from' => $from, 'date_to' => $to],
            'stats' => [
                'agencies' => $mapped->count(),
                'revenue' => $summary['gross_revenue'],
                'commission' => $summary['agency_commission'],
                'open_disputes' => (int) $mapped->sum('open_disputes'),
            ],
        ]);
    }

    public function showAgency(Request $request, int $agencyId)
    {
        $companyId = Auth::user()->company_id;
        $agency = Agency::findOrFail($agencyId);
        $from = $request->input('date_from', today()->subDays(30)->toDateString());
        $to = $request->input('date_to', today()->toDateString());

        $bookingsQuery = Booking::query()
            ->where('agency_id', $agencyId)
            ->where('operator_id', $companyId)
            ->whereDate('booking_date', '>=', $from)
            ->whereDate('booking_date', '<=', $to);

        $summary = FinanceMetrics::summarize(clone $bookingsQuery);

        $recentBookings = (clone $bookingsQuery)
            ->select([
                'id', 'pnr_code', 'pnr', 'passenger_name', 'status', 'payment_status',
                'final_amount', 'trip_id', 'created_at', 'booking_date',
            ])
            ->with([
                'trip:id,route_id',
                'trip.route:id,origin_city_id,destination_city_id',
                'trip.route.originCity:id,name',
                'trip.route.destinationCity:id,name',
            ])
            ->latest('created_at')
            ->paginate(PageLoadPolicy::LIST_PAGE_SIZE)
            ->withQueryString()
            ->through(fn (Booking $b) => [
                'id' => $b->id,
                'pnr' => $b->pnr_code ?: $b->pnr,
                'passenger' => $b->passenger_name,
                'status' => $b->status,
                'payment_status' => $b->payment_status,
                'amount' => (float) $b->final_amount,
                'route' => ($b->trip?->route?->originCity?->name ?? '—')
                    .' → '
                    .($b->trip?->route?->destinationCity?->name ?? '—'),
                'created_at' => $b->created_at?->toIso8601String(),
            ]);

        $tickets = SupportTicket::query()
            ->where('company_id', $companyId)
            ->where('agency_id', $agencyId)
            ->latest()
            ->limit(20)
            ->get(['id', 'subject', 'status', 'priority', 'created_at']);

        return Inertia::render('Transport/Crm/AgencyShow', [
            'agency' => $agency->only(['id', 'name', 'phone', 'email']),
            'stats' => [
                'tickets' => $summary['tickets'] + $summary['pending_tickets'] + $summary['cancelled_tickets'],
                'confirmed' => $summary['tickets'],
                'cancelled' => $summary['cancelled_tickets'],
                'revenue' => $summary['gross_revenue'],
                'commission' => $summary['agency_commission'],
            ],
            'recentBookings' => $recentBookings,
            'tickets' => $tickets,
            'filters' => ['date_from' => $from, 'date_to' => $to],
        ]);
    }
}

<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Trip;
use App\Models\TripSeat;
use App\Support\PageLoadPolicy;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class InventoryController extends Controller
{
    private function countSeatsByStatus($seats): array
    {
        return [
            'free' => $seats->where('status', 'free')->count(),
            'hold' => $seats->where('status', 'hold')->count(),
            'pending' => $seats->where('status', 'booked')->count(),
            'sold' => $seats->where('status', 'paid')->count(),
            'blocked' => $seats->where('status', 'blocked')->count(),
        ];
    }

    public function seatAvailability(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->toDateString());
        $dateTo = $request->input('date_to', today()->addDays(14)->toDateString());

        $paginator = Trip::query()
            ->select([
                'id', 'route_id', 'vehicle_id', 'bus_number',
                'departure_date', 'departure_time', 'status',
                'total_seats', 'available_seats',
            ])
            ->with([
                'route:id,origin_city_id,destination_city_id',
                'route.originCity:id,name',
                'route.destinationCity:id,name',
                'vehicle:id,bus_number,bus_type',
            ])
            ->where('company_id', $companyId)
            ->where('status', '!=', 'cancelled')
            ->whereDate('departure_date', '>=', $dateFrom)
            ->whereDate('departure_date', '<=', $dateTo)
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->paginate(20)
            ->withQueryString();

        $seatRows = collect();
        $ids = $paginator->getCollection()->pluck('id');
        if ($ids->isNotEmpty()) {
            $seatRows = DB::table('trip_seats')
                ->selectRaw('trip_id, status, COUNT(*) as c')
                ->whereIn('trip_id', $ids)
                ->groupBy('trip_id', 'status')
                ->get()
                ->groupBy('trip_id');
        }

        $paginator->setCollection(
            $paginator->getCollection()->map(function ($trip) use ($seatRows) {
                $counts = [
                    'free' => 0,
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

                return [
                    'id' => $trip->id,
                    'route' => [
                        'origin' => $trip->route?->originCity?->name,
                        'destination' => $trip->route?->destinationCity?->name,
                    ],
                    'departure_date' => $trip->departure_date,
                    'departure_time' => $trip->departure_time,
                    'status' => $trip->status,
                    'vehicle' => $trip->vehicle?->bus_number ?? $trip->vehicle?->bus_type,
                    'bus_number' => $trip->bus_number,
                    'total_seats' => $total,
                    'free_seats' => $counts['free'],
                    'hold_seats' => $counts['hold'],
                    'pending_seats' => $counts['booked'],
                    'sold_seats' => $sold,
                    'blocked_seats' => $counts['blocked'],
                    'occupancy_rate' => $total > 0 ? round(($sold / $total) * 100, 1) : 0,
                ];
            })
        );

        $tripAgg = Trip::query()
            ->where('company_id', $companyId)
            ->where('status', '!=', 'cancelled')
            ->whereDate('departure_date', '>=', $dateFrom)
            ->whereDate('departure_date', '<=', $dateTo)
            ->selectRaw('COUNT(*) as total_trips')
            ->selectRaw('COALESCE(SUM(total_seats), 0) as total_capacity')
            ->selectRaw('AVG(CASE WHEN total_seats > 0 THEN ((total_seats - available_seats) / total_seats) * 100 ELSE 0 END) as avg_occ')
            ->first();

        $seatAgg = DB::table('trip_seats')
            ->join('trips', 'trips.id', '=', 'trip_seats.trip_id')
            ->where('trips.company_id', $companyId)
            ->where('trips.status', '!=', 'cancelled')
            ->whereDate('trips.departure_date', '>=', $dateFrom)
            ->whereDate('trips.departure_date', '<=', $dateTo)
            ->selectRaw("SUM(CASE WHEN trip_seats.status = 'paid' THEN 1 ELSE 0 END) as total_sold")
            ->selectRaw("SUM(CASE WHEN trip_seats.status = 'hold' THEN 1 ELSE 0 END) as total_hold")
            ->selectRaw("SUM(CASE WHEN trip_seats.status = 'blocked' THEN 1 ELSE 0 END) as total_blocked")
            ->first();

        $stats = [
            'total_trips' => (int) ($tripAgg->total_trips ?? 0),
            'total_capacity' => (int) ($tripAgg->total_capacity ?? 0),
            'total_sold' => (int) ($seatAgg->total_sold ?? 0),
            'total_hold' => (int) ($seatAgg->total_hold ?? 0),
            'total_blocked' => (int) ($seatAgg->total_blocked ?? 0),
            'avg_occupancy' => round((float) ($tripAgg->avg_occ ?? 0), 1),
        ];

        return Inertia::render('Transport/Inventory/SeatAvailability', [
            'trips' => $paginator,
            'stats' => $stats,
            'filters' => ['date_from' => $dateFrom, 'date_to' => $dateTo],
        ]);
    }

    public function holdRules(Request $request)
    {
        $company = \App\Models\Company::findOrFail(Auth::user()->company_id);

        $base = TripSeat::query()
            ->whereHas('trip', fn ($q) => $q->where('company_id', $company->id)->where('status', '!=', 'cancelled'))
            ->where(function ($q) {
                $q->where('status', 'hold')
                    ->orWhere(function ($booked) {
                        $booked->where('status', 'booked')->whereNotNull('booking_id');
                    });
            });

        $stats = [
            'active_holds' => (clone $base)->where('status', 'hold')->where(function ($q) {
                $q->whereNull('hold_expires_at')->orWhere('hold_expires_at', '>', now());
            })->count(),
            'pending_reservations' => (clone $base)->where('status', 'booked')->count(),
            'expired_holds' => (clone $base)->where('status', 'hold')->whereNotNull('hold_expires_at')->where('hold_expires_at', '<=', now())->count(),
        ];

        $holds = (clone $base)
            ->select([
                'id', 'trip_id', 'seat_no', 'status', 'booking_id',
                'held_by_agency_id', 'hold_expires_at', 'updated_at',
            ])
            ->with([
                'trip:id,route_id,vehicle_id,departure_date,departure_time,company_id,status',
                'trip.route:id,origin_city_id,destination_city_id',
                'trip.route.originCity:id,name',
                'trip.route.destinationCity:id,name',
                'trip.vehicle:id,bus_number,bus_type',
                'heldByAgency:id,name',
                'booking:id,pnr_code,pnr,status,payment_status,passenger_name,agency_id',
                'booking.agency:id,name',
            ])
            ->orderByRaw("CASE WHEN status = 'hold' THEN 0 ELSE 1 END")
            ->orderBy('hold_expires_at')
            ->paginate(PageLoadPolicy::LIST_PAGE_SIZE)
            ->withQueryString()
            ->through(function (TripSeat $seat) {
                $trip = $seat->trip;
                $agency = $seat->heldByAgency ?: $seat->booking?->agency;
                $isTempHold = $seat->status === 'hold';
                $expiresAt = $seat->hold_expires_at;

                return [
                    'id' => $seat->id,
                    'seat_no' => $seat->seat_no,
                    'lock_type' => $isTempHold ? 'hold' : 'reservation',
                    'lock_label' => $isTempHold ? 'قفل موقت' : 'رزرو در انتظار پرداخت',
                    'status' => $seat->status,
                    'trip_id' => $trip?->id,
                    'route' => [
                        'origin' => $trip?->route?->originCity?->name,
                        'destination' => $trip?->route?->destinationCity?->name,
                    ],
                    'departure_date' => $trip?->departure_date,
                    'departure_time' => $trip?->departure_time,
                    'vehicle' => $trip?->vehicle?->bus_number ?? $trip?->vehicle?->bus_type,
                    'agency' => $agency?->name,
                    'agency_id' => $agency?->id,
                    'passenger' => $seat->booking?->passenger_name,
                    'pnr' => $seat->booking?->pnr_code ?: $seat->booking?->pnr,
                    'booking_id' => $seat->booking_id,
                    'booking_status' => $seat->booking?->status,
                    'payment_status' => $seat->booking?->payment_status,
                    'hold_expires_at' => $expiresAt?->toIso8601String(),
                    'is_expired' => $expiresAt ? $expiresAt->isPast() : false,
                    'updated_at' => $seat->updated_at?->toIso8601String(),
                ];
            });

        return Inertia::render('Transport/Inventory/HoldRules', [
            'minutes' => $company->defaultHoldMinutes(),
            'default_commission_percent' => (float) ($company->default_commission_percent ?? 0),
            'active_holds' => $stats['active_holds'],
            'holds' => $holds,
            'stats' => $stats,
        ]);
    }

    public function updateHoldRules(Request $request)
    {
        $data = $request->validate([
            'default_hold_minutes' => 'required|integer|min:5|max:30',
        ]);

        $company = \App\Models\Company::findOrFail(Auth::user()->company_id);
        $company->update([
            'default_hold_minutes' => $data['default_hold_minutes'],
        ]);

        return back()->with('success', 'مدت قفل موقت صندلی به‌روز شد.');
    }

    public function blockedSeats(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->toDateString());
        $showPast = $request->boolean('show_past');

        $blockedQuery = TripSeat::query()
            ->select([
                'trip_seats.id',
                'trip_seats.trip_id',
                'trip_seats.seat_no',
                'trip_seats.status',
                'trip_seats.seat_metadata',
            ])
            ->join('trips', 'trips.id', '=', 'trip_seats.trip_id')
            ->where('trip_seats.status', 'blocked')
            ->where('trips.company_id', $companyId)
            ->where('trips.status', '!=', 'cancelled');

        if (! $showPast) {
            $blockedQuery->whereDate('trips.departure_date', '>=', $dateFrom);
        }

        $stats = [
            'total_blocked' => (clone $blockedQuery)->count(),
            'trips_affected' => (clone $blockedQuery)->distinct('trip_seats.trip_id')->count('trip_seats.trip_id'),
        ];

        $blockedSeats = $blockedQuery
            ->with([
                'trip:id,route_id,vehicle_id,bus_number,departure_date,departure_time,status,company_id',
                'trip.route:id,origin_city_id,destination_city_id',
                'trip.route.originCity:id,name',
                'trip.route.destinationCity:id,name',
                'trip.vehicle:id,bus_number,bus_type',
            ])
            ->orderBy('trips.departure_date')
            ->orderBy('trips.departure_time')
            ->paginate(PageLoadPolicy::LIST_PAGE_SIZE)
            ->withQueryString()
            ->through(function ($seat) {
                $trip = $seat->trip;
                $meta = $seat->seat_metadata ?? [];

                return [
                    'id' => $seat->id,
                    'seat_no' => $seat->seat_no,
                    'seat_type' => $meta['type'] ?? 'standard',
                    'trip_id' => $trip?->id,
                    'route' => [
                        'origin' => $trip?->route?->originCity?->name,
                        'destination' => $trip?->route?->destinationCity?->name,
                    ],
                    'departure_date' => $trip?->departure_date,
                    'departure_time' => $trip?->departure_time,
                    'vehicle' => $trip?->vehicle?->bus_number ?? $trip?->vehicle?->bus_type,
                    'bus_number' => $trip?->bus_number,
                    'trip_status' => $trip?->status,
                ];
            });

        return Inertia::render('Transport/Inventory/BlockedSeats', [
            'blockedSeats' => $blockedSeats,
            'stats' => $stats,
            'filters' => ['date_from' => $dateFrom, 'show_past' => $showPast],
        ]);
    }

    public function toggleBlock(TripSeat $seat)
    {
        $trip = $seat->trip;
        abort_unless($trip && (int) $trip->company_id === (int) Auth::user()->company_id, 403);

        if (in_array($seat->status, ['paid', 'booked'], true)) {
            return back()->with('error', 'صندلی فروخته‌شده را نمی‌توان مسدود کرد.');
        }

        if ($seat->status === 'blocked') {
            $seat->release();
        } else {
            $seat->block();
        }

        $trip->updateSeatAvailability();

        return back()->with('success', 'وضعیت صندلی به‌روز شد.');
    }
}

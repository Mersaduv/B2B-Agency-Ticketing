<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Trip;
use App\Models\TripSeat;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class InventoryController extends Controller
{
    private function countSeatsByStatus($seats): array
    {
        return [
            'free' => $seats->where('status', 'free')->count(),
            'hold' => $seats->where('status', 'hold')->count(),
            'sold' => $seats->whereIn('status', ['paid', 'booked'])->count(),
            'blocked' => $seats->where('status', 'blocked')->count(),
        ];
    }

    public function seatAvailability(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->toDateString());
        $dateTo = $request->input('date_to', today()->addDays(14)->toDateString());

        $trips = Trip::with(['route.originCity', 'route.destinationCity', 'vehicle', 'tripSeats'])
            ->where('company_id', $companyId)
            ->where('status', '!=', 'cancelled')
            ->whereDate('departure_date', '>=', $dateFrom)
            ->whereDate('departure_date', '<=', $dateTo)
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->get()
            ->map(function ($trip) {
                $counts = $this->countSeatsByStatus($trip->tripSeats);
                $total = $trip->total_seats ?: $trip->tripSeats->count();
                $occupied = $counts['sold'] + $counts['hold'];

                return [
                    'id' => $trip->id,
                    'route' => [
                        'origin' => $trip->route?->originCity?->name,
                        'destination' => $trip->route?->destinationCity?->name,
                    ],
                    'departure_date' => $trip->departure_date,
                    'departure_time' => $trip->departure_time,
                    'status' => $trip->status,
                    'vehicle' => $trip->vehicle?->plate_number ?? $trip->vehicle?->registration_number,
                    'bus_number' => $trip->bus_number,
                    'total_seats' => $total,
                    'free_seats' => $counts['free'],
                    'hold_seats' => $counts['hold'],
                    'sold_seats' => $counts['sold'],
                    'blocked_seats' => $counts['blocked'],
                    'occupancy_rate' => $total > 0 ? round(($occupied / $total) * 100, 1) : 0,
                ];
            });

        $stats = [
            'total_trips' => $trips->count(),
            'total_capacity' => $trips->sum('total_seats'),
            'total_sold' => $trips->sum('sold_seats'),
            'total_hold' => $trips->sum('hold_seats'),
            'total_blocked' => $trips->sum('blocked_seats'),
            'avg_occupancy' => round($trips->avg('occupancy_rate') ?: 0, 1),
        ];

        return Inertia::render('Transport/Inventory/SeatAvailability', [
            'trips' => $trips,
            'stats' => $stats,
            'filters' => ['date_from' => $dateFrom, 'date_to' => $dateTo],
        ]);
    }

    public function holdRules()
    {
        return redirect()->route('transport.inventory.seat-availability');
    }

    public function blockedSeats(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $dateFrom = $request->input('date_from', today()->toDateString());
        $showPast = $request->boolean('show_past');

        $blockedSeats = TripSeat::with([
            'trip.route.originCity',
            'trip.route.destinationCity',
            'trip.vehicle',
        ])
            ->whereHas('trip', function ($q) use ($companyId, $dateFrom, $showPast) {
                $q->where('company_id', $companyId)
                    ->where('status', '!=', 'cancelled');
                if (! $showPast) {
                    $q->whereDate('departure_date', '>=', $dateFrom);
                }
            })
            ->where('status', 'blocked')
            ->get()
            ->sortBy(fn ($seat) => ($seat->trip?->departure_date ?? '').' '.($seat->trip?->departure_time ?? ''))
            ->values()
            ->map(function ($seat) {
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
                    'vehicle' => $trip?->vehicle?->plate_number ?? $trip?->vehicle?->registration_number,
                    'bus_number' => $trip?->bus_number,
                    'trip_status' => $trip?->status,
                ];
            });

        $stats = [
            'total_blocked' => $blockedSeats->count(),
            'trips_affected' => $blockedSeats->pluck('trip_id')->unique()->count(),
        ];

        return Inertia::render('Transport/Inventory/BlockedSeats', [
            'blockedSeats' => $blockedSeats,
            'stats' => $stats,
            'filters' => ['date_from' => $dateFrom, 'show_past' => $showPast],
        ]);
    }
}

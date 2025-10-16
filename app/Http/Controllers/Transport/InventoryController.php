<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Trip;
use App\Models\Seat;
use Illuminate\Http\Request;
use Inertia\Inertia;

class InventoryController extends Controller
{
    public function seatAvailability()
    {
        $trips = Trip::with(['route', 'vehicle', 'seats'])
            ->where('company_id', auth()->user()->company_id)
            ->where('departure_date', '>=', now()->toDateString())
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->get()
            ->map(function($trip) {
                $trip->occupancy_rate = $trip->total_seats > 0
                    ? round((($trip->total_seats - $trip->available_seats) / $trip->total_seats) * 100, 2)
                    : 0;

                $trip->available_seats_count = $trip->seats->where('status', 'available')->count();
                $trip->occupied_seats_count = $trip->seats->where('status', 'occupied')->count();
                $trip->reserved_seats_count = $trip->seats->where('status', 'reserved')->count();
                $trip->blocked_seats_count = $trip->seats->where('status', 'blocked')->count();

                return $trip;
            });

        return Inertia::render('Transport/Inventory/SeatAvailability', [
            'trips' => $trips
        ]);
    }

    public function holdRules()
    {
        return Inertia::render('Transport/Inventory/HoldRules');
    }

    public function blockedSeats()
    {
        $blockedSeats = Seat::with(['trip.route', 'trip.vehicle'])
            ->whereHas('trip', function($query) {
                $query->where('company_id', auth()->user()->company_id);
            })
            ->where('status', 'blocked')
            ->get();

        return Inertia::render('Transport/Inventory/BlockedSeats', [
            'blockedSeats' => $blockedSeats
        ]);
    }
}

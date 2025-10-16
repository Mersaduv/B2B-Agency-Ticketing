<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Trip;
use App\Models\Route;
use App\Models\Vehicle;
use App\Models\Seat;
use Illuminate\Http\Request;
use Inertia\Inertia;

class TripController extends Controller
{
    public function upcoming()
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
                return $trip;
            });

        return Inertia::render('Transport/Trips/Upcoming', [
            'trips' => $trips
        ]);
    }

    public function create()
    {
        $routes = Route::where('company_id', auth()->user()->company_id)
            ->where('is_active', true)
            ->get();

        $vehicles = Vehicle::where('company_id', auth()->user()->company_id)
            ->where('status', 'active')
            ->get();

        return Inertia::render('Transport/Trips/Create', [
            'routes' => $routes,
            'vehicles' => $vehicles
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'route_id' => 'required|exists:routes,id',
            'vehicle_id' => 'required|exists:vehicles,id',
            'bus_number' => 'required|string|max:50',
            'bus_type' => 'required|string|max:100',
            'departure_time' => 'required|date_format:H:i',
            'arrival_time' => 'required|date_format:H:i',
            'departure_date' => 'required|date|after_or_equal:today',
            'price' => 'required|numeric|min:0',
            'total_seats' => 'required|integer|min:1|max:100',
        ]);

        $trip = Trip::create([
            'company_id' => auth()->user()->company_id,
            'route_id' => $request->route_id,
            'vehicle_id' => $request->vehicle_id,
            'bus_number' => $request->bus_number,
            'bus_type' => $request->bus_type,
            'departure_time' => $request->departure_time,
            'arrival_time' => $request->arrival_time,
            'departure_date' => $request->departure_date,
            'price' => $request->price,
            'total_seats' => $request->total_seats,
            'available_seats' => $request->total_seats,
            'is_active' => true,
        ]);

        // Create seats for the trip
        for ($i = 1; $i <= $request->total_seats; $i++) {
            Seat::create([
                'trip_id' => $trip->id,
                'seat_number' => $i,
                'status' => 'available',
                'price' => $request->price,
            ]);
        }

        return redirect()->route('transport.trips.upcoming')
            ->with('success', 'سفر با موفقیت ایجاد شد.');
    }

    public function show(Trip $trip)
    {
        $trip->load(['route', 'vehicle', 'seats', 'bookings']);

        return Inertia::render('Transport/Trips/Show', [
            'trip' => $trip
        ]);
    }

    public function edit(Trip $trip)
    {
        $routes = Route::where('company_id', auth()->user()->company_id)
            ->where('is_active', true)
            ->get();

        $vehicles = Vehicle::where('company_id', auth()->user()->company_id)
            ->where('status', 'active')
            ->get();

        return Inertia::render('Transport/Trips/Edit', [
            'trip' => $trip,
            'routes' => $routes,
            'vehicles' => $vehicles
        ]);
    }

    public function update(Request $request, Trip $trip)
    {
        $request->validate([
            'route_id' => 'required|exists:routes,id',
            'vehicle_id' => 'required|exists:vehicles,id',
            'bus_number' => 'required|string|max:50',
            'bus_type' => 'required|string|max:100',
            'departure_time' => 'required|date_format:H:i',
            'arrival_time' => 'required|date_format:H:i',
            'departure_date' => 'required|date',
            'price' => 'required|numeric|min:0',
            'is_active' => 'boolean',
        ]);

        $trip->update($request->all());

        return redirect()->route('transport.trips.upcoming')
            ->with('success', 'سفر با موفقیت به‌روزرسانی شد.');
    }

    public function destroy(Trip $trip)
    {
        $trip->delete();

        return redirect()->route('transport.trips.upcoming')
            ->with('success', 'سفر با موفقیت حذف شد.');
    }

    public function manifest(Trip $trip)
    {
        $trip->load(['route', 'vehicle', 'seats', 'bookings.passenger']);

        return Inertia::render('Transport/Trips/Manifest', [
            'trip' => $trip
        ]);
    }

    public function seatMap(Trip $trip)
    {
        $trip->load(['seats']);

        return Inertia::render('Transport/Trips/SeatMap', [
            'trip' => $trip
        ]);
    }

    public function updateSeatMap(Request $request, Trip $trip)
    {
        $request->validate([
            'seats' => 'required|array',
            'seats.*.id' => 'required|exists:seats,id',
            'seats.*.status' => 'required|in:available,occupied,reserved,blocked',
            'seats.*.price' => 'required|numeric|min:0',
        ]);

        foreach ($request->seats as $seatData) {
            Seat::where('id', $seatData['id'])
                ->update([
                    'status' => $seatData['status'],
                    'price' => $seatData['price'],
                ]);
        }

        // Update available seats count
        $availableSeats = Seat::where('trip_id', $trip->id)
            ->where('status', 'available')
            ->count();

        $trip->update(['available_seats' => $availableSeats]);

        return redirect()->route('transport.trips.seat-map', $trip)
            ->with('success', 'نقشه صندلی‌ها با موفقیت به‌روزرسانی شد.');
    }
}

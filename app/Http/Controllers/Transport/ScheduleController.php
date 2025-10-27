<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Trip;
use App\Models\Route;
use App\Models\Vehicle;
use App\Models\Driver;
use App\Models\Booking;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Carbon\Carbon;

class ScheduleController extends Controller
{
    /**
     * Display the scheduling dashboard
     */
    public function index(Request $request)
    {
        $companyId = auth()->user()->company_id;

        // Get date range for filtering
        $dateFrom = $request->get('date_from', Carbon::today()->format('Y-m-d'));
        $dateTo = $request->get('date_to', Carbon::today()->addDays(7)->format('Y-m-d'));

        $trips = Trip::where('company_id', $companyId)
            ->whereBetween('departure_date', [$dateFrom, $dateTo])
            ->with(['route', 'vehicle', 'driver', 'bookings'])
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->get();

        // Group trips by date
        $tripsByDate = $trips->groupBy(function($trip) {
            return Carbon::parse($trip->departure_date)->format('Y-m-d');
        });

        // Get statistics
        $stats = [
            'total_trips' => $trips->count(),
            'published_trips' => $trips->where('status', 'published')->count(),
            'draft_trips' => $trips->where('status', 'draft')->count(),
            'total_bookings' => $trips->sum(function($trip) {
                return $trip->bookings->count();
            }),
            'total_revenue' => $trips->sum(function($trip) {
                return $trip->bookings->sum('total_amount');
            })
        ];

        return Inertia::render('Transport/Schedule/Index', [
            'trips' => $tripsByDate,
            'stats' => $stats,
            'filters' => [
                'date_from' => $dateFrom,
                'date_to' => $dateTo
            ]
        ]);
    }

    /**
     * Show trip scheduling form
     */
    public function create()
    {
        $companyId = auth()->user()->company_id;

        $routes = Route::where('company_id', $companyId)
            ->where('is_active', true)
            ->get();

        $vehicles = Vehicle::where('company_id', $companyId)
            ->where('is_active', true)
            ->get();

        $drivers = Driver::where('company_id', $companyId)
            ->where('is_active', true)
            ->get();

        return Inertia::render('Transport/Schedule/Create', [
            'routes' => $routes,
            'vehicles' => $vehicles,
            'drivers' => $drivers
        ]);
    }

    /**
     * Store a new scheduled trip
     */
    public function store(Request $request)
    {
        $request->validate([
            'route_id' => 'required|exists:routes,id',
            'vehicle_id' => 'required|exists:vehicles,id',
            'driver_id' => 'nullable|exists:drivers,id',
            'departure_date' => 'required|date|after_or_equal:today',
            'departure_time' => 'required|date_format:H:i',
            'arrival_time' => 'nullable|date_format:H:i|after:departure_time',
            'base_fare' => 'required|numeric|min:0',
            'status' => 'required|in:draft,published',
            'notes' => 'nullable|string|max:1000'
        ]);

        // Check for vehicle availability
        $existingTrip = Trip::where('vehicle_id', $request->vehicle_id)
            ->where('departure_date', $request->departure_date)
            ->where('status', '!=', 'cancelled')
            ->first();

        if ($existingTrip) {
            return back()->withErrors([
                'vehicle_id' => 'این وسیله نقلیه در این تاریخ قبلاً برنامه‌ریزی شده است.'
            ]);
        }

        // Check for driver availability
        if ($request->driver_id) {
            $existingDriverTrip = Trip::where('driver_id', $request->driver_id)
                ->where('departure_date', $request->departure_date)
                ->where('status', '!=', 'cancelled')
                ->first();

            if ($existingDriverTrip) {
                return back()->withErrors([
                    'driver_id' => 'این راننده در این تاریخ قبلاً برنامه‌ریزی شده است.'
                ]);
            }
        }

        $trip = Trip::create([
            'company_id' => auth()->user()->company_id,
            'route_id' => $request->route_id,
            'vehicle_id' => $request->vehicle_id,
            'driver_id' => $request->driver_id,
            'departure_date' => $request->departure_date,
            'departure_time' => $request->departure_time,
            'arrival_time' => $request->arrival_time,
            'base_fare' => $request->base_fare,
            'status' => $request->status,
            'notes' => $request->notes,
            'trip_code' => $this->generateTripCode()
        ]);

        return redirect()->route('transport.schedule.index')
            ->with('success', 'سفر با موفقیت برنامه‌ریزی شد.');
    }

    /**
     * Show trip details
     */
    public function show(Trip $trip)
    {
        $trip->load(['route', 'vehicle', 'driver', 'bookings.passenger']);

        return Inertia::render('Transport/Schedule/Show', [
            'trip' => $trip
        ]);
    }

    /**
     * Edit trip schedule
     */
    public function edit(Trip $trip)
    {
        $companyId = auth()->user()->company_id;

        $routes = Route::where('company_id', $companyId)
            ->where('is_active', true)
            ->get();

        $vehicles = Vehicle::where('company_id', $companyId)
            ->where('is_active', true)
            ->get();

        $drivers = Driver::where('company_id', $companyId)
            ->where('is_active', true)
            ->get();

        return Inertia::render('Transport/Schedule/Edit', [
            'trip' => $trip,
            'routes' => $routes,
            'vehicles' => $vehicles,
            'drivers' => $drivers
        ]);
    }

    /**
     * Update trip schedule
     */
    public function update(Request $request, Trip $trip)
    {
        $request->validate([
            'route_id' => 'required|exists:routes,id',
            'vehicle_id' => 'required|exists:vehicles,id',
            'driver_id' => 'nullable|exists:drivers,id',
            'departure_date' => 'required|date',
            'departure_time' => 'required|date_format:H:i',
            'arrival_time' => 'nullable|date_format:H:i|after:departure_time',
            'base_fare' => 'required|numeric|min:0',
            'status' => 'required|in:draft,published,cancelled',
            'notes' => 'nullable|string|max:1000'
        ]);

        // Check for conflicts if changing vehicle or driver
        if ($trip->vehicle_id != $request->vehicle_id) {
            $existingTrip = Trip::where('vehicle_id', $request->vehicle_id)
                ->where('departure_date', $request->departure_date)
                ->where('id', '!=', $trip->id)
                ->where('status', '!=', 'cancelled')
                ->first();

            if ($existingTrip) {
                return back()->withErrors([
                    'vehicle_id' => 'این وسیله نقلیه در این تاریخ قبلاً برنامه‌ریزی شده است.'
                ]);
            }
        }

        if ($request->driver_id && $trip->driver_id != $request->driver_id) {
            $existingDriverTrip = Trip::where('driver_id', $request->driver_id)
                ->where('departure_date', $request->departure_date)
                ->where('id', '!=', $trip->id)
                ->where('status', '!=', 'cancelled')
                ->first();

            if ($existingDriverTrip) {
                return back()->withErrors([
                    'driver_id' => 'این راننده در این تاریخ قبلاً برنامه‌ریزی شده است.'
                ]);
            }
        }

        $trip->update($request->all());

        return redirect()->route('transport.schedule.index')
            ->with('success', 'برنامه‌ریزی سفر با موفقیت به‌روزرسانی شد.');
    }

    /**
     * Cancel a trip
     */
    public function cancel(Trip $trip)
    {
        // Check if trip has bookings
        if ($trip->bookings()->count() > 0) {
            return back()->withErrors([
                'trip' => 'نمی‌توان سفرهایی که رزرو دارند را لغو کرد.'
            ]);
        }

        $trip->update(['status' => 'cancelled']);

        return back()->with('success', 'سفر با موفقیت لغو شد.');
    }

    /**
     * Publish a trip
     */
    public function publish(Trip $trip)
    {
        $trip->update(['status' => 'published']);

        return back()->with('success', 'سفر با موفقیت منتشر شد.');
    }

    /**
     * Get calendar view
     */
    public function calendar(Request $request)
    {
        $companyId = auth()->user()->company_id;
        $month = $request->get('month', Carbon::now()->format('Y-m'));

        $trips = Trip::where('company_id', $companyId)
            ->whereYear('departure_date', Carbon::parse($month)->year)
            ->whereMonth('departure_date', Carbon::parse($month)->month)
            ->with(['route', 'vehicle', 'driver'])
            ->get();

        return Inertia::render('Transport/Schedule/Calendar', [
            'trips' => $trips,
            'current_month' => $month
        ]);
    }

    /**
     * Generate unique trip code
     */
    private function generateTripCode()
    {
        do {
            $code = 'TRP' . strtoupper(substr(md5(uniqid()), 0, 6));
        } while (Trip::where('trip_code', $code)->exists());

        return $code;
    }
}

<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Trip;
use App\Models\Route;
use App\Models\Vehicle;
use App\Models\TripSeat;
use App\Models\Driver;
use App\Models\Terminal;
use Illuminate\Http\Request;
use Inertia\Inertia;

class TripController extends Controller
{
    public function upcoming(Request $request)
    {
        $companyId = auth()->user()->company_id;

        // Get filter parameters
        $search = $request->get('search', '');
        $status = $request->get('status', 'all');
        $route = $request->get('route', 'all');
        $dateFrom = $request->get('date_from', '');
        $dateTo = $request->get('date_to', '');
        $sortBy = $request->get('sort_by', 'departure_date');
        $sortOrder = $request->get('sort_order', 'asc');

        // Build query
        $query = Trip::with(['route.originCity', 'route.destinationCity', 'vehicle', 'tripSeats'])
            ->where('company_id', $companyId)
            ->where('departure_date', '>=', now()->toDateString());

        // Apply search filter
        if (!empty($search)) {
            $query->where(function($q) use ($search) {
                $q->where('bus_number', 'like', "%{$search}%")
                  ->orWhere('bus_type', 'like', "%{$search}%")
                  ->orWhereHas('route', function($routeQuery) use ($search) {
                      $routeQuery->whereHas('originCity', function($cityQuery) use ($search) {
                          $cityQuery->where('name', 'like', "%{$search}%");
                      })->orWhereHas('destinationCity', function($cityQuery) use ($search) {
                          $cityQuery->where('name', 'like', "%{$search}%");
                      });
                  });
            });
        }

        // Apply status filter
        if ($status !== 'all') {
            $query->where('status', $status);
        }

        // Apply route filter
        if ($route !== 'all') {
            $query->where('route_id', $route);
        }

        // Apply date range filter
        if (!empty($dateFrom)) {
            $query->whereDate('departure_date', '>=', $dateFrom);
        }

        if (!empty($dateTo)) {
            $query->whereDate('departure_date', '<=', $dateTo);
        }

        // Apply sorting
        $allowedSortFields = ['departure_date', 'departure_time', 'price', 'created_at'];
        if (in_array($sortBy, $allowedSortFields)) {
            $query->orderBy($sortBy, $sortOrder);
        } else {
            $query->orderBy('departure_date', 'asc')->orderBy('departure_time', 'asc');
        }

        // Get paginated results
        $trips = $query->paginate(20)->withQueryString();

        // Get routes for filter dropdown
        $routes = Route::with(['originCity', 'destinationCity'])
            ->where('company_id', $companyId)
            ->where('is_active', true)
            ->get();

        // Calculate statistics
        $stats = [
            'total' => Trip::where('company_id', $companyId)
                ->where('departure_date', '>=', now()->toDateString())
                ->count(),
            'active' => Trip::where('company_id', $companyId)
                ->where('departure_date', '>=', now()->toDateString())
                ->where('status', 'active')
                ->count(),
            'today' => Trip::where('company_id', $companyId)
                ->whereDate('departure_date', now()->toDateString())
                ->count(),
            'avg_occupancy' => Trip::where('company_id', $companyId)
                ->where('departure_date', '>=', now()->toDateString())
                ->get()
                ->avg(function($trip) {
                    return $trip->total_seats > 0
                        ? round((($trip->total_seats - $trip->available_seats) / $trip->total_seats) * 100, 1)
                        : 0;
                })
        ];

        // Add occupancy rate to each trip
        $trips->getCollection()->transform(function($trip) {
            $trip->occupancy_rate = $trip->total_seats > 0
                ? round((($trip->total_seats - $trip->available_seats) / $trip->total_seats) * 100, 2)
                : 0;
            return $trip;
        });

        return Inertia::render('Transport/Trips/Upcoming', [
            'trips' => $trips,
            'routes' => $routes,
            'stats' => $stats,
            'filters' => [
                'search' => $search,
                'status' => $status,
                'route' => $route,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'sort_by' => $sortBy,
                'sort_order' => $sortOrder,
            ]
        ]);
    }

    public function create()
    {
        $companyId = auth()->user()->company_id;

        $routes = Route::with(['originCity', 'destinationCity'])
            ->where('company_id', $companyId)
            ->where('is_active', true)
            ->get();

        $vehicles = Vehicle::where('company_id', $companyId)
            ->where('status', 'active')
            ->get();

        $drivers = Driver::where('company_id', $companyId)
            ->where('status', 'active')
            ->get();

        // Get all terminals for the company (will be filtered on frontend based on selected route)
        $terminals = Terminal::byCompany($companyId)
            ->active()
            ->with('city')
            ->get();

        return Inertia::render('Transport/Trips/Create', [
            'routes' => $routes,
            'vehicles' => $vehicles,
            'drivers' => $drivers,
            'terminals' => $terminals
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            // Step 1: Basic Info
            'route_id' => 'required|exists:routes,id',
            'trip_type' => 'required|in:one_way,round_trip,charter',
            'trip_title' => 'nullable|string|max:255',
            'notes_internal' => 'nullable|string|max:1000',

            // Step 2: Vehicle & Seatmap
            'vehicle_id' => 'required|exists:vehicles,id',
            'driver_id' => 'nullable|exists:drivers,id',
            'co_driver_id' => 'nullable|exists:drivers,id',
            'bus_number' => 'required|string|max:50',
            'bus_type' => 'required|string|max:100',
            'total_seats' => 'required|integer|min:1|max:100',

            // Step 3: Schedule
            'departure_date' => 'required|date|after_or_equal:today',
            'departure_time' => 'required|date_format:H:i',
            'arrival_time' => 'required|date_format:H:i|after:departure_time',
            'departure_terminal_id' => 'required|exists:terminals,id',
            'arrival_terminal_id' => 'required|exists:terminals,id|different:departure_terminal_id',

            // Step 4: Pricing
            'price' => 'required|numeric|min:0|max:1000000',
            'base_price' => 'nullable|numeric|min:0',
            'child_price' => 'nullable|numeric|min:0|max:' . $request->price,
            'senior_price' => 'nullable|numeric|min:0|max:' . $request->price,
            'student_price' => 'nullable|numeric|min:0|max:' . $request->price,
            'tax_percentage' => 'nullable|numeric|min:0|max:100',
            'agent_commission_percent' => 'nullable|numeric|min:0|max:50',

            // Step 5: Policies
            'cancellation_hours' => 'nullable|integer|min:1|max:168',
            'notes_public' => 'nullable|string|max:1000',
            'refund_rules' => 'nullable|string|max:1000',

            // Step 6: Status
            'status' => 'required|in:draft,published'
        ]);

        // Generate trip code
        $tripCode = 'TRP' . date('Ymd') . strtoupper(substr(md5(uniqid()), 0, 4));

        $trip = Trip::create([
            'company_id' => auth()->user()->company_id,
            'route_id' => $request->route_id,
            'vehicle_id' => $request->vehicle_id,
            'driver_id' => $request->driver_id,
            'co_driver_id' => $request->co_driver_id,
            'trip_code' => $tripCode,
            'bus_number' => $request->bus_number,
            'bus_type' => $request->bus_type,
            'departure_time' => $request->departure_time,
            'arrival_time' => $request->arrival_time,
            'departure_date' => $request->departure_date,
            'departure_terminal_id' => $request->departure_terminal_id,
            'arrival_terminal_id' => $request->arrival_terminal_id,
            'price' => $request->price,
            'base_price' => $request->base_price ?? $request->price,
            'child_price' => $request->child_price,
            'senior_price' => $request->senior_price,
            'student_price' => $request->student_price,
            'tax_percentage' => $request->tax_percentage,
            'agent_commission_percent' => $request->agent_commission_percent,
            'total_seats' => $request->total_seats,
            'available_seats' => $request->total_seats,
            'cancellation_hours' => $request->cancellation_hours ?? 24,
            'notes_public' => $request->notes_public,
            'refund_rules' => $request->refund_rules,
            'trip_type' => $request->trip_type,
            'trip_title' => $request->trip_title,
            'notes_internal' => $request->notes_internal,
            'is_active' => $request->status === 'published',
            'status' => $request->status === 'published' ? 'scheduled' : 'draft',
        ]);

        // Create seats for the trip using TripSeat model
        $this->createSeatsForTrip($trip, $request->total_seats, $request->price);

        $message = $request->status === 'published'
            ? 'سفر با موفقیت ایجاد و منتشر شد.'
            : 'سفر به عنوان پیش‌نویس ذخیره شد.';

        return redirect()->route('transport.trips.upcoming')
            ->with('success', $message);
    }

    public function show(Trip $trip)
    {
        $trip->load(['route', 'vehicle', 'tripSeats', 'bookings']);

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
        // بررسی دسترسی - فقط شرکت مالک سفر می‌تواند مانیفست را ببیند
        if ($trip->company_id !== auth()->user()->company_id) {
            abort(403, 'شما اجازه دسترسی به این مانیفست را ندارید.');
        }

        // بارگذاری تمام روابط مورد نیاز برای مانیفست
        $trip->load([
            'route.originCity',
            'route.destinationCity',
            'vehicle',
            'company',
            'tripSeats',
            'bookings' => function ($query) {
                $query->with(['tripSeat', 'seat', 'agency'])
                    ->whereIn('status', ['pending', 'confirmed', 'completed'])
                    ->orderBy('created_at', 'asc');
            }
        ]);

        // اضافه کردن اطلاعات seat_display به هر booking
        $trip->bookings->transform(function ($booking) {
            // شماره صندلی فعلی
            if ($booking->tripSeat) {
                $booking->seat_display = $booking->tripSeat->seat_no;
            } elseif ($booking->seat) {
                $booking->seat_display = $booking->seat->seat_number ?? $booking->seat->seat_no ?? 'نامشخص';
            } else {
                $booking->seat_display = 'نامشخص';
            }
            
            // اگر booking گروهی است، تمام صندلی‌های گروه را پیدا کن
            if ($booking->group_booking_id && $booking->group_size > 1) {
                // پیدا کردن تمام bookings در این گروه
                $groupBookings = \App\Models\Booking::where('group_booking_id', $booking->group_booking_id)
                    ->where('trip_id', $booking->trip_id)
                    ->with(['tripSeat', 'seat'])
                    ->get();
                
                // جمع‌آوری همه شماره صندلی‌ها
                $seatNumbers = $groupBookings->map(function ($gb) {
                    if ($gb->tripSeat) {
                        return $gb->tripSeat->seat_no;
                    } elseif ($gb->seat) {
                        return $gb->seat->seat_number ?? $gb->seat->seat_no;
                    }
                    return null;
                })->filter()->sort()->values()->toArray();
                
                $booking->all_seats = $seatNumbers;
            } else {
                $booking->all_seats = [$booking->seat_display];
            }
            
            return $booking;
        });

        // Log برای debug
        \Log::info('Manifest loaded', [
            'trip_id' => $trip->id,
            'bookings_count' => $trip->bookings->count(),
            'route' => $trip->route ? [
                'origin' => $trip->route->originCity?->name,
                'destination' => $trip->route->destinationCity?->name,
            ] : null
        ]);

        // استفاده از صفحه اصلی با استایل کامل
        return Inertia::render('Transport/Trips/Manifest', [
            'trip' => $trip
        ]);
    }

    public function seatMap(Trip $trip)
    {
        $trip->load(['tripSeats']);

        return Inertia::render('Transport/Trips/SeatMap', [
            'trip' => $trip
        ]);
    }

    public function updateSeatMap(Request $request, Trip $trip)
    {
        $request->validate([
            'seats' => 'required|array',
            'seats.*.id' => 'required|exists:trip_seats,id',
            'seats.*.status' => 'required|in:free,hold,booked,blocked',
            'seats.*.price' => 'required|numeric|min:0',
        ]);

        foreach ($request->seats as $seatData) {
            TripSeat::where('id', $seatData['id'])
                ->update([
                    'status' => $seatData['status'],
                    'seat_metadata->price' => $seatData['price'],
                ]);
        }

        // Update available seats count
        $availableSeats = TripSeat::where('trip_id', $trip->id)
            ->where('status', 'free')
            ->count();

        $trip->update(['available_seats' => $availableSeats]);

        return redirect()->route('transport.trips.seat-map', $trip)
            ->with('success', 'نقشه صندلی‌ها با موفقیت به‌روزرسانی شد.');
    }

    /**
     * Create seats for a trip based on total_seats
     */
    private function createSeatsForTrip(Trip $trip, int $totalSeats, float $basePrice): void
    {
        // Calculate rows and columns based on total_seats
        $rows = ceil($totalSeats / 10); // 10 seats per row
        $seatsPerRow = 10;

        $seatNumber = 1;
        for ($row = 1; $row <= $rows; $row++) {
            $seatsInThisRow = min($seatsPerRow, $totalSeats - ($row - 1) * $seatsPerRow);

            for ($col = 1; $col <= $seatsInThisRow; $col++) {
                $seatType = 'standard';
                $seatPosition = 'middle';

                // Window seats (first and last column)
                if ($col == 1 || $col == $seatsInThisRow) {
                    $seatPosition = 'window';
                }
                // Aisle seats (middle columns)
                elseif ($col == ceil($seatsInThisRow / 2) || $col == ceil($seatsInThisRow / 2) + 1) {
                    $seatPosition = 'aisle';
                }

                // VIP seats (first row)
                if ($row == 1) {
                    $seatType = 'premium';
                }

                TripSeat::create([
                    'trip_id' => $trip->id,
                    'seat_no' => $seatNumber,
                    'status' => 'free',
                    'seat_metadata' => [
                        'type' => $seatType,
                        'position' => $seatPosition,
                        'row' => $row,
                        'column' => $col,
                        'price' => $basePrice + ($seatType === 'premium' ? 50 : 0),
                        'accessible' => false,
                        'power_outlet' => $seatType === 'premium',
                        'wifi' => $seatType === 'premium',
                        'amenities' => $seatType === 'premium' ? ['power', 'wifi', 'extra_legroom'] : []
                    ]
                ]);

                $seatNumber++;
            }
        }
    }
}

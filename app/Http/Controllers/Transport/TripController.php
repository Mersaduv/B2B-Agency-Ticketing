<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Trip;
use App\Models\Route;
use App\Models\Vehicle;
use App\Models\TripSeat;
use App\Models\Driver;
use App\Models\Terminal;
use App\Models\TripSchedule;
use App\Models\VehicleType;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\View;
use Illuminate\Validation\ValidationException;
use Carbon\Carbon;
use Mpdf\Mpdf;
use Illuminate\Support\Facades\Http;
use Illuminate\Pagination\LengthAwarePaginator;
use App\Services\ManifestFormatter;
use App\Services\BookingService;
use App\Services\OperationLogger;
use App\Support\TripCascadeDeleter;

class TripController extends Controller
{
    protected BookingService $bookingService;
    protected OperationLogger $operationLogger;

    public function __construct(BookingService $bookingService, OperationLogger $operationLogger)
    {
        $this->bookingService = $bookingService;
        $this->operationLogger = $operationLogger;
    }
    public function upcoming(Request $request)
    {
        $companyId = Auth::user()->company_id;

        // Get filter parameters
        $search = $request->get('search', '');
        $status = $request->get('status', 'all');
        $route = $request->get('route', 'all');
        $dateFrom = $request->get('date_from', '');
        $dateTo = $request->get('date_to', '');
        $sortBy = $request->get('sort_by', 'departure_date');
        $sortOrder = $request->get('sort_order', 'asc');

        $now = now();
        $today = $now->toDateString();
        $currentTime = $now->format('H:i:s');
        $recentCreationThreshold = $now->copy()->subMinutes(45);
        $recentCreationThreshold = $now->copy()->subMinutes(45);

        // Build query - include trips from later today and future dates
        $query = Trip::with([
                'route:id,origin_city_id,destination_city_id',
                'route.originCity:id,name',
                'route.destinationCity:id,name',
                'vehicle:id,bus_number,bus_type,model',
                'schedule:id,departure_time,arrival_estimated_time',
            ])
            ->where('company_id', $companyId)
            ->where(function($builder) use ($today, $currentTime, $recentCreationThreshold) {
                $builder->where('departure_date', '>', $today)
                    ->orWhere(function($sameDayQuery) use ($today, $currentTime, $recentCreationThreshold) {
                        $sameDayQuery->whereDate('departure_date', $today)
                            ->where(function($timeQuery) use ($currentTime, $recentCreationThreshold) {
                                $timeQuery->where('departure_time', '>=', $currentTime)
                                    ->orWhere('created_at', '>=', $recentCreationThreshold);
                            });
                    });
            });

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

        // Apply status filter - if 'all', show all statuses including cancelled
        if ($status !== 'all') {
            $query->where('status', $status);
        }
        // Note: If status is 'all', cancelled trips will also be shown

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
        $upcomingBaseQuery = Trip::where('company_id', $companyId)
            ->where(function($builder) use ($today, $currentTime, $recentCreationThreshold) {
                $builder->where('departure_date', '>', $today)
                    ->orWhere(function($sameDayQuery) use ($today, $currentTime, $recentCreationThreshold) {
                        $sameDayQuery->whereDate('departure_date', $today)
                            ->where(function($timeQuery) use ($currentTime, $recentCreationThreshold) {
                                $timeQuery->where('departure_time', '>=', $currentTime)
                                    ->orWhere('created_at', '>=', $recentCreationThreshold);
                            });
                    });
            });

        $avgOccupancy = (float) ((clone $upcomingBaseQuery)
            ->where('total_seats', '>', 0)
            ->selectRaw('AVG(((total_seats - available_seats) / total_seats) * 100) as avg_occ')
            ->value('avg_occ') ?? 0);

        $stats = [
            'total' => (clone $upcomingBaseQuery)->count(),
            'active' => (clone $upcomingBaseQuery)
                ->where('status', 'active')
                ->count(),
            'today' => Trip::where('company_id', $companyId)
                ->whereDate('departure_date', $today)
                ->where(function($timeQuery) use ($currentTime, $recentCreationThreshold) {
                    $timeQuery->where('departure_time', '>=', $currentTime)
                        ->orWhere('created_at', '>=', $recentCreationThreshold);
                })
                ->count(),
            'avg_occupancy' => round($avgOccupancy, 1),
        ];

        // Add occupancy rate to each trip from counters (no tripSeats load)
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

    public function statusIndex(Request $request)
    {
        $companyId = Auth::user()->company_id;

        $search = $request->get('search', '');
        $routeFilter = $request->get('route', 'all');
        $statusFilter = $request->get('live_status', 'all');
        $perPage = max((int) $request->get('per_page', 15), 1);

        $defaultFrom = now()->subDays(2)->toDateString();
        $defaultTo = now()->addDay()->toDateString();

        $dateFrom = $request->get('date_from', $defaultFrom);
        $dateTo = $request->get('date_to', $defaultTo);
        $now = Carbon::now();

        $baseQuery = Trip::query()
            ->where('company_id', $companyId)
            ->whereHas('bookings', function ($query) {
                $query->whereIn('status', ['pending', 'confirmed', 'completed']);
            });

        if (! empty($search)) {
            $baseQuery->where(function ($q) use ($search) {
                $q->where('bus_number', 'like', "%{$search}%")
                    ->orWhere('bus_type', 'like', "%{$search}%")
                    ->orWhere('trip_code', 'like', "%{$search}%")
                    ->orWhereHas('route', function ($routeQuery) use ($search) {
                        $routeQuery->whereHas('originCity', function ($cityQuery) use ($search) {
                            $cityQuery->where('name', 'like', "%{$search}%");
                        })->orWhereHas('destinationCity', function ($cityQuery) use ($search) {
                            $cityQuery->where('name', 'like', "%{$search}%");
                        });
                    });
            });
        }

        if ($routeFilter !== 'all') {
            $baseQuery->where('route_id', $routeFilter);
        }

        if (! empty($dateFrom)) {
            $baseQuery->whereDate('departure_date', '>=', $dateFrom);
        }

        if (! empty($dateTo)) {
            $baseQuery->whereDate('departure_date', '<=', $dateTo);
        }

        $this->applyLiveStatusFilter($baseQuery, $statusFilter, $now);

        $liveKeySql = $this->liveStatusCaseSql($now);

        $statusLabels = [
            'draft' => 'پیش‌نویس',
            'cancelled' => 'لغو شده',
            'upcoming' => 'آماده حرکت',
            'boarding' => 'چک‌این در جریان',
            'in_progress' => 'در مسیر',
            'completed' => 'اتمام یافته',
            'unknown' => 'نامشخص',
        ];

        $statusSummary = (clone $baseQuery)
            ->reorder()
            ->selectRaw("{$liveKeySql} as live_key, COUNT(*) as c")
            ->groupBy('live_key')
            ->get()
            ->map(fn ($row) => [
                'key' => $row->live_key,
                'label' => $statusLabels[$row->live_key] ?? 'نامشخص',
                'count' => (int) $row->c,
            ])
            ->values()
            ->all();

        $totalTrips = (clone $baseQuery)->count();

        // Prefer a single aggregate subquery for passenger totals without hydrating models.
        $totalPassengers = (int) DB::table('bookings')
            ->whereIn('trip_id', (clone $baseQuery)->select('trips.id'))
            ->whereIn('status', ['pending', 'confirmed', 'completed'])
            ->count();

        $trips = (clone $baseQuery)
            ->with([
                'route:id,origin_city_id,destination_city_id',
                'route.originCity:id,name,latitude,longitude',
                'route.destinationCity:id,name,latitude,longitude',
                'vehicle:id,bus_number,bus_type,model',
                'latestScanLog',
            ])
            ->withCount([
                'bookings as passengers_count' => function ($query) {
                    $query->whereIn('status', ['pending', 'confirmed', 'completed']);
                },
                'bookings as confirmed_passengers_count' => function ($query) {
                    $query->whereIn('status', ['confirmed', 'completed']);
                },
                'bookings as pending_passengers_count' => function ($query) {
                    $query->where('status', 'pending');
                },
                'bookings as cancelled_passengers_count' => function ($query) {
                    $query->where('status', 'cancelled');
                },
            ])
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->paginate($perPage)
            ->withQueryString()
            ->through(fn (Trip $trip) => $this->transformTripForStatus($trip, $now));

        $routes = Route::with(['originCity:id,name', 'destinationCity:id,name'])
            ->where('company_id', $companyId)
            ->where('is_active', true)
            ->get(['id', 'origin_city_id', 'destination_city_id']);

        return Inertia::render('Transport/Trips/Status/Index', [
            'trips' => $trips,
            'routes' => $routes,
            'stats' => [
                'total_trips' => $totalTrips,
                'total_passengers' => $totalPassengers,
                'status_breakdown' => $statusSummary,
            ],
            'filters' => [
                'search' => $search,
                'route' => $routeFilter,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'live_status' => $statusFilter,
                'per_page' => $perPage,
            ],
            'now' => $now->toDateTimeString(),
        ]);
    }

    private function liveStatusCaseSql(Carbon $now): string
    {
        $nowStr = $now->toDateTimeString();
        $dep = "TIMESTAMP(CONCAT(departure_date, ' ', COALESCE(departure_time, '00:00:00')))";
        $boarding = "({$dep} - INTERVAL COALESCE(boarding_time_minutes, 15) MINUTE)";
        $arr = "TIMESTAMP(CONCAT(departure_date, ' ', COALESCE(NULLIF(arrival_time, ''), COALESCE(departure_time, '00:00:00'))))";

        return "CASE
            WHEN status = 'draft' THEN 'draft'
            WHEN status = 'cancelled' THEN 'cancelled'
            WHEN status = 'completed' THEN 'completed'
            WHEN {$arr} <= '{$nowStr}' AND arrival_time IS NOT NULL AND arrival_time != '' THEN 'completed'
            WHEN {$boarding} > '{$nowStr}' THEN 'upcoming'
            WHEN {$dep} > '{$nowStr}' THEN 'boarding'
            WHEN {$dep} <= '{$nowStr}' THEN 'in_progress'
            ELSE 'unknown'
        END";
    }

    private function applyLiveStatusFilter($query, string $statusFilter, Carbon $now): void
    {
        if ($statusFilter === 'all') {
            return;
        }

        $liveKeySql = $this->liveStatusCaseSql($now);
        $query->whereRaw("({$liveKeySql}) = ?", [$statusFilter]);
    }

    public function statusShow(Request $request, Trip $trip)
    {
        $companyId = Auth::user()->company_id;

        if ($trip->company_id !== $companyId) {
            abort(403, 'شما دسترسی به این سفر ندارید.');
        }

        $trip->load([
            'route.originCity',
            'route.destinationCity',
            'vehicle',
            'driver',
            'coDriver',
            'latestScanLog',
            'bookings' => function($query) {
                $query->select([
                        'id',
                        'trip_id',
                        'passenger_name',
                        'status',
                        'seat_id',
                        'booking_reference',
                        'pnr_code',
                        'pnr',
                        'contact_phone',
                        'group_booking_id',
                        'group_size',
                        'booking_metadata',
                        'final_amount',
                        'payment_status',
                        'agency_id',
                        'created_at'
                    ])
                    ->whereIn('status', ['pending', 'confirmed', 'completed'])
                    ->with([
                        'tripSeat:id,trip_id,seat_no',
                        'seat:id,seat_number,seat_type',
                        'agency:id,name'
                    ])
                    ->orderBy('created_at', 'asc');
            },
        ]);

        $trip->bookings->transform(function($booking) {
            if ($booking->tripSeat) {
                $booking->seat_display = $booking->tripSeat->seat_no;
            } elseif ($booking->seat) {
                $booking->seat_display = $booking->seat->seat_number ?? $booking->seat->seat_no ?? 'نامشخص';
            } else {
                $booking->seat_display = 'نامشخص';
            }

            $booking->all_seats = static::resolveSeatNumbersForBooking($booking);

            return $booking;
        });

        $passengerGroupsCollection = $trip->bookings->map(function($booking) {
            $passengers = static::buildPassengerEntriesForBooking($booking);
            $seatNumbers = static::resolveSeatNumbersForBooking($booking);
            $count = count($passengers) ?: ($booking->group_size ?? 1) ?: 1;

            return [
                'id' => $booking->id,
                'pnr' => $booking->pnr_code ?? $booking->pnr ?? null,
                'booking_reference' => $booking->booking_reference,
                'passengers' => $passengers,
                'seat_numbers' => $seatNumbers,
                'count' => $count,
                'status' => $booking->status,
                'payment_status' => $booking->payment_status,
                'contact_phone' => $booking->contact_phone,
                'agency' => optional($booking->agency)->name,
                'created_at' => optional($booking->created_at)->toDateTimeString(),
            ];
        })->values();

        $trip->passengers_count = (int) $passengerGroupsCollection->sum('count');
        $trip->confirmed_passengers_count = (int) $passengerGroupsCollection
            ->filter(function ($group) {
                return in_array($group['status'], ['confirmed', 'completed'], true);
            })
            ->sum('count');
        $trip->pending_passengers_count = (int) $passengerGroupsCollection
            ->filter(function ($group) {
                return $group['status'] === 'pending';
            })
            ->sum('count');

        $now = Carbon::now();
        $tripSummary = $this->transformTripForStatus($trip, $now);

        $scanLogModels = $trip->scanLogs()
            ->with([
                'booking:id,trip_id,passenger_name,seat_id,status',
                'booking.tripSeat:id,trip_id,seat_no',
            ])
            ->orderBy('scanned_at')
            ->get();

        $scanLogs = $scanLogModels->map(function($log) {
            return [
                'id' => $log->id,
                'passenger_name' => $log->booking->passenger_name ?? null,
                'seat_no' => $log->booking->tripSeat->seat_no ?? null,
                'scanner_type' => $log->scanner_type,
                'scanner_label' => $log->scanner_type_label,
                'latitude' => $log->latitude,
                'longitude' => $log->longitude,
                'location_name' => $log->location_name,
                'scanned_at' => optional($log->scanned_at)->toDateTimeString(),
                'has_coordinates' => $log->latitude !== null && $log->longitude !== null,
            ];
        })->values();

        $routePath = $this->buildRoutePath($trip, $scanLogModels);

        $passengerGroups = $passengerGroupsCollection
            ->map(function ($group) {
                $group['seat_numbers'] = array_values($group['seat_numbers'] ?? []);
                $group['passengers'] = array_values($group['passengers'] ?? []);
                return $group;
            })
            ->all();

        return Inertia::render('Transport/Trips/Status/Show', [
            'trip' => $tripSummary,
            'passengerGroups' => $passengerGroups,
            'scanLogs' => $scanLogs,
            'routePath' => $routePath,
        ]);
    }

    private function transformTripForStatus(Trip $trip, Carbon $now): array
    {
        $departureDate = $trip->departure_date instanceof Carbon
            ? $trip->departure_date->toDateString()
            : $trip->departure_date;

        $rawDepartureTime = $trip->getRawOriginal('departure_time') ?? ($trip->departure_time instanceof Carbon
            ? $trip->departure_time->format('H:i:s')
            : $trip->departure_time);

        $rawArrivalTime = $trip->getRawOriginal('arrival_time') ?? ($trip->arrival_time instanceof Carbon
            ? $trip->arrival_time->format('H:i:s')
            : $trip->arrival_time);

        $departureDateTime = ($departureDate && $rawDepartureTime)
            ? Carbon::parse("{$departureDate} {$rawDepartureTime}")
            : null;

        $arrivalDateTime = ($departureDate && $rawArrivalTime)
            ? Carbon::parse("{$departureDate} {$rawArrivalTime}")
            : null;

        if ($arrivalDateTime && $departureDateTime && $arrivalDateTime->lt($departureDateTime)) {
            $arrivalDateTime = $arrivalDateTime->addDay();
        }

        $boardingMinutes = $trip->boarding_time_minutes ?? 15;
        $boardingStart = $departureDateTime
            ? $departureDateTime->copy()->subMinutes($boardingMinutes)
            : null;

        $liveStatus = $this->calculateTripLiveStatus($trip, $now, $departureDateTime, $arrivalDateTime, $boardingStart);

        $latestScan = $trip->latestScanLog;

        $occupiedSeats = max(0, ($trip->total_seats ?? 0) - ($trip->available_seats ?? 0));
        $occupancyRate = ($trip->total_seats ?? 0) > 0
            ? round(($occupiedSeats / $trip->total_seats) * 100, 1)
            : null;

        $route = $trip->route;
        $originCity = optional($route)->originCity;
        $destinationCity = optional($route)->destinationCity;
        $vehicle = optional($trip->vehicle);

        return [
            'id' => $trip->id,
            'trip_code' => $trip->trip_code,
            'trip_title' => $trip->trip_title,
            'bus_number' => $trip->bus_number,
            'bus_type' => $trip->bus_type,
            'route' => [
                'id' => $trip->route_id,
                'name' => $route
                    ? sprintf(
                        '%s ← %s',
                        $destinationCity->name ?? 'نامشخص',
                        $originCity->name ?? 'نامشخص'
                    )
                    : null,
                'origin' => [
                    'name' => $originCity->name ?? null,
                    'latitude' => $originCity->latitude ?? null,
                    'longitude' => $originCity->longitude ?? null,
                ],
                'destination' => [
                    'name' => $destinationCity->name ?? null,
                    'latitude' => $destinationCity->latitude ?? null,
                    'longitude' => $destinationCity->longitude ?? null,
                ],
            ],
            'vehicle' => [
                'id' => $vehicle->id ?? null,
                'model' => $vehicle->model ?? null,
                'bus_number' => $vehicle->bus_number ?? null,
                'bus_type' => $vehicle->bus_type ?? null,
                // Alias for older UI that still reads plate_number
                'plate_number' => $vehicle->bus_number ?? null,
            ],
            'departure_date' => $departureDate,
            'departure_time' => $departureDateTime?->format('H:i'),
            'arrival_time' => $arrivalDateTime?->format('H:i'),
            'departure_datetime' => $departureDateTime?->toDateTimeString(),
            'arrival_estimated_datetime' => $arrivalDateTime?->toDateTimeString(),
            'boarding_start' => $boardingStart?->toDateTimeString(),
            'boarding_time_minutes' => $boardingMinutes,
            'total_seats' => $trip->total_seats,
            'available_seats' => $trip->available_seats,
            'passengers_count' => (int) ($trip->passengers_count ?? 0),
            'confirmed_passengers_count' => (int) ($trip->confirmed_passengers_count ?? 0),
            'pending_passengers_count' => (int) ($trip->pending_passengers_count ?? 0),
            'occupancy_rate' => $occupancyRate,
            'status_raw' => $trip->status,
            'live_status' => $liveStatus,
            'latest_scan' => $latestScan ? [
                'id' => $latestScan->id,
                'latitude' => $latestScan->latitude,
                'longitude' => $latestScan->longitude,
                'location_name' => $latestScan->location_name,
                'scanned_at' => optional($latestScan->scanned_at)->toDateTimeString(),
                'scanner_type' => $latestScan->scanner_type,
                'scanner_label' => $latestScan->scanner_type_label,
            ] : null,
            'has_live_tracking' => $latestScan && $latestScan->latitude !== null && $latestScan->longitude !== null,
        ];
    }

    private function calculateTripLiveStatus(
        Trip $trip,
        Carbon $now,
        ?Carbon $departureDateTime,
        ?Carbon $arrivalDateTime,
        ?Carbon $boardingStart
    ): array {
        $statuses = [
            'draft' => [
                'label' => 'پیش‌نویس',
                'badge_class' => 'bg-gray-100 text-gray-700',
                'description' => 'این سفر هنوز منتشر نشده است.',
            ],
            'cancelled' => [
                'label' => 'لغو شده',
                'badge_class' => 'bg-red-100 text-red-700',
                'description' => 'سفر لغو شده است و اجرا نخواهد شد.',
            ],
            'upcoming' => [
                'label' => 'آماده حرکت',
                'badge_class' => 'bg-blue-100 text-blue-700',
                'description' => 'سفر برنامه‌ریزی شده و هنوز شروع نشده است.',
            ],
            'boarding' => [
                'label' => 'چک‌این در جریان',
                'badge_class' => 'bg-indigo-100 text-indigo-700',
                'description' => 'فرآیند چک‌این و سوار شدن مسافران در حال انجام است.',
            ],
            'in_progress' => [
                'label' => 'در مسیر',
                'badge_class' => 'bg-green-100 text-green-700',
                'description' => 'سفر در حال انجام است.',
            ],
            'completed' => [
                'label' => 'اتمام یافته',
                'badge_class' => 'bg-gray-100 text-gray-600',
                'description' => 'سفر به مقصد رسیده است.',
            ],
            'unknown' => [
                'label' => 'نامشخص',
                'badge_class' => 'bg-yellow-100 text-yellow-700',
                'description' => 'وضعیت سفر مشخص نیست.',
            ],
        ];

        if ($trip->status === 'draft') {
            return array_merge(['key' => 'draft'], $statuses['draft']);
        }

        if ($trip->status === 'cancelled') {
            return array_merge(['key' => 'cancelled'], $statuses['cancelled']);
        }

        if ($trip->status === 'completed') {
            return array_merge(['key' => 'completed'], $statuses['completed']);
        }

        if (!$departureDateTime) {
            return array_merge(['key' => 'unknown'], $statuses['unknown']);
        }

        if ($arrivalDateTime && $now->greaterThanOrEqualTo($arrivalDateTime)) {
            return array_merge(['key' => 'completed'], $statuses['completed']);
        }

        if ($boardingStart && $now->lessThan($boardingStart)) {
            return array_merge(['key' => 'upcoming'], $statuses['upcoming']);
        }

        if ($boardingStart && $now->between($boardingStart, $departureDateTime)) {
            return array_merge(['key' => 'boarding'], $statuses['boarding']);
        }

        if ($arrivalDateTime && $now->between($departureDateTime, $arrivalDateTime)) {
            return array_merge(['key' => 'in_progress'], $statuses['in_progress']);
        }

        if ($now->greaterThanOrEqualTo($departureDateTime)) {
            return array_merge(['key' => 'in_progress'], $statuses['in_progress']);
        }

        return array_merge(['key' => 'upcoming'], $statuses['upcoming']);
    }

    private function buildRoutePath(Trip $trip, $scanLogs): array
    {
        $origin = null;
        $destination = null;
        $polylinePoints = collect();
        $viaPoints = collect();
        $checkpointPoints = collect();

        $route = $trip->route;

        if ($route && $route->originCity && $route->originCity->latitude !== null && $route->originCity->longitude !== null) {
            $origin = [
                'lat' => (float) $route->originCity->latitude,
                'lng' => (float) $route->originCity->longitude,
                'label' => $route->originCity->name,
            ];
            $polylinePoints->push([
                'lat' => $origin['lat'],
                'lng' => $origin['lng'],
            ]);
        }

        $viaPointsRaw = $route ? ($route->via_points ?? []) : [];
        if (is_string($viaPointsRaw)) {
            $decoded = json_decode($viaPointsRaw, true);
            if (json_last_error() === JSON_ERROR_NONE) {
                $viaPointsRaw = $decoded;
            } else {
                $viaPointsRaw = [];
            }
        }

        if (is_array($viaPointsRaw)) {
            foreach ($viaPointsRaw as $index => $point) {
                $lat = $point['lat'] ?? $point['latitude'] ?? null;
                $lng = $point['lng'] ?? $point['longitude'] ?? null;

                if ($lat !== null && $lng !== null) {
                    $viaPoint = [
                        'lat' => (float) $lat,
                        'lng' => (float) $lng,
                        'label' => $point['name'] ?? ('نقطه عبوری ' . ($index + 1)),
                    ];

                    $viaPoints->push($viaPoint);
                    $polylinePoints->push([
                        'lat' => $viaPoint['lat'],
                        'lng' => $viaPoint['lng'],
                    ]);
                }
            }
        }

        if ($route && $route->destinationCity && $route->destinationCity->latitude !== null && $route->destinationCity->longitude !== null) {
            $destination = [
                'lat' => (float) $route->destinationCity->latitude,
                'lng' => (float) $route->destinationCity->longitude,
                'label' => $route->destinationCity->name,
            ];
            $polylinePoints->push([
                'lat' => $destination['lat'],
                'lng' => $destination['lng'],
            ]);
        }

        collect($scanLogs)->each(function($log) use ($checkpointPoints) {
            if ($log->latitude !== null && $log->longitude !== null) {
                $checkpointPoints->push([
                    'lat' => (float) $log->latitude,
                    'lng' => (float) $log->longitude,
                    'label' => $log->location_name ?? 'نقطه ثبت شده',
                    'scanned_at' => optional($log->scanned_at)->toDateTimeString(),
                    'scanner_type' => $log->scanner_type,
                    'scanner_label' => $log->scanner_type_label,
                    'passenger_name' => $log->booking->passenger_name ?? null,
                ]);
            }
        });

        $officialPolyline = [];
        if ($origin && $destination) {
            $officialPolyline = $this->fetchOfficialRoutePath($origin, $destination, $viaPoints);
            if (!empty($officialPolyline)) {
                $polylinePoints = collect($officialPolyline);
            }
        }

        return [
            'origin' => $origin,
            'destination' => $destination,
            'via' => $viaPoints->values()->all(),
            'polyline' => $polylinePoints->values()->all(),
            'checkpoints' => $checkpointPoints->values()->all(),
        ];
    }

    private function fetchOfficialRoutePath(array $origin, array $destination, \Illuminate\Support\Collection $viaPoints): array
    {
        try {
            $waypoints = collect([$origin])
                ->merge($viaPoints->take(20))
                ->push($destination)
                ->filter(fn($point) => isset($point['lat'], $point['lng']))
                ->values();

            if ($waypoints->count() < 2) {
                return [];
            }

            $coordinateString = $waypoints
                ->map(fn($point) => number_format((float) $point['lng'], 6, '.', '') . ',' . number_format((float) $point['lat'], 6, '.', ''))
                ->implode(';');

            $response = Http::timeout(10)
                ->retry(1, 250)
                ->get("https://router.project-osrm.org/route/v1/driving/{$coordinateString}", [
                    'overview' => 'full',
                    'geometries' => 'geojson',
                ]);

            if (!$response->successful()) {
                return [];
            }

            $data = $response->json();

            if (empty($data['routes'][0]['geometry']['coordinates'])) {
                return [];
            }

            return collect($data['routes'][0]['geometry']['coordinates'])
                ->map(function($coordinate) {
                    return [
                        'lat' => isset($coordinate[1]) ? (float) $coordinate[1] : null,
                        'lng' => isset($coordinate[0]) ? (float) $coordinate[0] : null,
                    ];
                })
                ->filter(fn($point) => $point['lat'] !== null && $point['lng'] !== null)
                ->values()
                ->all();
        } catch (\Throwable $exception) {
            Log::warning('Failed to fetch official route path', [
                'message' => $exception->getMessage(),
            ]);

            return [];
        }
    }

    public function cancelled(Request $request)
    {
        $companyId = Auth::user()->company_id;

        // Get filter parameters
        $search = $request->get('search', '');
        $route = $request->get('route', 'all');
        $dateFrom = $request->get('date_from', '');
        $dateTo = $request->get('date_to', '');
        $sortBy = $request->get('sort_by', 'departure_date');
        $sortOrder = $request->get('sort_order', 'desc');
        $cancellationType = $request->get('cancellation_type', 'all'); // all, scheduled, recurring

        // Start with explicitly cancelled trips
        $cancelledTrips = Trip::with(['route.originCity', 'route.destinationCity', 'vehicle', 'tripSeats', 'schedule'])
            ->where('company_id', $companyId)
            ->where('status', 'cancelled');

        // Log query before execution
        Log::info('Cancelled trips query setup', [
            'company_id' => $companyId,
            'query_sql' => $cancelledTrips->toSql(),
            'query_bindings' => $cancelledTrips->getBindings()
        ]);

        // Get recurring schedules with exception_dates (cancelled dates)
        $recurringCancelled = collect();

        // Get schedules with exception_dates to show cancelled dates
        if ($cancellationType === 'all' || $cancellationType === 'recurring') {
            $schedulesWithExceptions = TripSchedule::with(['route.originCity', 'route.destinationCity', 'vehicleType'])
                ->where('operator_id', $companyId)
                ->where('is_active', true)
                ->whereNotNull('days_of_week')
                ->whereNotNull('custom_schedule')
                ->get()
                ->filter(function($schedule) {
                    $customSchedule = $schedule->custom_schedule ?? [];
                    return !empty($customSchedule['exception_dates'] ?? []);
                });

            Log::info('Schedules with exception dates found', [
                'company_id' => $companyId,
                'schedules_count' => $schedulesWithExceptions->count()
            ]);

            $startDate = $dateFrom ? Carbon::parse($dateFrom) : Carbon::now()->subDays(30);
            $endDate = $dateTo ? Carbon::parse($dateTo) : Carbon::now()->addDays(60); // Include future dates

            foreach ($schedulesWithExceptions as $schedule) {
                $customSchedule = $schedule->custom_schedule ?? [];
                $exceptionDates = $customSchedule['exception_dates'] ?? [];

                if (empty($exceptionDates)) {
                    continue;
                }

                Log::info('Processing schedule exception dates', [
                    'schedule_id' => $schedule->id,
                    'exception_dates_count' => count($exceptionDates),
                    'exception_dates' => $exceptionDates
                ]);

                foreach ($exceptionDates as $exceptionDate) {
                    try {
                        $exceptionDateCarbon = Carbon::parse($exceptionDate);
                        $exceptionDateStr = $exceptionDateCarbon->format('Y-m-d');

                        // Check if date is in filter range
                        if ($dateFrom && $exceptionDateCarbon->lt(Carbon::parse($dateFrom))) {
                            continue;
                        }
                        if ($dateTo && $exceptionDateCarbon->gt(Carbon::parse($dateTo))) {
                            continue;
                        }

                        // Check if trip exists for this date
                        $existingTrip = Trip::where('schedule_id', $schedule->id)
                            ->whereDate('departure_date', $exceptionDateStr)
                            ->first();

                        // Only create virtual trip if no actual trip exists OR if it's cancelled
                        if (!$existingTrip || $existingTrip->status === 'cancelled') {
                            // Convert route to array to avoid serialization issues
                            $route = $schedule->route ? [
                                'id' => $schedule->route->id,
                                'origin_city' => $schedule->route->originCity ? [
                                    'id' => $schedule->route->originCity->id,
                                    'name' => $schedule->route->originCity->name,
                                ] : null,
                                'destination_city' => $schedule->route->destinationCity ? [
                                    'id' => $schedule->route->destinationCity->id,
                                    'name' => $schedule->route->destinationCity->name,
                                ] : null,
                            ] : null;

                            // Create a virtual cancelled trip entry for exception dates
                            $recurringCancelled->push([
                                'id' => $existingTrip ? $existingTrip->id : null,
                                'schedule_id' => $schedule->id,
                                'is_virtual' => !$existingTrip,
                                'cancellation_type' => $existingTrip ? 'cancelled_recurring' : 'exception_date',
                                'route' => $route,
                                'departure_date' => $exceptionDateStr,
                                'departure_time' => $schedule->departure_time,
                                'arrival_time' => $schedule->arrival_estimated_time,
                                'expected_date' => $exceptionDateStr,
                                'reason' => $existingTrip ? 'سفر همیشگی لغو شده است' : 'تاریخ لغو شده در برنامه سفر',
                                'bus_type' => $schedule->vehicleType->name ?? 'نامشخص',
                                'price' => $schedule->base_price,
                                'status' => $existingTrip ? $existingTrip->status : 'cancelled',
                            ]);
                        }
                    } catch (\Exception $e) {
                        Log::error('Error processing exception date', [
                            'schedule_id' => $schedule->id,
                            'exception_date' => $exceptionDate,
                            'error' => $e->getMessage()
                        ]);
                        continue;
                    }
                }
            }

            Log::info('Exception dates virtual trips created', [
                'virtual_trips_count' => $recurringCancelled->count()
            ]);
        }

        // Skip virtual trips creation - they are not stored in database and just clutter the UI
        // If you want to enable them, uncomment the code below
        /*
        if ($cancellationType === 'all' || $cancellationType === 'recurring') {
            // Get all active recurring schedules for the company
            // Check all schedules with days_of_week (recurring schedules)
            $schedules = TripSchedule::with(['route.originCity', 'route.destinationCity', 'vehicleType'])
                ->where('operator_id', $companyId)
                ->where('is_active', true)
                ->whereNotNull('days_of_week')
                ->get();

            $startDate = $dateFrom ? Carbon::parse($dateFrom) : Carbon::now()->subDays(30);
            $endDate = $dateTo ? Carbon::parse($dateTo) : Carbon::now();

            // Limit date range to prevent performance issues
            if ($startDate->diffInDays($endDate) > 90) {
                $endDate = $startDate->copy()->addDays(90);
            }

            // Get all trips for these schedules in date range to avoid N+1 queries
            $scheduleIds = $schedules->pluck('id')->toArray();
            $existingTripsMap = Trip::whereIn('schedule_id', $scheduleIds)
                ->whereBetween('departure_date', [$startDate->format('Y-m-d'), $endDate->format('Y-m-d')])
                ->get()
                ->groupBy(function($trip) {
                    return $trip->schedule_id . '_' . $trip->departure_date;
                });

            foreach ($schedules as $schedule) {
                $currentDate = $startDate->copy();

                while ($currentDate->lte($endDate)) {
                    // Check if schedule should be active for this date
                    if ($schedule->isActiveForDate($currentDate->format('Y-m-d'))) {
                        $dateKey = $schedule->id . '_' . $currentDate->format('Y-m-d');
                        $existingTrip = $existingTripsMap->get($dateKey)?->first();

                        // If no trip exists but should exist (and date is in past or today), it's cancelled
                        if (!$existingTrip && $currentDate->lte(Carbon::now())) {
                            // Convert route to array to avoid serialization issues
                            $route = $schedule->route ? [
                                'id' => $schedule->route->id,
                                'origin_city' => $schedule->route->originCity ? [
                                    'id' => $schedule->route->originCity->id,
                                    'name' => $schedule->route->originCity->name,
                                ] : null,
                                'destination_city' => $schedule->route->destinationCity ? [
                                    'id' => $schedule->route->destinationCity->id,
                                    'name' => $schedule->route->destinationCity->name,
                                ] : null,
                            ] : null;

                            // Create a virtual cancelled trip entry - use array
                            $recurringCancelled->push([
                                'id' => null,
                                'schedule_id' => $schedule->id,
                                'is_virtual' => true,
                                'cancellation_type' => 'missing_recurring',
                                'route' => $route,
                                'departure_date' => $currentDate->format('Y-m-d'),
                                'departure_time' => $schedule->departure_time,
                                'arrival_time' => $schedule->arrival_estimated_time,
                                'expected_date' => $currentDate->format('Y-m-d'),
                                'reason' => 'سفر همیشگی در این تاریخ ایجاد نشده است',
                                'bus_type' => $schedule->vehicleType->name ?? 'نامشخص',
                                'price' => $schedule->base_price,
                            ]);
                        } else if ($existingTrip && $existingTrip->status === 'cancelled') {
                            // Convert route to array to avoid serialization issues
                            $route = $existingTrip->route ? [
                                'id' => $existingTrip->route->id,
                                'origin_city' => $existingTrip->route->originCity ? [
                                    'id' => $existingTrip->route->originCity->id,
                                    'name' => $existingTrip->route->originCity->name,
                                ] : null,
                                'destination_city' => $existingTrip->route->destinationCity ? [
                                    'id' => $existingTrip->route->destinationCity->id,
                                    'name' => $existingTrip->route->destinationCity->name,
                                ] : null,
                            ] : null;

                            // Trip exists but is cancelled - use array
                            $recurringCancelled->push([
                                'id' => $existingTrip->id,
                                'schedule_id' => $schedule->id,
                                'is_virtual' => false,
                                'cancellation_type' => 'cancelled_recurring',
                                'route' => $route,
                                'departure_date' => $existingTrip->departure_date,
                                'departure_time' => $existingTrip->departure_time,
                                'arrival_time' => $existingTrip->arrival_time,
                                'expected_date' => $currentDate->format('Y-m-d'),
                                'reason' => 'سفر همیشگی لغو شده است',
                                'bus_type' => $existingTrip->bus_type,
                                'bus_number' => $existingTrip->bus_number,
                                'price' => $existingTrip->price,
                                'status' => $existingTrip->status,
                            ]);
                        }
                    }

                    $currentDate->addDay();
                }
            }
        }
        */

        // Apply search filter to cancelled trips
        if (!empty($search)) {
            $cancelledTrips->where(function($q) use ($search) {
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

        // Apply route filter
        if ($route !== 'all') {
            $cancelledTrips->where('route_id', $route);
        }

        // Apply date range filter - only if explicitly provided
        // Don't filter by default to show all cancelled trips (past and future)
        if (!empty($dateFrom)) {
            $cancelledTrips->whereDate('departure_date', '>=', $dateFrom);
        }
        // Remove default 90 days limit to show all cancelled trips

        if (!empty($dateTo)) {
            $cancelledTrips->whereDate('departure_date', '<=', $dateTo);
        }

        // Apply sorting
        $allowedSortFields = ['departure_date', 'departure_time', 'price', 'created_at'];
        if (in_array($sortBy, $allowedSortFields)) {
            $cancelledTrips->orderBy($sortBy, $sortOrder);
        } else {
            $cancelledTrips->orderBy('departure_date', 'desc')->orderBy('departure_time', 'desc');
        }

        // Get paginated cancelled trips
        $cancelledTripsData = $cancelledTrips->paginate(20)->withQueryString();

        // Get raw count for debugging
        $rawCount = Trip::where('company_id', $companyId)
            ->where('status', 'cancelled')
            ->count();

        // Get sample trips for debugging
        $sampleTrips = Trip::where('company_id', $companyId)
            ->where('status', 'cancelled')
            ->select('id', 'trip_code', 'departure_date', 'status', 'company_id', 'created_at', 'updated_at')
            ->limit(5)
            ->get()
            ->toArray();

        // Log for debugging
        Log::info('Cancelled trips query results', [
            'company_id' => $companyId,
            'status_filter' => 'cancelled',
            'paginated_total' => $cancelledTripsData->total(),
            'paginated_count' => $cancelledTripsData->count(),
            'raw_count' => $rawCount,
            'sample_trips' => $sampleTrips,
            'current_page' => $cancelledTripsData->currentPage(),
            'per_page' => $cancelledTripsData->perPage(),
        ]);

        // Map cancelled trips to display format - use arrays instead of objects
        $cancelledTripsList = $cancelledTripsData->getCollection()
            ->map(function($trip) {
                // Convert route to array to avoid serialization issues
                $route = $trip->route ? [
                    'id' => $trip->route->id,
                    'origin_city' => $trip->route->originCity ? [
                        'id' => $trip->route->originCity->id,
                        'name' => $trip->route->originCity->name,
                    ] : null,
                    'destination_city' => $trip->route->destinationCity ? [
                        'id' => $trip->route->destinationCity->id,
                        'name' => $trip->route->destinationCity->name,
                    ] : null,
                ] : null;

                // Convert schedule to array if it exists
                $schedule = $trip->schedule ? [
                    'id' => $trip->schedule->id,
                    'departure_time' => $trip->schedule->departure_time,
                    'arrival_estimated_time' => $trip->schedule->arrival_estimated_time,
                ] : null;

                return [
                    'id' => $trip->id,
                    'schedule_id' => $trip->schedule_id,
                    'is_virtual' => false,
                    'cancellation_type' => 'cancelled',
                    'route' => $route,
                    'schedule' => $schedule,
                    'departure_date' => $trip->departure_date,
                    'departure_time' => $trip->departure_time,
                    'arrival_time' => $trip->arrival_time,
                    'expected_date' => $trip->departure_date,
                    'reason' => 'سفر لغو شده است',
                    'bus_type' => $trip->bus_type,
                    'bus_number' => $trip->bus_number,
                    'price' => $trip->price,
                    'status' => $trip->status,
                ];
            });

        // Convert both collections to arrays before merging to avoid getKey() issues
        $cancelledTripsArray = $cancelledTripsList->values()->toArray();
        $recurringCancelledArray = $recurringCancelled->values()->toArray();

        // Merge arrays
        $mergedArray = array_merge($cancelledTripsArray, $recurringCancelledArray);

        // Sort by date and time
        usort($mergedArray, function($a, $b) {
            $dateA = $a['departure_date'] ?? '';
            $timeA = $a['departure_time'] ?? '';
            $dateB = $b['departure_date'] ?? '';
            $timeB = $b['departure_time'] ?? '';

            $compare = strcmp($dateB . ' ' . $timeB, $dateA . ' ' . $timeA);
            return $compare;
        });

        $allCancelledTrips = $mergedArray;

        // Log for debugging
        Log::info('All cancelled trips prepared', [
            'cancelled_trips_count' => $cancelledTripsList->count(),
            'recurring_cancelled_count' => $recurringCancelled->count(),
            'total_count' => count($allCancelledTrips),
        ]);

        // Get routes for filter dropdown
        $routes = Route::with(['originCity', 'destinationCity'])
            ->where('company_id', $companyId)
            ->where('is_active', true)
            ->get();

        // Calculate statistics
        $stats = [
            'total_cancelled' => Trip::where('company_id', $companyId)
                ->where('status', 'cancelled')
                ->count(),
            'recurring_missing' => $recurringCancelled->where('cancellation_type', 'missing_recurring')->count(),
            'recurring_invalid' => $recurringCancelled->where('cancellation_type', 'invalid_date')->count(),
            'total_virtual' => $recurringCancelled->count(),
            'total_displayed' => count($allCancelledTrips),
        ];

        // Prepare pagination data for cancelled trips
        $paginationData = [
            'data' => $allCancelledTrips,
            'total' => $cancelledTripsData->total() + $recurringCancelled->count(),
            'per_page' => 20,
            'current_page' => $cancelledTripsData->currentPage(),
            'last_page' => $cancelledTripsData->lastPage(),
            'from' => $cancelledTripsData->firstItem(),
            'to' => $cancelledTripsData->lastItem(),
            'links' => $cancelledTripsData->links(),
            'path' => $cancelledTripsData->path(),
        ];

        return Inertia::render('Transport/Trips/Cancelled', [
            'trips' => $allCancelledTrips,
            'trips_pagination' => $paginationData,
            'routes' => $routes,
            'stats' => $stats,
            'filters' => [
                'search' => $search,
                'route' => $route,
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'sort_by' => $sortBy,
                'sort_order' => $sortOrder,
                'cancellation_type' => $cancellationType,
            ]
        ]);
    }

    public function showCancelForm()
    {
        // فقط پیشنهادهای اولیه — جستجوی کامل از API autocomplete
        $upcomingTripsForCancel = $this->cancellableTripsQuery(Auth::user()->company_id)
            ->limit(25)
            ->get()
            ->map(fn (Trip $trip) => $this->formatCancelTripOption($trip))
            ->values();

        return Inertia::render('Transport/Trips/Cancel', [
            'upcomingTripsForCancel' => $upcomingTripsForCancel,
        ]);
    }

    /**
     * Autocomplete search for cancel-trip form (fast, tokenized, ranked).
     */
    public function searchForCancel(Request $request)
    {
        $companyId = Auth::user()->company_id;
        $q = trim((string) $request->input('q', ''));
        $limit = min(40, max(5, (int) $request->input('limit', 20)));

        $query = $this->cancellableTripsQuery($companyId);

        if ($q !== '') {
            $tokens = preg_split('/\s+/u', $q, -1, PREG_SPLIT_NO_EMPTY) ?: [];
            foreach ($tokens as $token) {
                $like = '%'.$token.'%';
                $query->where(function ($w) use ($like, $token) {
                    $w->where('trip_code', 'like', $like)
                        ->orWhere('bus_number', 'like', $like)
                        ->orWhere('bus_type', 'like', $like)
                        ->orWhere('status', 'like', $like)
                        ->orWhereDate('departure_date', $token)
                        ->orWhere('departure_date', 'like', $like)
                        ->orWhere('departure_time', 'like', $like)
                        ->orWhereHas('route.originCity', function ($city) use ($like) {
                            $city->where('name', 'like', $like)
                                ->orWhere('name_en', 'like', $like)
                                ->orWhere('code', 'like', $like);
                        })
                        ->orWhereHas('route.destinationCity', function ($city) use ($like) {
                            $city->where('name', 'like', $like)
                                ->orWhere('name_en', 'like', $like)
                                ->orWhere('code', 'like', $like);
                        });

                    // هوشمند: جستجوی مسیر «کابل هرات» یا «کابل-هرات»
                    if (preg_match('/^(\d{1,2}):?(\d{0,2})$/', $token, $m)) {
                        $timeGuess = str_pad($m[1], 2, '0', STR_PAD_LEFT);
                        $w->orWhere('departure_time', 'like', $timeGuess.'%');
                    }
                });
            }

            // رتبه ساده: کد سفر دقیق / شروع‌شونده بالاتر
            $query->orderByRaw(
                'CASE
                    WHEN trip_code = ? THEN 0
                    WHEN trip_code LIKE ? THEN 1
                    WHEN bus_number LIKE ? THEN 2
                    ELSE 3
                 END',
                [$q, $q.'%', $q.'%']
            );
        }

        $trips = $query
            ->orderBy('departure_date', 'asc')
            ->orderBy('departure_time', 'asc')
            ->limit($limit)
            ->get()
            ->map(fn (Trip $trip) => $this->formatCancelTripOption($trip))
            ->values();

        return response()->json([
            'data' => $trips,
            'meta' => [
                'q' => $q,
                'count' => $trips->count(),
            ],
        ]);
    }

    private function cancellableTripsQuery(int $companyId)
    {
        $now = now();
        $today = $now->toDateString();
        $currentTime = $now->format('H:i:s');
        $recentCreationThreshold = $now->copy()->subMinutes(45);

        return Trip::query()
            ->select([
                'id',
                'trip_code',
                'route_id',
                'schedule_id',
                'departure_date',
                'departure_time',
                'arrival_time',
                'bus_number',
                'bus_type',
                'price',
                'status',
                'available_seats',
                'total_seats',
                'departure_terminal_id',
                'arrival_terminal_id',
            ])
            ->with([
                'route:id,origin_city_id,destination_city_id',
                'route.originCity:id,name,name_en,code',
                'route.destinationCity:id,name,name_en,code',
            ])
            ->where('company_id', $companyId)
            ->where(function ($builder) use ($today, $currentTime, $recentCreationThreshold) {
                $builder->where('departure_date', '>', $today)
                    ->orWhere(function ($sameDayQuery) use ($today, $currentTime, $recentCreationThreshold) {
                        $sameDayQuery->whereDate('departure_date', $today)
                            ->where(function ($timeQuery) use ($currentTime, $recentCreationThreshold) {
                                $timeQuery->where('departure_time', '>=', $currentTime)
                                    ->orWhere('created_at', '>=', $recentCreationThreshold);
                            });
                    });
            })
            ->where('status', '!=', 'cancelled')
            ->withCount([
                'bookings as active_bookings_count' => function ($query) {
                    $query->whereIn('status', ['pending', 'confirmed']);
                },
                'bookings as confirmed_bookings_count' => function ($query) {
                    $query->where('status', 'confirmed');
                },
                'bookings as pending_bookings_count' => function ($query) {
                    $query->where('status', 'pending');
                },
                'bookings as cancelled_bookings_count' => function ($query) {
                    $query->where('status', 'cancelled');
                },
                'bookings as total_bookings_count',
            ]);
    }

    private function formatCancelTripOption(Trip $trip): array
    {
        $statusLabels = [
            'scheduled' => 'برنامه‌ریزی شده',
            'boarding' => 'در حال سوار شدن',
            'departed' => 'حرکت کرده',
            'arrived' => 'رسیده',
            'active' => 'فعال',
            'completed' => 'تکمیل شده',
            'cancelled' => 'لغو شده',
        ];

        $bookingsCount = $trip->active_bookings_count ?? 0;
        $status = $trip->status ?? 'scheduled';
        $availableSeats = $trip->available_seats ?? 0;
        $totalSeats = $trip->total_seats ?? 0;
        $occupancyRate = $totalSeats > 0
            ? round((($totalSeats - $availableSeats) / $totalSeats) * 100, 1)
            : 0;

        $departureDate = $trip->departure_date instanceof Carbon
            ? $trip->departure_date->format('Y-m-d')
            : (string) $trip->departure_date;

        $formatClock = static function ($value) {
            if ($value instanceof Carbon) {
                return $value->format('H:i');
            }
            if (empty($value)) {
                return null;
            }
            $raw = (string) $value;

            return strlen($raw) >= 5 ? substr($raw, 0, 5) : $raw;
        };

        $origin = $trip->route?->originCity?->name;
        $destination = $trip->route?->destinationCity?->name;
        $departureTime = $formatClock($trip->departure_time);
        $label = trim(implode(' | ', array_filter([
            $origin && $destination ? "{$origin} ← {$destination}" : null,
            $departureDate ?: null,
            $departureTime,
            $trip->bus_number ? "اتوبوس {$trip->bus_number}" : null,
            $trip->trip_code,
        ])));

        return [
            'id' => $trip->id,
            'trip_code' => $trip->trip_code,
            'label' => $label,
            'route' => $trip->route,
            'departure_date' => $departureDate,
            'departure_time' => $departureTime,
            'arrival_time' => $formatClock($trip->arrival_time),
            'bus_number' => $trip->bus_number,
            'bus_type' => $trip->bus_type,
            'price' => $trip->price,
            'schedule_id' => $trip->schedule_id,
            'bookings_count' => $bookingsCount,
            'pending_bookings_count' => $trip->pending_bookings_count ?? 0,
            'confirmed_bookings_count' => $trip->confirmed_bookings_count ?? 0,
            'cancelled_bookings_count' => $trip->cancelled_bookings_count ?? 0,
            'total_bookings_count' => $trip->total_bookings_count ?? $bookingsCount,
            'available_seats' => $availableSeats,
            'total_seats' => $totalSeats,
            'occupancy_rate' => $occupancyRate,
            'status' => $status,
            'status_label' => $statusLabels[$status] ?? $statusLabels['scheduled'],
            'is_recurring' => (bool) $trip->schedule_id,
            'departure_terminal_id' => $trip->departure_terminal_id,
            'arrival_terminal_id' => $trip->arrival_terminal_id,
            'search_blob' => mb_strtolower(implode(' ', array_filter([
                $trip->trip_code,
                $origin,
                $destination,
                $trip->route?->originCity?->name_en,
                $trip->route?->destinationCity?->name_en,
                $trip->route?->originCity?->code,
                $trip->route?->destinationCity?->code,
                $departureDate,
                $departureTime,
                $trip->bus_number,
                $trip->bus_type,
                $status,
                $statusLabels[$status] ?? null,
            ])), 'UTF-8'),
        ];
    }

    public function create()
    {
        $companyId = Auth::user()->company_id;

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
            'departure_date' => $request->boolean('is_recurring') ? 'nullable|date|after_or_equal:today' : 'required|date|after_or_equal:today',
            'departure_time' => 'required|date_format:H:i',
            'arrival_time' => 'required|date_format:H:i|after:departure_time',
            'departure_terminal_id' => 'required|exists:terminals,id',
            'arrival_terminal_id' => 'required|exists:terminals,id|different:departure_terminal_id',
            'is_recurring' => 'nullable|boolean',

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
            'is_online_booking' => 'nullable|boolean',
            'is_agency_booking' => 'nullable|boolean',
            'allow_cancellation' => 'nullable|boolean',

            // Step 6: Status
            'status' => 'required|in:draft,published',

            // Seat Configurations
            'seat_config' => 'nullable|array',
            'seat_config.*' => 'nullable|array',
            'seat_config.*.price' => 'nullable|numeric|min:0',
            'seat_config.*.type' => 'nullable|string|in:standard,vip,accessible',
            'seat_config.*.status' => 'nullable|string|in:free,blocked',
        ]);

        // Generate trip code
        $tripCode = 'TRP' . date('Ymd') . strtoupper(substr(md5(uniqid()), 0, 4));

        // CRITICAL FIX: Create trip without triggering TripObserver
        // We'll create seats manually with custom configuration
        $trip = Trip::withoutEvents(function () use ($request, $tripCode) {
            return Trip::create([
                'company_id' => Auth::user()->company_id,
                'route_id' => $request->route_id,
                'vehicle_id' => $request->vehicle_id,
                'driver_id' => $request->driver_id,
                'co_driver_id' => $request->co_driver_id,
                'trip_code' => $tripCode,
                'bus_number' => $request->bus_number,
                'bus_type' => $request->bus_type,
                'departure_time' => $request->departure_time,
                'arrival_time' => $request->arrival_time,
                'departure_date' => $request->departure_date ?? now()->toDateString(), // Default to today if not provided
                'departure_terminal_id' => $request->departure_terminal_id,
                'arrival_terminal_id' => $request->arrival_terminal_id,
                'price' => $request->price,
                'base_price' => $request->base_price ?? $request->price,
                'child_price' => $request->child_price,
                'senior_price' => $request->senior_price,
                'student_price' => $request->student_price,
                'tax_percentage' => $request->tax_percentage,
                'agent_commission_percent' => $request->filled('agent_commission_percent')
                    ? $request->input('agent_commission_percent')
                    : 5,
                'total_seats' => $request->total_seats,
                'available_seats' => $request->total_seats,
                'cancellation_hours' => $request->cancellation_hours ?? 24,
                'notes_public' => $request->notes_public,
                'refund_rules' => $request->refund_rules,
                'is_online_booking' => $request->boolean('is_online_booking', true),
                'is_agency_booking' => $request->boolean('is_agency_booking', true),
                'allow_cancellation' => $request->boolean('allow_cancellation', true),
                'trip_type' => $request->trip_type,
                'trip_title' => $request->trip_title,
                'notes_internal' => $request->notes_internal,
                'is_active' => $request->status === 'published',
                'status' => $request->status === 'published' ? 'scheduled' : 'draft',
            ]);
        });

        // Normalize seat_config to only include non-standard types
        $normalizedSeatConfig = collect($request->input('seat_config', []))
            ->mapWithKeys(function ($config, $seatNumber) {
                if (!is_array($config)) {
                    return [];
                }

                $normalized = [];

                if (array_key_exists('price', $config) && $config['price'] !== '' && $config['price'] !== null) {
                    $normalized['price'] = (float) $config['price'];
                }

                // Only include type if it's not 'standard' (VIP or accessible)
                if (!empty($config['type']) && $config['type'] !== 'standard') {
                    $normalized['type'] = $config['type'];
                }

                if (!empty($config['status']) && $config['status'] === 'blocked') {
                    $normalized['status'] = 'blocked';
                }

                return !empty($normalized) ? [(int) $seatNumber => $normalized] : [];
            })
            ->toArray();

        // Create seats for the trip using TripSeat model (without triggering observer)
        $this->createSeatsForTrip($trip, $request->total_seats, $request->price, $normalizedSeatConfig);

        // Handle recurring trips - create TripSchedule if is_recurring is true
        if ($request->boolean('is_recurring')) {
            // Find vehicle_type_id by matching bus_type
            $vehicleType = VehicleType::where('name', $request->bus_type)->first();

            if (!$vehicleType) {
                // If no matching vehicle type found, create a default one
                $vehicleType = VehicleType::firstOrCreate(
                    ['name' => $request->bus_type],
                    [
                        'name_en' => $request->bus_type,
                        'min_capacity' => 1,
                        'max_capacity' => $request->total_seats,
                        'base_price_multiplier' => 1.00,
                        'is_active' => true
                    ]
                );
            }

            // Create a recurring schedule with daily recurrence
            $schedule = TripSchedule::create([
                'operator_id' => Auth::user()->company_id,
                'route_id' => $request->route_id,
                'vehicle_type_id' => $vehicleType->id,
                'departure_terminal_id' => $request->departure_terminal_id,
                'arrival_terminal_id' => $request->arrival_terminal_id,
                'departure_time' => $request->departure_time,
                'arrival_estimated_time' => $request->arrival_time,
                'days_of_week' => [0, 1, 2, 3, 4, 5, 6], // All days of the week
                'recurrence_type' => 'daily',
                'base_price' => $request->price,
                'commission_percent' => $request->filled('agent_commission_percent')
                    ? $request->input('agent_commission_percent')
                    : 5,
                'notes' => $request->notes_internal,
                'is_active' => true,
                'valid_from' => $request->departure_date ?? now(),
            ]);

            // Link the trip to the schedule
            $trip->update(['schedule_id' => $schedule->id, 'vehicle_type_id' => $vehicleType->id]);
        }

        $message = $request->status === 'published'
            ? 'سفر با موفقیت ایجاد و منتشر شد.' . ($request->boolean('is_recurring') ? ' (سفر همیشگی فعال شد)' : '')
            : 'سفر به عنوان پیش‌نویس ذخیره شد.';

        return redirect()->route('transport.trips.upcoming')
            ->with('success', $message);
    }

    public function show(Trip $trip)
    {
        if ($trip->company_id !== Auth::user()->company_id) {
            abort(403, 'شما دسترسی به این سفر ندارید.');
        }

        $trip->load(['route.originCity', 'route.destinationCity', 'vehicle', 'tripSeats', 'bookings']);

        return Inertia::render('Transport/Trips/Show', [
            'trip' => $trip
        ]);
    }

    public function edit(Trip $trip)
    {
        $companyId = Auth::user()->company_id;

        if ($trip->company_id !== $companyId) {
            abort(403, 'شما دسترسی به این سفر ندارید.');
        }

        $trip->load(['route.originCity', 'route.destinationCity', 'vehicle', 'tripSeats' => function ($query) {
            $query->orderBy('seat_no');
        }]);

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

        $terminals = Terminal::byCompany($companyId)
            ->active()
            ->with('city')
            ->get();

        $basePrice = $trip->base_price ?? $trip->price;
        $seatConfig = [];

        foreach ($trip->tripSeats as $seat) {
            $metadata = $seat->seat_metadata ?? [];
            $config = [];

            $seatType = $metadata['type'] ?? 'standard';
            if ($seatType !== 'standard') {
                $config['type'] = $seatType;
            }

            $seatPrice = $metadata['price'] ?? $basePrice;
            if ($seatPrice !== null && $basePrice !== null && (float) $seatPrice !== (float) $basePrice) {
                $config['price'] = (float) $seatPrice;
            }

            if ($seat->status === 'blocked') {
                $config['status'] = 'blocked';
            }

            if (!empty($config)) {
                $seatConfig[$seat->seat_no] = $config;
            }
        }

        $tripData = $trip->toArray();
        $tripData['seat_config'] = $seatConfig;
        $tripData['is_recurring'] = (bool) $trip->schedule_id;

        return Inertia::render('Transport/Trips/Edit', [
            'trip' => $tripData,
            'routes' => $routes,
            'vehicles' => $vehicles,
            'drivers' => $drivers,
            'terminals' => $terminals,
        ]);
    }

    public function update(Request $request, Trip $trip)
    {
        $companyId = Auth::user()->company_id;

        if ($trip->company_id !== $companyId) {
            abort(403, 'شما دسترسی به این سفر ندارید.');
        }

        $priceForRules = $request->input('price');
        $maxPriceRule = $priceForRules !== null
            ? 'nullable|numeric|min:0|max:' . $priceForRules
            : 'nullable|numeric|min:0';

        $validated = $request->validate([
            'route_id' => 'required|exists:routes,id',
            'trip_type' => 'required|in:one_way,round_trip,charter',
            'trip_title' => 'nullable|string|max:255',
            'notes_internal' => 'nullable|string|max:1000',
            'vehicle_id' => 'required|exists:vehicles,id',
            'driver_id' => 'nullable|exists:drivers,id',
            'co_driver_id' => 'nullable|exists:drivers,id',
            'bus_number' => 'required|string|max:50',
            'bus_type' => 'required|string|max:100',
            'total_seats' => 'required|integer|min:1|max:100',
            'departure_date' => $request->boolean('is_recurring')
                ? 'nullable|date|after_or_equal:today'
                : 'required|date|after_or_equal:today',
            'departure_time' => 'required|date_format:H:i',
            'arrival_time' => 'required|date_format:H:i|after:departure_time',
            'departure_terminal_id' => 'required|exists:terminals,id',
            'arrival_terminal_id' => 'required|exists:terminals,id|different:departure_terminal_id',
            'is_recurring' => 'nullable|boolean',
            'price' => 'required|numeric|min:0|max:1000000',
            'base_price' => 'nullable|numeric|min:0',
            'child_price' => $maxPriceRule,
            'senior_price' => $maxPriceRule,
            'student_price' => $maxPriceRule,
            'tax_percentage' => 'nullable|numeric|min:0|max:100',
            'agent_commission_percent' => 'nullable|numeric|min:0|max:50',
            'cancellation_hours' => 'nullable|integer|min:1|max:168',
            'notes_public' => 'nullable|string|max:1000',
            'refund_rules' => 'nullable|string|max:1000',
            'status' => 'required|in:draft,published',
            'is_online_booking' => 'nullable|boolean',
            'is_agency_booking' => 'nullable|boolean',
            'allow_cancellation' => 'nullable|boolean',
            'seat_config' => 'nullable|array',
            'seat_config.*' => 'nullable|array',
            'seat_config.*.price' => 'nullable|numeric|min:0',
            'seat_config.*.type' => 'nullable|string|in:standard,vip,accessible',
            'seat_config.*.status' => 'nullable|string|in:free,blocked',
        ]);

        $normalizedSeatConfig = collect($request->input('seat_config', []))
            ->mapWithKeys(function ($config, $seatNumber) use ($validated) {
                if (!is_array($config)) {
                    return [];
                }

                $normalized = [];

                if (array_key_exists('price', $config) && $config['price'] !== '' && $config['price'] !== null) {
                    $normalized['price'] = (float) $config['price'];
                }

                if (!empty($config['type']) && $config['type'] !== 'standard') {
                    $normalized['type'] = $config['type'];
                }

                if (!empty($config['status']) && $config['status'] === 'blocked') {
                    $normalized['status'] = 'blocked';
                }

                return !empty($normalized)
                    ? [(int) $seatNumber => $normalized]
                    : [];
            })
            ->toArray();

        $basePrice = $validated['base_price'] ?? $validated['price'];

        $currentDepartureDate = $trip->departure_date instanceof Carbon
            ? $trip->departure_date->format('Y-m-d')
            : ($trip->departure_date ?? null);

        $departureDateValue = $request->boolean('is_recurring')
            ? ($request->input('departure_date') ?: $currentDepartureDate ?: now()->toDateString())
            : $validated['departure_date'];

        DB::transaction(function () use ($trip, $request, $validated, $normalizedSeatConfig, $basePrice, $departureDateValue, $companyId) {
            $trip->update([
                'route_id' => $validated['route_id'],
                'vehicle_id' => $validated['vehicle_id'],
                'driver_id' => $request->input('driver_id'),
                'co_driver_id' => $request->input('co_driver_id'),
                'trip_type' => $validated['trip_type'],
                'trip_title' => $validated['trip_title'] ?? null,
                'notes_internal' => $validated['notes_internal'] ?? null,
                'bus_number' => $validated['bus_number'],
                'bus_type' => $validated['bus_type'],
                'total_seats' => (int) $validated['total_seats'],
                'departure_time' => $validated['departure_time'],
                'arrival_time' => $validated['arrival_time'],
                'departure_date' => $departureDateValue,
                'departure_terminal_id' => $validated['departure_terminal_id'],
                'arrival_terminal_id' => $validated['arrival_terminal_id'],
                'price' => $validated['price'],
                'base_price' => $validated['base_price'] ?? $validated['price'],
                'child_price' => $request->input('child_price'),
                'senior_price' => $request->input('senior_price'),
                'student_price' => $request->input('student_price'),
                'tax_percentage' => $request->input('tax_percentage'),
                'agent_commission_percent' => $request->input('agent_commission_percent'),
                'cancellation_hours' => $request->input('cancellation_hours') ?? 24,
                'notes_public' => $request->input('notes_public'),
                'refund_rules' => $request->input('refund_rules'),
                'is_online_booking' => $request->boolean('is_online_booking', true),
                'is_agency_booking' => $request->boolean('is_agency_booking', true),
                'allow_cancellation' => $request->boolean('allow_cancellation', true),
                'is_active' => $validated['status'] === 'published',
                'status' => $validated['status'] === 'published' ? 'scheduled' : 'draft',
            ]);

            if ($request->boolean('is_recurring')) {
                $vehicleType = VehicleType::firstOrCreate(
                    ['name' => $validated['bus_type']],
                    [
                        'name_en' => $validated['bus_type'],
                        'min_capacity' => 1,
                        'max_capacity' => (int) $validated['total_seats'],
                        'base_price_multiplier' => 1.00,
                        'is_active' => true,
                    ]
                );

                $scheduleData = [
                    'route_id' => $validated['route_id'],
                    'vehicle_type_id' => $vehicleType->id,
                    'departure_terminal_id' => $validated['departure_terminal_id'],
                    'arrival_terminal_id' => $validated['arrival_terminal_id'],
                    'departure_time' => $validated['departure_time'],
                    'arrival_estimated_time' => $validated['arrival_time'],
                    'base_price' => $validated['price'],
                    'commission_percent' => $request->input('agent_commission_percent') ?? 0.00,
                    'notes' => $request->input('notes_internal'),
                    'is_active' => true,
                    'valid_from' => $request->input('departure_date') ?: $departureDateValue,
                ];

                if ($trip->schedule_id) {
                    $schedule = TripSchedule::find($trip->schedule_id);
                    if ($schedule) {
                        $schedule->update($scheduleData);
                    } else {
                        $schedule = TripSchedule::create(array_merge($scheduleData, [
                            'operator_id' => $companyId,
                        ]));
                        $trip->update(['schedule_id' => $schedule->id]);
                    }
                } else {
                    $schedule = TripSchedule::create(array_merge($scheduleData, [
                        'operator_id' => $companyId,
                        'days_of_week' => [0, 1, 2, 3, 4, 5, 6],
                        'recurrence_type' => 'daily',
                    ]));
                    $trip->update(['schedule_id' => $schedule->id]);
                }

                $trip->update(['vehicle_type_id' => $vehicleType->id]);
            } else {
                if ($trip->schedule_id) {
                    TripSchedule::where('id', $trip->schedule_id)->update(['is_active' => false]);
                    $trip->update([
                        'schedule_id' => null,
                        'vehicle_type_id' => null,
                    ]);
                }
            }

            $trip->refresh();
            $existingSeats = $trip->tripSeats()->orderBy('seat_no')->get();

            if ($existingSeats->count() !== (int) $validated['total_seats']) {
                $hasActiveSeats = $trip->tripSeats()
                    ->whereIn('status', ['hold', 'paid', 'booked'])
                    ->exists();
                // FK RESTRICT: even cancelled bookings still reference trip_seats.seat_id
                $hasAnyBookings = $trip->bookings()->exists();

                if ($hasActiveSeats || $hasAnyBookings) {
                    throw ValidationException::withMessages([
                        'total_seats' => 'امکان تغییر تعداد صندلی‌ها وجود ندارد زیرا برای این سفر بلیت ثبت شده است.',
                    ]);
                }

                $trip->tripSeats()->delete();
                $trip->refresh();

                $this->createSeatsForTrip($trip, (int) $validated['total_seats'], (float) $validated['price'], $normalizedSeatConfig);
            } else {
                foreach ($existingSeats as $seat) {
                    $seatNumber = (int) $seat->seat_no;
                    $config = $normalizedSeatConfig[$seatNumber] ?? null;

                    $metadata = $seat->seat_metadata ?? [];
                    $newType = $config['type'] ?? ($metadata['type'] ?? 'standard');
                    $newPrice = $config['price'] ?? ($metadata['price'] ?? $basePrice);

                    $metadata['type'] = $newType;
                    $metadata['price'] = $newPrice;
                    $metadata['accessible'] = $newType === 'accessible';
                    $metadata['power_outlet'] = $newType === 'vip';
                    $metadata['wifi'] = $newType === 'vip';
                    $metadata['amenities'] = $newType === 'vip'
                        ? ['power', 'wifi', 'extra_legroom']
                        : ($newType === 'accessible' ? ['accessible'] : []);

                    if ($config && isset($config['status'])) {
                        if (in_array($seat->status, ['free', 'blocked'])) {
                            $seat->status = $config['status'];
                        }
                    } elseif ($seat->status === 'blocked') {
                        $seat->status = 'free';
                    }

                    $seat->seat_metadata = $metadata;
                    $seat->save();
                }
            }

            $trip->refresh();
            $trip->updateSeatAvailability();
        });

        return redirect()
            ->route('transport.trips.upcoming')
            ->with('success', 'سفر با موفقیت به‌روزرسانی شد.');
    }

    public function cancel(Request $request, Trip $trip)
    {
        $companyId = Auth::user()->company_id;

        // Verify trip belongs to company
        if ($trip->company_id !== $companyId) {
            return back()->withErrors(['trip' => 'شما دسترسی به این سفر ندارید.']);
        }

        // Get dates from request
        $dates = $request->input('dates', []);
        $isRecurring = $request->boolean('is_recurring');

        $autoCancelledBookings = 0;
        $failedBookingCancellations = 0;

        $op = $this->operationLogger->start('TransportTripController', 'cancel', [
            'company_id' => $companyId,
            'entity_type' => 'trip',
            'entity_id' => $trip->id,
            'request_meta' => [
                'trip_id' => $trip->id,
                'dates' => $dates,
                'is_recurring' => $isRecurring,
            ],
        ]);

        // Log for debugging
        Log::info('Trip cancellation started', [
            'trip_id' => $trip->id,
            'trip_departure_date' => $trip->departure_date,
            'trip_status' => $trip->status,
            'dates' => $dates,
            'is_recurring' => $isRecurring,
            'has_bookings' => $trip->bookings()->whereIn('status', ['pending', 'confirmed'])->count()
        ]);

        if ($isRecurring && $trip->schedule_id) {
            // Handle recurring trip cancellation for specific dates
            if (empty($dates) || !is_array($dates)) {
                return back()->withErrors(['dates' => 'لطفاً حداقل یک تاریخ برای لغو انتخاب کنید.']);
            }

            // Get schedule
            $schedule = TripSchedule::find($trip->schedule_id);
            if (!$schedule) {
                return back()->withErrors(['schedule' => 'برنامه سفر یافت نشد.']);
            }

            // Get or create exception dates in schedule metadata
            $scheduleMetadata = $schedule->custom_schedule ?? [];
            $exceptionDates = $scheduleMetadata['exception_dates'] ?? [];

            $cancelledCount = 0;
            $skippedCount = 0;
            $tripDepartureDateStr = $trip->departure_date instanceof Carbon
                ? $trip->departure_date->format('Y-m-d')
                : (string)$trip->departure_date;

            Log::info('Recurring trip cancellation started', [
                'trip_id' => $trip->id,
                'trip_departure_date' => $tripDepartureDateStr,
                'selected_dates' => $dates,
                'schedule_id' => $schedule->id
            ]);

            // Check if selected trip should be cancelled (only if its date is in the cancel dates)
            // For recurring trips, only cancel the selected trip if its date matches one of the selected dates
            $shouldCancelSelectedTrip = false;

            Log::info('Checking if selected trip should be cancelled', [
                'trip_id' => $trip->id,
                'trip_departure_date_str' => $tripDepartureDateStr,
                'dates_to_check' => $dates,
            ]);

            foreach ($dates as $date) {
                $normalizedDate = Carbon::parse($date)->format('Y-m-d');
                $normalizedTripDate = Carbon::parse($tripDepartureDateStr)->format('Y-m-d');

                Log::info('Comparing dates', [
                    'original_date' => $date,
                    'normalized_date' => $normalizedDate,
                    'trip_date' => $normalizedTripDate,
                    'match' => $normalizedDate === $normalizedTripDate
                ]);

                if ($normalizedDate === $normalizedTripDate) {
                    $shouldCancelSelectedTrip = true;
                    Log::info('Date match found - trip will be cancelled', [
                        'trip_id' => $trip->id,
                        'matched_date' => $normalizedDate
                    ]);
                    break;
                }
            }

            Log::info('Should cancel selected trip?', [
                'trip_id' => $trip->id,
                'should_cancel' => $shouldCancelSelectedTrip,
                'current_status' => $trip->status
            ]);

            // Cancel the selected trip ONLY if its date matches one of the cancel dates
            // Don't cancel it if dates don't match (user wants to cancel trips on different dates)
            if ($shouldCancelSelectedTrip && $trip->status !== 'cancelled') {
                $bookingsCount = $trip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();

                Log::info('Attempting to cancel trip', [
                    'trip_id' => $trip->id,
                    'bookings_count' => $bookingsCount,
                    'current_status' => $trip->status
                ]);

                if ($bookingsCount > 0) {
                    $autoResult = $this->cancelBookingsForTrip($trip, 'لغو سفر همیشگی توسط اپراتور');
                    $autoCancelledBookings += $autoResult['cancelled'];
                    $failedBookingCancellations += $autoResult['failed'];
                    $bookingsCount = $trip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();
                }

                if ($bookingsCount === 0) {
                    $updateResult = $trip->update([
                        'status' => 'cancelled',
                        'updated_by' => Auth::id()
                    ]);

                    Log::info('Trip update executed', [
                        'trip_id' => $trip->id,
                        'update_result' => $updateResult,
                        'status_before' => $trip->getOriginal('status'),
                        'status_after' => $trip->fresh()->status
                    ]);

                    // Release all seats
                    $seatsUpdated = $trip->tripSeats()->update([
                        'status' => 'free',
                        'booking_id' => null,
                        'hold_token' => null,
                        'hold_expires_at' => null,
                        'held_by_agency_id' => null
                    ]);

                    Log::info('Seats released', [
                        'trip_id' => $trip->id,
                        'seats_updated' => $seatsUpdated
                    ]);

                    $trip->updateSeatAvailability();
                    $cancelledCount++;

                    // Verify trip is actually cancelled in database
                    $verifiedTrip = Trip::find($trip->id);
                    Log::info('Trip cancellation verified', [
                        'trip_id' => $trip->id,
                        'verified_status' => $verifiedTrip ? $verifiedTrip->status : 'TRIP_NOT_FOUND',
                        'verified_company_id' => $verifiedTrip ? $verifiedTrip->company_id : null,
                        'expected_company_id' => $companyId
                    ]);
                } else {
                    $skippedCount++;
                    Log::warning('Selected recurring trip skipped due to remaining bookings', [
                        'trip_id' => $trip->id,
                        'bookings_count' => $bookingsCount
                    ]);
                }
            } else {
                Log::warning('Trip not cancelled - conditions not met', [
                    'trip_id' => $trip->id,
                    'should_cancel' => $shouldCancelSelectedTrip,
                    'current_status' => $trip->status,
                    'reason' => !$shouldCancelSelectedTrip ? 'Date not matched' : 'Already cancelled'
                ]);
            }

            // Add dates to exception list (prevent trip generation on these dates)
            foreach ($dates as $date) {
                // Normalize date - ensure it's in Y-m-d format
                try {
                    $normalizedDate = Carbon::parse($date)->format('Y-m-d');
                } catch (\Exception $e) {
                    Log::error('Failed to parse date', [
                        'date' => $date,
                        'error' => $e->getMessage()
                    ]);
                    continue; // Skip invalid dates
                }

                Log::info('Processing cancellation date', [
                    'original_date' => $date,
                    'normalized_date' => $normalizedDate,
                    'schedule_id' => $trip->schedule_id
                ]);

                if (!in_array($normalizedDate, $exceptionDates)) {
                    $exceptionDates[] = $normalizedDate;
                }

                // Cancel existing trips for these dates (only if they exist)
                // Search without excluding cancelled status to find already cancelled trips too
                // First check if any trip exists for this date and schedule
                $allTripsForDate = Trip::where('schedule_id', $trip->schedule_id)
                    ->whereDate('departure_date', $normalizedDate)
                    ->get();

                Log::info('All trips lookup for date', [
                    'date' => $normalizedDate,
                    'schedule_id' => $trip->schedule_id,
                    'total_trips_found' => $allTripsForDate->count(),
                    'trips_info' => $allTripsForDate->map(function($t) {
                        return [
                            'id' => $t->id,
                            'status' => $t->status,
                            'departure_date' => $t->departure_date
                        ];
                    })->toArray()
                ]);

                $existingTrip = Trip::where('schedule_id', $trip->schedule_id)
                    ->whereDate('departure_date', $normalizedDate)
                    ->where('id', '!=', $trip->id) // Don't cancel the selected trip again
                    ->first();

                Log::info('Existing trip lookup (excluding selected trip)', [
                    'date' => $normalizedDate,
                    'schedule_id' => $trip->schedule_id,
                    'selected_trip_id' => $trip->id,
                    'found_trip' => $existingTrip ? $existingTrip->id : null,
                    'trip_date' => $existingTrip ? $existingTrip->departure_date : null,
                    'trip_status' => $existingTrip ? $existingTrip->status : null
                ]);

                if ($existingTrip) {
                    // If trip is already cancelled, just count it
                    if ($existingTrip->status === 'cancelled') {
                        Log::info('Trip already cancelled, skipping', [
                            'trip_id' => $existingTrip->id,
                            'date' => $normalizedDate
                        ]);
                        $cancelledCount++;
                        continue;
                    }

                    // Check if trip has bookings
                    $bookingsCount = $existingTrip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();
                    if ($bookingsCount > 0) {
                        $autoResult = $this->cancelBookingsForTrip($existingTrip, 'لغو سفر برنامه‌ای در تاریخ استثنا');
                        $autoCancelledBookings += $autoResult['cancelled'];
                        $failedBookingCancellations += $autoResult['failed'];
                        $bookingsCount = $existingTrip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();
                    }

                    if ($bookingsCount > 0) {
                        $skippedCount++;
                        Log::warning('Existing trip skipped due to remaining bookings', [
                            'trip_id' => $existingTrip->id,
                            'date' => $normalizedDate,
                            'bookings_count' => $bookingsCount
                        ]);
                        continue; // Skip this date if bookings still exist
                    }

                    // Cancel the trip for this date
                    $updateResult = $existingTrip->update([
                        'status' => 'cancelled',
                        'updated_by' => Auth::id()
                    ]);

                    Log::info('Existing recurring trip cancelled', [
                        'trip_id' => $existingTrip->id,
                        'date' => $normalizedDate,
                        'update_result' => $updateResult,
                        'status_before' => $existingTrip->getOriginal('status'),
                        'status_after' => $existingTrip->fresh()->status
                    ]);

                    // Release all seats
                    $seatsUpdated = $existingTrip->tripSeats()->update([
                        'status' => 'free',
                        'booking_id' => null,
                        'hold_token' => null,
                        'hold_expires_at' => null,
                        'held_by_agency_id' => null
                    ]);

                    Log::info('Seats released for existing trip', [
                        'trip_id' => $existingTrip->id,
                        'seats_updated' => $seatsUpdated
                    ]);

                    $existingTrip->updateSeatAvailability();
                    $cancelledCount++;

                    // Verify cancellation
                    $verifiedTrip = Trip::find($existingTrip->id);
                    Log::info('Existing trip cancellation verified', [
                        'trip_id' => $existingTrip->id,
                        'verified_status' => $verifiedTrip ? $verifiedTrip->status : 'TRIP_NOT_FOUND',
                        'verified_company_id' => $verifiedTrip ? $verifiedTrip->company_id : null
                    ]);
                } else {
                    // Trip doesn't exist yet - this is expected for future dates
                    // The exception_dates will prevent it from being created
                    Log::info('No trip found for date (will be prevented by exception_dates)', [
                        'date' => $normalizedDate,
                        'schedule_id' => $trip->schedule_id
                    ]);
                    // Note: We don't increment cancelledCount here because there's no trip to cancel
                    // But exception_dates will prevent future trip creation
                }
            }

            // Update schedule with exception dates
            $scheduleMetadata['exception_dates'] = array_unique($exceptionDates);
            $scheduleUpdateResult = $schedule->update(['custom_schedule' => $scheduleMetadata]);

            Log::info('Schedule exception dates updated', [
                'schedule_id' => $schedule->id,
                'update_result' => $scheduleUpdateResult,
                'exception_dates_count' => count($exceptionDates),
                'exception_dates' => $exceptionDates
            ]);

            // Verify cancelled trips in database after cancellation
            $allCancelledTripsForSchedule = Trip::where('schedule_id', $trip->schedule_id)
                ->where('status', 'cancelled')
                ->whereIn('departure_date', array_map(function($date) {
                    return Carbon::parse($date)->format('Y-m-d');
                }, $dates))
                ->get();

            Log::info('Verification: All cancelled trips for selected dates', [
                'schedule_id' => $trip->schedule_id,
                'selected_dates' => $dates,
                'cancelled_trips_found' => $allCancelledTripsForSchedule->count(),
                'cancelled_trips' => $allCancelledTripsForSchedule->map(function($t) {
                    return [
                        'id' => $t->id,
                        'departure_date' => $t->departure_date,
                        'status' => $t->status,
                        'company_id' => $t->company_id
                    ];
                })->toArray()
            ]);

            // Also check all cancelled trips for this company
            $allCancelledTripsForCompany = Trip::where('company_id', $companyId)
                ->where('status', 'cancelled')
                ->count();

            Log::info('Verification: Total cancelled trips for company', [
                'company_id' => $companyId,
                'total_cancelled_trips' => $allCancelledTripsForCompany
            ]);

            Log::info('Recurring trip cancellation completed', [
                'cancelled_count' => $cancelledCount,
                'skipped_count' => $skippedCount,
                'exception_dates' => $exceptionDates
            ]);

            $message = "{$cancelledCount} سفر لغو شد.";
            if ($skippedCount > 0) {
                $message .= " {$skippedCount} تاریخ به دلیل وجود رزرو نادیده گرفته شد.";
            }
            if ($autoCancelledBookings > 0) {
                $message .= " {$autoCancelledBookings} رزرو به صورت خودکار لغو شد.";
            }
            if ($failedBookingCancellations > 0) {
                $message .= " لغو خودکار {$failedBookingCancellations} رزرو با خطا مواجه شد.";
            }
            if (count($exceptionDates) > 0) {
                $message .= " " . count($exceptionDates) . " تاریخ به لیست استثناء‌ها اضافه شد.";
            }
            if ($autoCancelledBookings > 0) {
                $message .= " {$autoCancelledBookings} رزرو به صورت خودکار لغو شد.";
            }
            if ($failedBookingCancellations > 0) {
                $message .= " لغو خودکار {$failedBookingCancellations} رزرو با خطا مواجه شد.";
            }

            $this->operationLogger->success($op, [
                'cancelled_count' => $cancelledCount,
                'skipped_count' => $skippedCount,
                'auto_cancelled_bookings' => $autoCancelledBookings,
                'failed_booking_cancellations' => $failedBookingCancellations,
            ], ['entity_type' => 'trip', 'entity_id' => $trip->id]);

            return redirect()->route('transport.trips.cancelled')
                ->with('success', $message);
        } else {
            // Handle regular trip cancellation
            // For non-recurring trips, if dates array is empty or doesn't include the trip date,
            // we should still cancel the selected trip since user selected it
            $cancelledCount = 0;
            $skippedCount = 0;
            $tripCancelled = false;

            Log::info('Non-recurring trip cancellation', [
                'trip_id' => $trip->id,
                'dates_provided' => $dates,
                'is_empty_dates' => empty($dates) || !is_array($dates),
                'trip_status' => $trip->status,
                'trip_departure_date' => $trip->departure_date
            ]);

            // If dates array is empty or null, just cancel the selected trip
            if (empty($dates) || !is_array($dates)) {
                // Check if trip has bookings
                $bookingsCount = $trip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();

                Log::info('No dates provided - cancelling selected trip', [
                    'trip_id' => $trip->id,
                    'bookings_count' => $bookingsCount
                ]);

                if ($bookingsCount > 0) {
                    $autoResult = $this->cancelBookingsForTrip($trip, 'لغو سفر توسط اپراتور (بدون تاریخ)');
                    $autoCancelledBookings += $autoResult['cancelled'];
                    $failedBookingCancellations += $autoResult['failed'];
                    $bookingsCount = $trip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();
                }

                if ($bookingsCount > 0) {
                    Log::warning('Trip cancellation blocked - bookings remained after auto cancellation attempt', [
                        'trip_id' => $trip->id,
                        'bookings_count' => $bookingsCount
                    ]);
                    $this->operationLogger->fail($op, 'لغو خودکار رزروها با خطا مواجه شد', [
                        'trip_id' => $trip->id,
                        'bookings_count' => $bookingsCount,
                    ]);
                    return back()->withErrors(['trip' => 'لغو خودکار رزروها با خطا مواجه شد. لطفاً مجدداً تلاش کنید.']);
                }

                // Cancel the trip directly
                if ($trip->status !== 'cancelled') {
                    $updateResult = $trip->update([
                        'status' => 'cancelled',
                        'updated_by' => Auth::id()
                    ]);

                    Log::info('Trip cancelled (no dates provided)', [
                        'trip_id' => $trip->id,
                        'update_result' => $updateResult,
                        'status_before' => $trip->getOriginal('status'),
                        'status_after' => $trip->fresh()->status
                    ]);

                    // Release all seats
                    $seatsUpdated = $trip->tripSeats()->update([
                        'status' => 'free',
                        'booking_id' => null,
                        'hold_token' => null,
                        'hold_expires_at' => null,
                        'held_by_agency_id' => null
                    ]);

                    Log::info('Seats released for non-recurring trip', [
                        'trip_id' => $trip->id,
                        'seats_updated' => $seatsUpdated
                    ]);

                    // Update trip availability
                    $trip->updateSeatAvailability();
                    $cancelledCount = 1;

                    // Verify cancellation
                    $verifiedTrip = Trip::find($trip->id);
                    Log::info('Non-recurring trip cancellation verified', [
                        'trip_id' => $trip->id,
                        'verified_status' => $verifiedTrip ? $verifiedTrip->status : 'TRIP_NOT_FOUND',
                        'verified_company_id' => $verifiedTrip ? $verifiedTrip->company_id : null,
                        'expected_company_id' => $companyId
                    ]);
                } else {
                    Log::warning('Trip already cancelled', [
                        'trip_id' => $trip->id,
                        'current_status' => $trip->status
                    ]);
                }

                $message = 'سفر با موفقیت لغو شد.';
                if ($autoCancelledBookings > 0) {
                    $message .= " {$autoCancelledBookings} رزرو به صورت خودکار لغو شد.";
                }
                if ($failedBookingCancellations > 0) {
                    $message .= " لغو خودکار {$failedBookingCancellations} رزرو با خطا مواجه شد.";
                }

                $this->operationLogger->success($op, [
                    'cancelled_count' => 1,
                    'auto_cancelled_bookings' => $autoCancelledBookings,
                    'failed_booking_cancellations' => $failedBookingCancellations,
                ], ['entity_type' => 'trip', 'entity_id' => $trip->id]);

                return redirect()->route('transport.trips.cancelled')
                    ->with('success', $message);
            }

            // For non-recurring trips, cancel the selected trip if it matches any of the selected dates
            // or if user wants to cancel the trip regardless of date
            foreach ($dates as $cancelDate) {
                // Normalize dates for comparison (handle string vs Carbon)
                // departure_date is cast to 'date' so it returns a Carbon instance
                $tripDepartureDateStr = $trip->departure_date instanceof Carbon
                    ? $trip->departure_date->format('Y-m-d')
                    : (string)$trip->departure_date;

                // cancelDate comes from request as string (YYYY-MM-DD)
                $normalizedCancelDate = is_string($cancelDate)
                    ? $cancelDate
                    : ($cancelDate instanceof Carbon
                        ? $cancelDate->format('Y-m-d')
                        : (string)$cancelDate);

                // Ensure both are in Y-m-d format for comparison
                $normalizedCancelDate = Carbon::parse($normalizedCancelDate)->format('Y-m-d');
                $tripDepartureDateStr = Carbon::parse($tripDepartureDateStr)->format('Y-m-d');

                Log::info('Comparing dates', [
                    'cancel_date' => $cancelDate,
                    'normalized_cancel_date' => $normalizedCancelDate,
                    'trip_departure_date' => $trip->departure_date,
                    'trip_departure_date_str' => $tripDepartureDateStr,
                    'match' => $normalizedCancelDate === $tripDepartureDateStr
                ]);

                // Check if date matches the trip's departure date
                if ($normalizedCancelDate === $tripDepartureDateStr) {
                    // Cancel the current trip
                    if ($trip->status === 'cancelled') {
                        $skippedCount++;
                        $tripCancelled = true;
                        continue;
                    }

                    // Check if trip has bookings
                    $bookingsCount = $trip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();
                    if ($bookingsCount > 0) {
                        $autoResult = $this->cancelBookingsForTrip($trip, 'لغو سفر در تاریخ انتخابی');
                        $autoCancelledBookings += $autoResult['cancelled'];
                        $failedBookingCancellations += $autoResult['failed'];
                        $bookingsCount = $trip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();
                    }

                    if ($bookingsCount > 0) {
                        $skippedCount++;
                        $tripCancelled = true;
                        continue; // Skip if bookings remain
                    }

                    // Cancel the trip
                    $result = $trip->update([
                        'status' => 'cancelled',
                        'updated_by' => Auth::id()
                    ]);

                    Log::info('Trip cancellation update', [
                        'trip_id' => $trip->id,
                        'update_result' => $result,
                        'new_status' => $trip->fresh()->status
                    ]);

                    // Release all seats
                    $trip->tripSeats()->update([
                        'status' => 'free',
                        'booking_id' => null,
                        'hold_token' => null,
                        'hold_expires_at' => null,
                        'held_by_agency_id' => null
                    ]);

                    // Update trip availability
                    $trip->updateSeatAvailability();
                    $cancelledCount++;
                    $tripCancelled = true;
                    break; // Trip cancelled, no need to continue
                }
            }

            // If trip wasn't cancelled yet (date didn't match), try to cancel it anyway
            // User selected this trip, so they want to cancel it
            Log::info('After date loop check', [
                'trip_id' => $trip->id,
                'trip_cancelled' => $tripCancelled,
                'current_status' => $trip->status
            ]);

            if (!$tripCancelled && $trip->status !== 'cancelled') {
                // Check if trip has bookings
                $bookingsCount = $trip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();

                Log::info('Cancelling trip despite date mismatch (user selected it)', [
                    'trip_id' => $trip->id,
                    'bookings_count' => $bookingsCount
                ]);

                if ($bookingsCount > 0) {
                    $autoResult = $this->cancelBookingsForTrip($trip, 'لغو سفر انتخاب شده توسط اپراتور');
                    $autoCancelledBookings += $autoResult['cancelled'];
                    $failedBookingCancellations += $autoResult['failed'];
                    $bookingsCount = $trip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();
                }

                if ($bookingsCount > 0) {
                    Log::warning('Trip cancellation blocked - bookings remained after auto cancellation (date mismatch case)', [
                        'trip_id' => $trip->id,
                        'bookings_count' => $bookingsCount
                    ]);
                    return back()->withErrors(['trip' => 'لغو خودکار رزروها با خطا مواجه شد. لطفاً مجدداً تلاش کنید.']);
                }

                // Cancel the trip (user selected it, so they want to cancel it)
                $updateResult = $trip->update([
                    'status' => 'cancelled',
                    'updated_by' => Auth::id()
                ]);

                Log::info('Trip cancelled (date not matched)', [
                    'trip_id' => $trip->id,
                    'update_result' => $updateResult,
                    'status_before' => $trip->getOriginal('status'),
                    'status_after' => $trip->fresh()->status
                ]);

                // Release all seats
                $seatsUpdated = $trip->tripSeats()->update([
                    'status' => 'free',
                    'booking_id' => null,
                    'hold_token' => null,
                    'hold_expires_at' => null,
                    'held_by_agency_id' => null
                ]);

                Log::info('Seats released (date mismatch case)', [
                    'trip_id' => $trip->id,
                    'seats_updated' => $seatsUpdated
                ]);

                // Update trip availability
                $trip->updateSeatAvailability();
                $cancelledCount++;

                // Verify cancellation
                $verifiedTrip = Trip::find($trip->id);
                Log::info('Trip cancellation verified (date mismatch case)', [
                    'trip_id' => $trip->id,
                    'verified_status' => $verifiedTrip ? $verifiedTrip->status : 'TRIP_NOT_FOUND',
                    'verified_company_id' => $verifiedTrip ? $verifiedTrip->company_id : null,
                    'expected_company_id' => $companyId
                ]);
            } else if (!$tripCancelled) {
                Log::warning('Trip not cancelled - already cancelled or date matched', [
                    'trip_id' => $trip->id,
                    'trip_cancelled_flag' => $tripCancelled,
                    'current_status' => $trip->status
                ]);
            }

            // Also check if there are other trips matching the selected dates
            foreach ($dates as $cancelDate) {
                // Skip if we already processed this date for the selected trip
                if ($tripCancelled && $cancelDate === $trip->departure_date) {
                    continue;
                }

                // Look for other trips on the same route for this date
                $tripOnDate = Trip::where('company_id', $companyId)
                    ->where('route_id', $trip->route_id)
                    ->where('departure_date', $cancelDate)
                    ->where('departure_time', $trip->departure_time)
                    ->where('status', '!=', 'cancelled')
                    ->where('id', '!=', $trip->id) // Don't process the selected trip again
                    ->first();

                if ($tripOnDate) {
                    // Check if trip has bookings
                    $bookingsCount = $tripOnDate->bookings()->whereIn('status', ['pending', 'confirmed'])->count();
                    if ($bookingsCount > 0) {
                        $autoResult = $this->cancelBookingsForTrip($tripOnDate, 'لغو سفر هم‌مسیر توسط اپراتور');
                        $autoCancelledBookings += $autoResult['cancelled'];
                        $failedBookingCancellations += $autoResult['failed'];
                        $bookingsCount = $tripOnDate->bookings()->whereIn('status', ['pending', 'confirmed'])->count();
                    }

                    if ($bookingsCount > 0) {
                        $skippedCount++;
                        continue; // Skip if bookings remain
                    }

                    // Cancel the trip
                    $tripOnDate->update([
                        'status' => 'cancelled',
                        'updated_by' => Auth::id()
                    ]);

                    // Release all seats
                    $tripOnDate->tripSeats()->update([
                        'status' => 'free',
                        'booking_id' => null,
                        'hold_token' => null,
                        'hold_expires_at' => null,
                        'held_by_agency_id' => null
                    ]);

                    // Update trip availability
                    $tripOnDate->updateSeatAvailability();
                    $cancelledCount++;
                }
            }

            $message = "{$cancelledCount} سفر لغو شد.";
            if ($skippedCount > 0) {
                $message .= " {$skippedCount} تاریخ به دلیل وجود رزرو نادیده گرفته شد.";
            }

            Log::info('Trip cancellation completed', [
                'trip_id' => $trip->id,
                'cancelled_count' => $cancelledCount,
                'skipped_count' => $skippedCount,
                'trip_cancelled' => $tripCancelled,
                'final_trip_status' => $trip->fresh()->status
            ]);

            if ($cancelledCount === 0) {
                $this->operationLogger->fail($op, 'هیچ سفری برای لغو یافت نشد یا تمام سفرها دارای رزرو هستند.', [
                    'skipped_count' => $skippedCount,
                ]);
                return back()->withErrors(['dates' => 'هیچ سفری برای لغو یافت نشد یا تمام سفرها دارای رزرو هستند.']);
            }

            $this->operationLogger->success($op, [
                'cancelled_count' => $cancelledCount,
                'skipped_count' => $skippedCount,
                'auto_cancelled_bookings' => $autoCancelledBookings,
                'failed_booking_cancellations' => $failedBookingCancellations,
            ], ['entity_type' => 'trip', 'entity_id' => $trip->id]);

            return redirect()->route('transport.trips.cancelled')
                ->with('success', $message);
        }
    }

    private function cancelBookingsForTrip(Trip $trip, string $reason = null): array
    {
        $activeBookings = $trip->bookings()
            ->whereIn('status', ['pending', 'confirmed'])
            ->get();

        $cancelled = 0;
        $failed = 0;

        foreach ($activeBookings as $booking) {
            try {
                $this->bookingService->cancelBooking(
                    $booking->id,
                    $reason ?? 'لغو سفر توسط اپراتور',
                    Auth::id()
                );
                $cancelled++;
            } catch (\Throwable $exception) {
                $failed++;
                Log::error('Failed to auto cancel booking during trip cancellation', [
                    'trip_id' => $trip->id,
                    'booking_id' => $booking->id,
                    'error' => $exception->getMessage(),
                ]);
            }
        }

        return [
            'cancelled' => $cancelled,
            'failed' => $failed,
            'total' => $activeBookings->count(),
        ];
    }

    public function uncancel(Request $request, Trip $trip = null)
    {
        $companyId = Auth::user()->company_id;

        // Handle virtual trips (from exception_dates)
        if ($request->has('schedule_id') && $request->has('date')) {
            return $this->uncancelVirtualTrip($request, $companyId);
        }

        // Handle real trips
        if (!$trip) {
            return back()->withErrors(['trip' => 'سفر یافت نشد.']);
        }

        // Verify trip belongs to company
        if ($trip->company_id !== $companyId) {
            return back()->withErrors(['trip' => 'شما دسترسی به این سفر ندارید.']);
        }

        // Check if trip is actually cancelled
        if ($trip->status !== 'cancelled') {
            return back()->withErrors(['trip' => 'این سفر لغو نشده است.']);
        }

        // Check if trip has bookings
        $bookingsCount = $trip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();
        if ($bookingsCount > 0) {
            return back()->withErrors(['trip' => 'این سفر دارای رزرو است و نمی‌توان لغو آن را لغو کرد.']);
        }

        // Update trip status to scheduled
        $trip->update([
            'status' => 'scheduled',
            'is_active' => true,
            'updated_by' => Auth::id()
        ]);

        // Update seat availability
        $trip->updateSeatAvailability();

        Log::info('Trip uncancelled', [
            'trip_id' => $trip->id,
            'new_status' => $trip->fresh()->status
        ]);

        return redirect()->route('transport.trips.cancelled')
            ->with('success', 'لغو سفر با موفقیت لغو شد و سفر دوباره فعال شد.');
    }

    /**
     * Remove exception date from schedule (uncancel virtual trip)
     */
    private function uncancelVirtualTrip(Request $request, $companyId)
    {
        $request->validate([
            'schedule_id' => 'required|exists:trip_schedules,id',
            'date' => 'required|date'
        ]);

        $scheduleId = $request->input('schedule_id');
        $date = Carbon::parse($request->input('date'))->format('Y-m-d');

        // Get schedule
        $schedule = TripSchedule::where('id', $scheduleId)
            ->where('operator_id', $companyId)
            ->first();

        if (!$schedule) {
            return back()->withErrors(['schedule' => 'برنامه سفر یافت نشد یا شما دسترسی به آن ندارید.']);
        }

        // Get custom_schedule
        $customSchedule = $schedule->custom_schedule ?? [];
        $exceptionDates = $customSchedule['exception_dates'] ?? [];

        // Remove the date from exception_dates
        $exceptionDates = array_filter($exceptionDates, function($exceptionDate) use ($date) {
            return Carbon::parse($exceptionDate)->format('Y-m-d') !== $date;
        });

        // Update schedule
        $customSchedule['exception_dates'] = array_values($exceptionDates); // Re-index array

        // Remove custom_schedule if exception_dates is empty
        if (empty($customSchedule['exception_dates'])) {
            $schedule->update(['custom_schedule' => null]);
        } else {
            $schedule->update(['custom_schedule' => $customSchedule]);
        }

        // If a cancelled trip exists for this date, uncancel it too
        $existingTrip = Trip::where('schedule_id', $scheduleId)
            ->whereDate('departure_date', $date)
            ->where('status', 'cancelled')
            ->first();

        if ($existingTrip) {
            // Check if trip has bookings
            $bookingsCount = $existingTrip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();
            if ($bookingsCount === 0) {
                $existingTrip->update([
                    'status' => 'scheduled',
                    'is_active' => true,
                    'updated_by' => Auth::id()
                ]);
                $existingTrip->updateSeatAvailability();

                Log::info('Cancelled trip uncancelled after removing exception date', [
                    'trip_id' => $existingTrip->id,
                    'schedule_id' => $scheduleId,
                    'date' => $date
                ]);
            }
        }

        Log::info('Exception date removed from schedule', [
            'schedule_id' => $scheduleId,
            'date' => $date,
            'remaining_exception_dates' => $customSchedule['exception_dates'] ?? []
        ]);

        return redirect()->route('transport.trips.cancelled')
            ->with('success', 'تاریخ از لیست استثناء‌ها حذف شد و سفر دوباره فعال شد.');
    }

    public function destroy(Trip $trip)
    {
        try {
            $companyId = Auth::user()->company_id;

            Log::info('Trip deletion started', [
                'trip_id' => $trip->id,
                'trip_code' => $trip->trip_code,
                'company_id' => $companyId,
                'trip_company_id' => $trip->company_id,
                'schedule_id' => $trip->schedule_id,
            ]);

            // بررسی دسترسی
            if ($trip->company_id !== $companyId) {
                Log::warning('Trip deletion denied - access denied', [
                    'trip_id' => $trip->id,
                    'user_company_id' => $companyId,
                    'trip_company_id' => $trip->company_id,
                ]);
                return back()->withErrors(['trip' => 'شما دسترسی به این سفر ندارید.']);
            }

            // هشدار برای سفرهای همیشگی (اما اجازه حذف می‌دهیم)
            if ($trip->schedule_id) {
                Log::warning('Trip deletion - recurring trip warning', [
                    'trip_id' => $trip->id,
                    'schedule_id' => $trip->schedule_id,
                    'note' => 'This is a recurring trip, but deletion is allowed',
                ]);
            }

            // بررسی اینکه آیا سفر دارای رزرو فعال است یا نه
            $bookingsCount = $trip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();
            Log::info('Trip deletion - checking bookings', [
                'trip_id' => $trip->id,
                'active_bookings_count' => $bookingsCount,
            ]);

            $autoCancelledBookings = 0;
            $failedBookingCancellations = 0;

            if ($bookingsCount > 0) {
                Log::info('Trip deletion - attempting auto cancellation for active bookings', [
                    'trip_id' => $trip->id,
                    'active_bookings_count' => $bookingsCount,
                ]);

                $autoResult = $this->cancelBookingsForTrip($trip, 'حذف سفر از صفحه سفرهای آینده');
                $autoCancelledBookings = $autoResult['cancelled'];
                $failedBookingCancellations = $autoResult['failed'];

                $bookingsCount = $trip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();

                Log::info('Trip deletion - auto cancellation result', [
                    'trip_id' => $trip->id,
                    'remaining_active_bookings' => $bookingsCount,
                    'auto_cancelled' => $autoCancelledBookings,
                    'auto_cancel_failed' => $failedBookingCancellations,
                ]);
            }

            if ($bookingsCount > 0) {
                Log::warning('Trip deletion denied - active bookings remained after auto cancellation', [
                    'trip_id' => $trip->id,
                    'active_bookings_count' => $bookingsCount,
                    'auto_cancel_failed' => $failedBookingCancellations,
                ]);
                return back()->withErrors([
                    'trip' => 'لغو خودکار برخی از رزروها با خطا مواجه شد. لطفاً دوباره تلاش کنید.'
                ]);
            }

            // شمارش وابستگی‌ها قبل از حذف
            $bookingsTotal = $trip->bookings()->count();
            $tripSeatsCount = $trip->tripSeats()->count();
            $seatsCount = $trip->seats()->count();
            $bookingHoldsCount = $trip->bookingHolds()->count();
            $manifestsCount = $trip->manifests()->count();

            // اگر سفر همیشگی است، تمام سفرهای دیگر با همان schedule_id را هم پیدا می‌کنیم
            $relatedTripsCount = 0;
            $scheduleId = null;
            $deletedRelatedTripsCount = 0;
            if ($trip->schedule_id) {
                $scheduleId = $trip->schedule_id;
                $relatedTripsCount = Trip::where('schedule_id', $scheduleId)->count();
                // تعداد سفرهای دیگر (غیر از سفر اصلی)
                $deletedRelatedTripsCount = $relatedTripsCount > 0 ? $relatedTripsCount - 1 : 0;
                Log::info('Trip deletion - recurring trip detected', [
                    'trip_id' => $trip->id,
                    'schedule_id' => $scheduleId,
                    'related_trips_count' => $relatedTripsCount,
                    'other_trips_count' => $deletedRelatedTripsCount,
                ]);
            }

            Log::info('Trip deletion - dependencies count', [
                'trip_id' => $trip->id,
                'bookings' => $bookingsTotal,
                'trip_seats' => $tripSeatsCount,
                'seats' => $seatsCount,
                'booking_holds' => $bookingHoldsCount,
                'manifests' => $manifestsCount,
                'schedule_id' => $scheduleId,
                'related_trips_count' => $relatedTripsCount,
            ]);

            // حذف کامل سفر با وابستگی‌ها — ترتیب FK-safe بدون FOREIGN_KEY_CHECKS=0
            DB::transaction(function () use ($trip, $bookingsTotal, $tripSeatsCount, $seatsCount, $bookingHoldsCount, $manifestsCount, $scheduleId) {
                try {
                        if ($scheduleId) {
                            $relatedTrips = Trip::where('schedule_id', $scheduleId)->get();

                            foreach ($relatedTrips as $relatedTrip) {
                                if ($relatedTrip->id === $trip->id) {
                                    continue;
                                }

                                Log::info('Trip deletion - deleting related trip', [
                                    'trip_id' => $relatedTrip->id,
                                    'schedule_id' => $scheduleId,
                                    'counts' => TripCascadeDeleter::delete($relatedTrip),
                                ]);
                            }

                            Log::info('Trip deletion - all related trips deleted', [
                                'schedule_id' => $scheduleId,
                                'total_related_trips' => $relatedTrips->count(),
                            ]);

                            $schedule = TripSchedule::find($scheduleId);
                            if ($schedule) {
                                if ($schedule->operator_id === Auth::user()->company_id) {
                                    // remaining trips may still reference schedule_id (SET NULL)
                                    Trip::where('schedule_id', $scheduleId)->update(['schedule_id' => null]);
                                    $schedule->delete();
                                    Log::info('Trip deletion - schedule deleted', [
                                        'schedule_id' => $scheduleId,
                                    ]);
                                } else {
                                    Log::warning('Trip deletion - schedule access denied', [
                                        'schedule_id' => $scheduleId,
                                        'schedule_operator_id' => $schedule->operator_id,
                                        'user_company_id' => Auth::user()->company_id,
                                    ]);
                                }
                            }
                        }

                        $counts = TripCascadeDeleter::delete($trip);
                        Log::info('Trip deletion - cascade complete', [
                            'trip_id' => $trip->id,
                            'counts' => $counts,
                            'expected' => [
                                'bookings' => $bookingsTotal,
                                'trip_seats' => $tripSeatsCount,
                                'seats' => $seatsCount,
                                'booking_holds' => $bookingHoldsCount,
                                'manifests' => $manifestsCount,
                            ],
                        ]);
                } catch (\Exception $e) {
                    Log::error('Trip deletion - error in transaction', [
                        'trip_id' => $trip->id,
                        'error' => $e->getMessage(),
                        'file' => $e->getFile(),
                        'line' => $e->getLine(),
                        'trace' => $e->getTraceAsString(),
                    ]);
                    throw $e;
                }
            });

            // پیام موفقیت
            $successMessage = 'سفر با موفقیت حذف شد و تمام وابستگی‌های آن نیز پاک شدند.';
            if ($scheduleId && $deletedRelatedTripsCount > 0) {
                $successMessage .= " همچنین تمام {$deletedRelatedTripsCount} سفر دیگر مرتبط با این برنامه همیشگی و خود برنامه نیز حذف شدند.";
            } elseif ($scheduleId) {
                $successMessage .= " همچنین برنامه همیشگی این سفر نیز حذف شد و دیگر سفرهای آینده تولید نخواهند شد.";
            }
            if ($autoCancelledBookings > 0) {
                $successMessage .= " {$autoCancelledBookings} رزرو فعال نیز پیش از حذف سفر به صورت خودکار لغو شدند.";
            }
            if ($failedBookingCancellations > 0) {
                $successMessage .= " توجه: لغو خودکار {$failedBookingCancellations} رزرو با خطا مواجه شد.";
            }

            Log::info('Trip deletion completed successfully', [
                'trip_id' => $trip->id,
                'schedule_id' => $scheduleId,
                'related_trips_deleted' => $deletedRelatedTripsCount,
            ]);

        return redirect()->route('transport.trips.upcoming')
                ->with('success', $successMessage);
        } catch (\Exception $e) {
            Log::error('Trip deletion failed', [
                'trip_id' => $trip->id ?? null,
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString(),
            ]);

            return back()->withErrors([
                'trip' => 'خطا در حذف سفر: ' . $e->getMessage()
            ]);
        }
    }

    public function manifest(Trip $trip)
    {
        if ($trip->company_id !== Auth::user()->company_id) {
            abort(403, 'شما اجازه دسترسی به این مانیفست را ندارید.');
        }

        $context = ManifestFormatter::buildTripContext($trip);

        return Inertia::render('Transport/Trips/Manifest', [
            'trip' => $context['trip'],
            'stats' => $context['stats'],
            'seatSummary' => $context['seat_summary'],
            'generatedAt' => $context['generated_at'],
            'meta' => $context['meta'],
        ]);
    }

    public function printManifest(Trip $trip)
    {
        if ($trip->company_id !== Auth::user()->company_id) {
            abort(403, 'شما اجازه دسترسی به این مانیفست را ندارید.');
        }

        $context = $this->prepareManifestContext($trip);
        $pdf = $this->generateManifestPdf($context);

        $fileName = 'manifest-' . ($trip->trip_code ?? $trip->id) . '.pdf';

        return response($pdf->Output($fileName, 'I'), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="' . $fileName . '"',
        ]);
    }

    public function downloadManifest(Trip $trip)
    {
        if ($trip->company_id !== Auth::user()->company_id) {
            abort(403, 'شما اجازه دسترسی به این مانیفست را ندارید.');
        }

        $context = $this->prepareManifestContext($trip);
        $pdf = $this->generateManifestPdf($context);

        $fileName = 'manifest-' . ($trip->trip_code ?? $trip->id) . '.pdf';

        return response($pdf->Output($fileName, 'D'), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="' . $fileName . '"',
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
            'seats.*.status' => 'required|in:free,hold,paid,booked,blocked',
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
    private function createSeatsForTrip(Trip $trip, int $totalSeats, float $basePrice, array $seatConfig = []): void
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

                // Default to standard seats unless overridden explicitly

                // Check if this seat has custom configuration (support both string and int keys)
                $customConfig = $seatConfig[$seatNumber] ?? $seatConfig[(string)$seatNumber] ?? null;

                // Use custom settings if available, otherwise use defaults
                $finalSeatType = $customConfig['type'] ?? $seatType;
                $finalStatus = $customConfig['status'] ?? 'free';
                $finalPrice = isset($customConfig['price']) ? (float)$customConfig['price'] : $basePrice;

                TripSeat::create([
                    'trip_id' => $trip->id,
                    'seat_no' => $seatNumber,
                    'status' => $finalStatus,
                    'seat_metadata' => [
                        'type' => $finalSeatType,
                        'position' => $seatPosition,
                        'row' => $row,
                        'column' => $col,
                        'price' => $finalPrice,
                        'accessible' => $finalSeatType === 'accessible',
                        'power_outlet' => $finalSeatType === 'vip',
                        'wifi' => $finalSeatType === 'vip',
                        'amenities' => $finalSeatType === 'vip' ? ['power', 'wifi', 'extra_legroom'] : []
                    ]
                ]);

                $seatNumber++;
            }

        }
    }

    private static function resolveSeatNumbersForBooking($booking): array
    {
        return ManifestFormatter::resolveSeatNumbersForBooking($booking);
    }

    private static function sanitizePassengerName(?string $name): string
    {
        return ManifestFormatter::sanitizePassengerName($name);
    }

    private static function formatPassengerSeatType(?string $type): ?string
    {
        return ManifestFormatter::formatPassengerSeatType($type);
    }

    private static function buildPassengerEntriesForBooking($booking): array
    {
        return ManifestFormatter::buildPassengerEntriesForBooking($booking);
    }

    private function prepareManifestContext(Trip $trip): array
    {
        return ManifestFormatter::buildTripContext($trip);
    }

    private function generateManifestPdf(array $context): Mpdf
    {
        /** @var Trip $trip */
        $trip = $context['trip'];

        $tempDir = storage_path('app/temp');
        if (! is_dir($tempDir)) {
            mkdir($tempDir, 0775, true);
        }

        $html = View::make('transport.manifest.pdf', [
            'trip' => $trip,
            'bookings' => $context['bookings'],
            'stats' => $context['stats'],
            'seatSummary' => $context['seat_summary'],
            'generatedAt' => $context['generated_at']->format('Y-m-d H:i:s'),
            'meta' => $context['meta'] ?? [],
        ])->render();

        $mpdf = new Mpdf([
            'mode' => 'utf-8',
            'format' => 'A4',
            'orientation' => 'L',
            'margin_left' => 6,
            'margin_right' => 6,
            'margin_top' => 6,
            'margin_bottom' => 8,
            'margin_header' => 0,
            'margin_footer' => 0,
            'default_font' => 'dejavusans',
            'default_font_size' => 9,
            'directionality' => 'rtl',
            'autoScriptToLang' => true,
            'autoLangToFont' => true,
            'tempDir' => $tempDir,
            'shrink_tables_to_fit' => 1,
            'use_kwt' => true,
            'keep_table_proportions' => true,
        ]);

        $mpdf->WriteHTML($html);

        return $mpdf;
    }

}


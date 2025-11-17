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
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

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

        // Build query - include cancelled trips for today and future dates
        $query = Trip::with(['route.originCity', 'route.destinationCity', 'vehicle', 'tripSeats', 'schedule'])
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

    public function cancelled(Request $request)
    {
        $companyId = auth()->user()->company_id;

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
        $companyId = auth()->user()->company_id;

        // Get upcoming trips that can be cancelled (for cancel form)
        $upcomingTripsForCancel = Trip::with(['route.originCity', 'route.destinationCity', 'bookings'])
            ->where('company_id', $companyId)
            ->where('departure_date', '>=', now()->toDateString())
            ->where('status', '!=', 'cancelled')
            ->orderBy('departure_date', 'asc')
            ->orderBy('departure_time', 'asc')
            ->limit(200)
            ->get()
            ->map(function($trip) {
                $bookingsCount = $trip->bookings()->whereIn('status', ['pending', 'confirmed'])->count();
                return [
                    'id' => $trip->id,
                    'trip_code' => $trip->trip_code,
                    'route' => $trip->route,
                    'departure_date' => $trip->departure_date,
                    'departure_time' => $trip->departure_time,
                    'arrival_time' => $trip->arrival_time,
                    'bus_number' => $trip->bus_number,
                    'bus_type' => $trip->bus_type,
                    'price' => $trip->price,
                    'schedule_id' => $trip->schedule_id,
                    'bookings_count' => $bookingsCount,
                    'can_cancel' => $bookingsCount === 0,
                ];
            });

        return Inertia::render('Transport/Trips/Cancel', [
            'upcomingTripsForCancel' => $upcomingTripsForCancel,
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

            // Step 6: Status
            'status' => 'required|in:draft,published',

            // Seat Configurations
            'seat_config' => 'nullable|array',
            'seat_config.*' => 'nullable|array',
            'seat_config.*.price' => 'nullable|numeric|min:0',
            'seat_config.*.type' => 'nullable|string|in:standard,vip,premium,accessible',
            'seat_config.*.status' => 'nullable|string|in:free,blocked',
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
            'departure_date' => $request->departure_date ?? now()->toDateString(), // Default to today if not provided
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
        $this->createSeatsForTrip($trip, $request->total_seats, $request->price, $request->seat_config ?? []);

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
                'operator_id' => auth()->user()->company_id,
                'route_id' => $request->route_id,
                'vehicle_type_id' => $vehicleType->id,
                'departure_terminal_id' => $request->departure_terminal_id,
                'arrival_terminal_id' => $request->arrival_terminal_id,
                'departure_time' => $request->departure_time,
                'arrival_estimated_time' => $request->arrival_time,
                'days_of_week' => [0, 1, 2, 3, 4, 5, 6], // All days of the week
                'recurrence_type' => 'daily',
                'base_price' => $request->price,
                'commission_percent' => $request->agent_commission_percent ?? 0.00,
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

    public function cancel(Request $request, Trip $trip)
    {
        $companyId = auth()->user()->company_id;

        // Verify trip belongs to company
        if ($trip->company_id !== $companyId) {
            return back()->withErrors(['trip' => 'شما دسترسی به این سفر ندارید.']);
        }

        // Get dates from request
        $dates = $request->input('dates', []);
        $isRecurring = $request->boolean('is_recurring');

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

                if ($bookingsCount === 0) {
                    $updateResult = $trip->update([
                        'status' => 'cancelled',
                        'updated_by' => auth()->user()->id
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
                    Log::warning('Selected recurring trip skipped due to bookings', [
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
                        $skippedCount++;
                        Log::warning('Existing trip skipped due to bookings', [
                            'trip_id' => $existingTrip->id,
                            'date' => $normalizedDate,
                            'bookings_count' => $bookingsCount
                        ]);
                        continue; // Skip this date if it has bookings
                    }

                    // Cancel the trip for this date
                    $updateResult = $existingTrip->update([
                        'status' => 'cancelled',
                        'updated_by' => auth()->user()->id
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
            if (count($exceptionDates) > 0) {
                $message .= " " . count($exceptionDates) . " تاریخ به لیست استثناء‌ها اضافه شد.";
            }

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
                    Log::warning('Trip cancellation blocked - has bookings', [
                        'trip_id' => $trip->id,
                        'bookings_count' => $bookingsCount
                    ]);
                    return back()->withErrors(['trip' => 'این سفر دارای رزرو فعال است و قابل لغو نیست.']);
                }

                // Cancel the trip directly
                if ($trip->status !== 'cancelled') {
                    $updateResult = $trip->update([
                        'status' => 'cancelled',
                        'updated_by' => auth()->user()->id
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

                return redirect()->route('transport.trips.cancelled')
                    ->with('success', 'سفر با موفقیت لغو شد.');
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
                        $skippedCount++;
                        $tripCancelled = true;
                        continue; // Skip this date if it has bookings
                    }

                    // Cancel the trip
                    $result = $trip->update([
                        'status' => 'cancelled',
                        'updated_by' => auth()->user()->id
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
                    Log::warning('Trip cancellation blocked - has bookings (date mismatch case)', [
                        'trip_id' => $trip->id,
                        'bookings_count' => $bookingsCount
                    ]);
                    return back()->withErrors(['trip' => 'این سفر دارای رزرو فعال است و قابل لغو نیست.']);
                }

                // Cancel the trip (user selected it, so they want to cancel it)
                $updateResult = $trip->update([
                    'status' => 'cancelled',
                    'updated_by' => auth()->user()->id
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
                        $skippedCount++;
                        continue; // Skip this date if it has bookings
                    }

                    // Cancel the trip
                    $tripOnDate->update([
                        'status' => 'cancelled',
                        'updated_by' => auth()->user()->id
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
                return back()->withErrors(['dates' => 'هیچ سفری برای لغو یافت نشد یا تمام سفرها دارای رزرو هستند.']);
            }

            return redirect()->route('transport.trips.cancelled')
                ->with('success', $message);
        }
    }

    public function uncancel(Request $request, Trip $trip = null)
    {
        $companyId = auth()->user()->company_id;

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
            'updated_by' => auth()->user()->id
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
                    'updated_by' => auth()->user()->id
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
        Log::info('Manifest loaded', [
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

                // Remove automatic premium assignment entirely

                // Check if this seat has custom configuration (support both string and int keys)
                $customConfig = $seatConfig[$seatNumber] ?? $seatConfig[(string)$seatNumber] ?? null;

                // Use custom settings if available, otherwise use defaults
                $finalSeatType = $customConfig['type'] ?? $seatType;
                if ($finalSeatType === 'premium') {
                    // Premium type removed from system; coerce to standard
                    $finalSeatType = 'standard';
                }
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
}

<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\Trip;
use App\Models\Seat;
use App\Models\BookingHold;
use App\Models\Agency;
use App\Models\TripSchedule;
use App\Models\TripSeat;
use App\Services\WalletService;
use App\Services\NotificationService;
use App\Services\ScheduleService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Exception;

class BookingService
{
    private WalletService $walletService;
    private NotificationService $notificationService;
    private ScheduleService $scheduleService;
    private OperationLogger $operationLogger;

    public function __construct(
        WalletService $walletService,
        NotificationService $notificationService,
        ScheduleService $scheduleService,
        OperationLogger $operationLogger
    ) {
        $this->walletService = $walletService;
        $this->notificationService = $notificationService;
        $this->scheduleService = $scheduleService;
        $this->operationLogger = $operationLogger;
    }

    /**
     * Search available trips
     */
    public function searchTrips(array $criteria): array
    {
        $departureDate = null;

        if (!empty($criteria['departure_date'])) {
            try {
                $departureDate = Carbon::parse($criteria['departure_date'])->startOfDay();
            } catch (\Exception $e) {
                Log::warning('Invalid departure_date provided for trip search', [
                    'departure_date' => $criteria['departure_date'],
                    'error' => $e->getMessage(),
                ]);
            }
        }

        $query = Trip::with(['route.originCity', 'route.destinationCity', 'company', 'vehicle'])
            ->available()
            ->active();

        if (isset($criteria['origin']) && isset($criteria['destination']) &&
            !empty($criteria['origin']) && !empty($criteria['destination'])) {
            $query->byRoute($criteria['origin'], $criteria['destination']);
        }

        if (isset($criteria['departure_date'])) {
            $query->byDate($criteria['departure_date']);
        }

        if (isset($criteria['company_id'])) {
            $query->byCompany($criteria['company_id']);
        }

        if (isset($criteria['trip_type'])) {
            $query->where('trip_type', $criteria['trip_type']);
        }

        if (isset($criteria['min_price'])) {
            $query->where('price', '>=', $criteria['min_price']);
        }

        if (isset($criteria['max_price'])) {
            $query->where('price', '<=', $criteria['max_price']);
        }

        // Log the query before execution
        Log::info('Search trips query before execution', [
            'departure_date' => $criteria['departure_date'] ?? null,
            'origin' => $criteria['origin'] ?? null,
            'destination' => $criteria['destination'] ?? null,
            'sql' => $query->toSql(),
            'bindings' => $query->getBindings()
        ]);

        // Trust denormalized available_seats counters — do not rewrite on every search.
        $trips = $query->orderBy('created_at', 'desc')
                    ->orderBy('departure_date', 'desc')
                    ->orderBy('departure_time', 'desc')
                    ->get();

        $appTimezone = config('app.timezone', 'Asia/Kabul');
        // Filter out trips where departure time has passed
        $now = Carbon::now($appTimezone);

        $trips = $trips->filter(function ($trip) use ($now, $appTimezone) {
            if ($trip->booking_starts_at) {
                $bookingStartsAt = Carbon::parse($trip->booking_starts_at, $appTimezone);
                if ($bookingStartsAt->gt($now)) {
                    Log::info('Trip filtered out - booking window not open yet', [
                        'trip_id' => $trip->id,
                        'booking_starts_at' => $bookingStartsAt->format('Y-m-d H:i:s'),
                        'now' => $now->format('Y-m-d H:i:s'),
                    ]);
                    return false;
                }
            }

            if (!$trip->departure_date || !$trip->departure_time) {
                Log::info('Trip filtered out - missing date/time', [
                    'trip_id' => $trip->id,
                    'has_departure_date' => !is_null($trip->departure_date),
                    'has_departure_time' => !is_null($trip->departure_time),
                ]);
                return false; // Skip trips without departure date/time
            }

            // Combine departure_date and departure_time to create full datetime
            // departure_time is cast as datetime:H:i, so it's a Carbon instance
            // We need to extract just the time part (H:i:s) and combine with departure_date
            if ($trip->departure_time instanceof Carbon) {
                // Use toTimeString() to get H:i:s format, or format('H:i:s')
                $timeString = $trip->departure_time->toTimeString(); // Returns H:i:s format
            } elseif (is_string($trip->departure_time)) {
                $timeString = $trip->departure_time;
            } else {
                // Fallback: try to parse as time
                $timeString = Carbon::parse($trip->departure_time)->toTimeString();
            }

            // Parse departure_date and set the time from departure_time
            $departureDateTime = Carbon::parse($trip->departure_date, $appTimezone)->setTimeFromTimeString($timeString);

            if ($trip->booking_ends_at) {
                $bookingEndsAt = Carbon::parse($trip->booking_ends_at, $appTimezone);
                if ($bookingEndsAt->lt($now) && $bookingEndsAt->lt($departureDateTime)) {
                    Log::info('Trip kept for agency despite booking_ends_at in past', [
                        'trip_id' => $trip->id,
                        'booking_ends_at' => $bookingEndsAt->format('Y-m-d H:i:s'),
                        'departure_datetime' => $departureDateTime->format('Y-m-d H:i:s'),
                        'now' => $now->format('Y-m-d H:i:s'),
                    ]);
                }
            }

            // Only include trips that haven't departed yet
            $isFuture = $departureDateTime->gt($now);

            if (!$isFuture) {
                Log::info('Trip filtered out - departure time has passed', [
                    'trip_id' => $trip->id,
                    'departure_date' => $trip->departure_date,
                    'departure_time_raw' => $trip->departure_time,
                    'departure_time_formatted' => $timeString,
                    'departure_datetime' => $departureDateTime->format('Y-m-d H:i:s'),
                    'now' => $now->format('Y-m-d H:i:s'),
                    'diff_minutes' => $now->diffInMinutes($departureDateTime, false),
                ]);
            }

            return $isFuture;
        })->values();

        $transformedTrips = $trips->map(function ($trip) use ($now, $appTimezone) {
            if ($trip->departure_time instanceof Carbon) {
                $timeString = $trip->departure_time->toTimeString();
            } elseif (is_string($trip->departure_time)) {
                $timeString = $trip->departure_time;
            } else {
                $timeString = Carbon::parse($trip->departure_time)->toTimeString();
            }

            $departureDateTime = Carbon::parse($trip->departure_date, $appTimezone)->setTimeFromTimeString($timeString);
            $minutesUntilDeparture = $now->diffInMinutes($departureDateTime, false);
            $departureWarning = $minutesUntilDeparture <= 30 && $minutesUntilDeparture > 0;

            return [
                'id' => $trip->id,
                'trip_code' => $trip->trip_code,
                'schedule_id' => $trip->schedule_id,
                'route' => [
                    'id' => $trip->route->id,
                    'origin' => $trip->route->originCity ? $trip->route->originCity->name : 'Unknown',
                    'destination' => $trip->route->destinationCity ? $trip->route->destinationCity->name : 'Unknown',
                    'origin_terminal' => $trip->route->origin_terminal,
                    'destination_terminal' => $trip->route->destination_terminal,
                ],
                'company' => [
                    'id' => $trip->company->id,
                    'name' => $trip->company->name,
                    'logo' => $trip->company->company_logo_path ?? $trip->company->logo,
                ],
                'departure_time' => $trip->departure_time ? $trip->departure_time->format('H:i') : null,
                'arrival_time' => $trip->arrival_time ? $trip->arrival_time->format('H:i') : null,
                'departure_date' => $trip->departure_date,
                'base_price' => $trip->price,
                'available_seats' => $trip->available_seats,
                'total_seats' => $trip->total_seats,
                'bus_type' => $trip->bus_type,
                'amenities' => $trip->amenities,
                'occupancy_percentage' => $trip->getOccupancyPercentage(),
                'departure_warning' => $departureWarning,
                'minutes_until_departure' => $minutesUntilDeparture > 0 ? $minutesUntilDeparture : null,
                'is_virtual' => false,
            ];
        })->values();

        $transformedTrips = collect($transformedTrips->all());

        $virtualTrips = collect();

        if ($departureDate) {
            $virtualTrips = $this->buildVirtualTrips($criteria, $departureDate, $trips, $now);
        }

        $combined = $transformedTrips
            ->concat($virtualTrips)
            ->sortBy(function ($trip) {
                return ($trip['departure_date'] ?? '9999-12-31') . '|' . ($trip['departure_time'] ?? '23:59');
            })
            ->values();

        Log::info('Search trips results', [
            'departure_date' => $criteria['departure_date'] ?? null,
            'trips_count' => $combined->count(),
            'virtual_trips' => $virtualTrips->count(),
        ]);

        return $combined->toArray();
    }

    public function materializeTrip(int $scheduleId, string $departureDate): Trip
    {
        $schedule = TripSchedule::with(['route.originCity', 'route.destinationCity', 'vehicleType', 'operator'])
            ->findOrFail($scheduleId);

        $date = Carbon::parse($departureDate);

        return $this->scheduleService->generateTripForSchedule($schedule, $date, true);
    }

    private function buildVirtualTrips(array $criteria, Carbon $departureDate, $existingTrips, Carbon $now)
    {
        $existingScheduleIds = $existingTrips->pluck('schedule_id')->filter()->unique()->toArray();
        $dayOfWeek = $departureDate->dayOfWeek;

        $scheduleQuery = TripSchedule::with(['route.originCity', 'route.destinationCity', 'vehicleType', 'operator'])
            ->active()
            ->forDay($dayOfWeek)
            ->validForDate($departureDate);

        if (!empty($criteria['origin'])) {
            $scheduleQuery->whereHas('route.originCity', function ($query) use ($criteria) {
                $query->where('name', $criteria['origin']);
            });
        }

        if (!empty($criteria['destination'])) {
            $scheduleQuery->whereHas('route.destinationCity', function ($query) use ($criteria) {
                $query->where('name', $criteria['destination']);
            });
        }

        if (!empty($criteria['company'])) {
            $scheduleQuery->where('operator_id', $criteria['company']);
        }

        $schedules = $scheduleQuery->get();

        $candidateSchedules = $schedules->filter(function (TripSchedule $schedule) use ($existingScheduleIds, $criteria) {
            if (in_array($schedule->id, $existingScheduleIds, true)) {
                return false;
            }

            if (!$schedule->route || !$schedule->route->originCity || !$schedule->route->destinationCity) {
                return false;
            }

            if (!empty($criteria['bus_type']) && $schedule->vehicleType) {
                if (strcasecmp($schedule->vehicleType->name, $criteria['bus_type']) !== 0) {
                    return false;
                }
            }

            $calculatedPrice = $schedule->vehicleType
                ? $schedule->vehicleType->calculatePrice($schedule->base_price)
                : $schedule->base_price;

            if (isset($criteria['min_price']) && $criteria['min_price'] > 0 && $calculatedPrice < $criteria['min_price']) {
                return false;
            }

            if (isset($criteria['max_price']) && $criteria['max_price'] > 0 && $calculatedPrice > $criteria['max_price']) {
                return false;
            }

            if (!empty($criteria['amenities']) && $schedule->vehicleType) {
                $vehicleAmenities = collect($schedule->vehicleType->amenities ?? []);
                $diff = collect($criteria['amenities'])->filter(function ($amenity) use ($vehicleAmenities) {
                    return !$vehicleAmenities->contains($amenity);
                });

                if ($diff->isNotEmpty()) {
                    return false;
                }
            }

            return true;
        })->values();

        $templateTripsBySchedule = collect();
        $candidateScheduleIds = $candidateSchedules->pluck('id')->all();
        if (!empty($candidateScheduleIds)) {
            $templateTripsBySchedule = Trip::query()
                ->with('company')
                ->whereIn('schedule_id', $candidateScheduleIds)
                ->orderBy('created_at', 'asc')
                ->get()
                ->groupBy('schedule_id')
                ->map(fn ($group) => $group->first());
        }

        $virtualTrips = $candidateSchedules->map(function (TripSchedule $schedule) use ($departureDate, $now, $templateTripsBySchedule) {
            $vehicleType = $schedule->vehicleType;
            $templateTrip = $templateTripsBySchedule->get($schedule->id);

            if ($templateTrip) {
                $totalSeats = (int) ($templateTrip->total_seats ?? $vehicleType?->max_capacity ?? 25);
                $price = (float) ($templateTrip->price ?? $templateTrip->base_price ?? $schedule->base_price);
                $busType = $templateTrip->bus_type;
                $amenities = $templateTrip->amenities ?? $vehicleType?->amenities ?? [];
                $companyLogo = $templateTrip->company?->company_logo_path ?? $templateTrip->company?->logo;
                $companyName = $templateTrip->company?->name;
                $companyId = $templateTrip->company?->id;
            } else {
                $totalSeats = (int) ($vehicleType?->max_capacity ?? $vehicleType?->min_capacity ?? 25);
                $price = $vehicleType ? $vehicleType->calculatePrice($schedule->base_price) : $schedule->base_price;
                $busType = $vehicleType?->name;
                $amenities = $vehicleType?->amenities ?? [];
                $companyLogo = $schedule->operator?->company_logo_path ?? $schedule->operator?->logo;
                $companyName = $schedule->operator?->name;
                $companyId = $schedule->operator?->id;
            }

            $timeString = $schedule->departure_time ?? '00:00';
            $departureDateTime = $departureDate->copy()->setTimeFromTimeString($timeString);
            $minutesUntilDeparture = $now->diffInMinutes($departureDateTime, false);

            return [
                'id' => null,
                'virtual_id' => 'schedule-' . $schedule->id . '-' . $departureDate->format('Ymd'),
                'schedule_id' => $schedule->id,
                'trip_code' => null,
                'route' => [
                    'id' => $schedule->route_id,
                    'origin' => $schedule->route->originCity->name,
                    'destination' => $schedule->route->destinationCity->name,
                    'origin_terminal' => $schedule->route->origin_terminal,
                    'destination_terminal' => $schedule->route->destination_terminal,
                ],
                'company' => [
                    'id' => $companyId,
                    'name' => $companyName,
                    'logo' => $companyLogo,
                ],
                'departure_time' => $schedule->departure_time,
                'arrival_time' => $schedule->arrival_estimated_time,
                'departure_date' => $departureDate->format('Y-m-d'),
                'base_price' => $price,
                'available_seats' => $totalSeats,
                'total_seats' => $totalSeats,
                'bus_type' => $busType,
                'amenities' => $amenities,
                'occupancy_percentage' => null,
                'departure_warning' => false,
                'minutes_until_departure' => $minutesUntilDeparture > 0 ? $minutesUntilDeparture : null,
                'is_virtual' => true,
            ];
        })->values();

        return collect($virtualTrips->all());
    }

    /**
     * Get available seats for a trip
     */
    public function getAvailableSeats(int $tripId, array $preferences = []): array
    {
        $trip = Trip::with(['seats' => function ($query) {
            $query->available();
        }])->findOrFail($tripId);

        if (!$trip->isAvailable()) {
            throw new Exception('Trip is not available for booking');
        }

        $query = $trip->seats();

        if (isset($preferences['seat_type'])) {
            $query->byType($preferences['seat_type']);
        }

        if (isset($preferences['seat_position'])) {
            $query->byPosition($preferences['seat_position']);
        }

        if (isset($preferences['accessible'])) {
            $query->accessible();
        }

        if (isset($preferences['amenities'])) {
            foreach ($preferences['amenities'] as $amenity) {
                $query->withAmenity($amenity);
            }
        }

        return $query->orderBy('row_number')
                    ->orderBy('column_number')
                    ->get()
                    ->map(function ($seat) {
                        return [
                            'id' => $seat->id,
                            'seat_number' => $seat->seat_number,
                            'seat_type' => $seat->seat_type,
                            'seat_position' => $seat->seat_position,
                            'row_number' => $seat->row_number,
                            'column_number' => $seat->column_number,
                            'price' => $seat->getEffectivePrice(),
                            'is_accessible' => $seat->is_accessible,
                            'amenities' => $seat->amenities,
                            'has_power_outlet' => $seat->has_power_outlet,
                            'has_wifi' => $seat->has_wifi,
                        ];
                    })->toArray();
    }

    /**
     * Hold a seat temporarily
     */
    public function holdSeat(int $tripId, int $seatId, int $agencyId, array $passengerData = [], int $holdMinutes = 15): BookingHold
    {
        $trip = Trip::findOrFail($tripId);
        $seat = Seat::findOrFail($seatId);

        $this->scheduleService->markTripAsPermanent($trip);

        if (!$seat->canBeBooked()) {
            throw new Exception('Seat is not available for booking');
        }

        if (!$trip->isAvailable()) {
            throw new Exception('Trip is not available for booking');
        }

        return DB::transaction(function () use ($trip, $seat, $agencyId, $passengerData, $holdMinutes) {
            // Create hold
            $hold = BookingHold::create([
                'trip_id' => $trip->id,
                'seat_id' => $seat->id,
                'agency_id' => $agencyId,
                'passenger_data' => $passengerData,
                'hold_amount' => $seat->getEffectivePrice(),
                'expires_at' => now()->addMinutes($holdMinutes),
                'created_by' => auth()->id(),
            ]);

            // Reserve the seat
            $seat->reserve($hold->hold_token, $holdMinutes);

            // Update trip availability
            $trip->updateSeatAvailability();

            return $hold;
        });
    }

    /**
     * Create a booking
     */
    public function createBooking(array $bookingData, Request $request = null): Booking
    {
        $agency = Agency::findOrFail($bookingData['agency_id']);
        $trip = Trip::findOrFail($bookingData['trip_id']);
        $seat = Seat::findOrFail($bookingData['seat_id']);

        $this->scheduleService->markTripAsPermanent($trip);

        // Validate booking
        $this->validateBooking($trip, $seat, $bookingData);

        return DB::transaction(function () use ($bookingData, $trip, $seat, $agency, $request) {
            // Calculate pricing
            $pricing = $this->calculatePricing($trip, $seat, $bookingData);

            // Create booking
            $booking = Booking::create([
                'agency_id' => $bookingData['agency_id'],
                'trip_id' => $bookingData['trip_id'],
                'seat_id' => $bookingData['seat_id'],
                'passenger_name' => $bookingData['passenger_name'],
                'passenger_phone' => $bookingData['passenger_phone'],
                'passenger_national_id' => $bookingData['passenger_national_id'],
                'passenger_gender' => $bookingData['passenger_gender'] ?? null,
                'passenger_birth_date' => $bookingData['passenger_birth_date'] ?? null,
                'passenger_email' => $bookingData['passenger_email'] ?? null,
                'passenger_address' => $bookingData['passenger_address'] ?? null,
                'emergency_contact_name' => $bookingData['emergency_contact_name'] ?? null,
                'emergency_contact_phone' => $bookingData['emergency_contact_phone'] ?? null,
                'booking_reference' => $this->generateBookingReference(),
                'total_amount' => $pricing['base_price'],
                'discount_amount' => $pricing['discount'],
                'tax_amount' => $pricing['tax'],
                'final_amount' => $pricing['final_amount'],
                'status' => 'pending',
                'booking_type' => $bookingData['booking_type'] ?? 'regular',
                'special_requirements' => $bookingData['special_requirements'] ?? null,
                'seat_preferences' => $bookingData['seat_preferences'] ?? null,
                'payment_method' => $bookingData['payment_method'] ?? 'wallet',
                'payment_status' => 'pending',
                'booking_source' => 'agency',
                'booking_channel' => 'web',
                'booking_ip' => $request ? $request->ip() : null,
                'user_agent' => $request ? $request->userAgent() : null,
                'booking_date' => now(),
                'expires_at' => now()->addHours(2),
                'created_by' => auth()->id(),
            ]);

            // Generate PNR and QR code
            $booking->generatePnrCode();
            $booking->generateQrCode();

            // Reserve the seat (not occupy, as payment hasn't been made yet)
            $seat->reserve(auth()->id(), 120); // Reserve for 2 hours

            // Update trip availability
            $trip->updateSeatAvailability();

            // Note: Payment will be processed when booking is confirmed
            // Notifications run after confirm via ProcessBookingConfirmedJob (queue).

            return $booking;
        });
    }

    /**
     * Confirm a booking
     */
    public function confirmBooking(int $bookingId, int $userId): Booking
    {
        $op = $this->operationLogger->start('BookingService', 'confirmBooking', [
            'entity_type' => 'booking',
            'entity_id' => $bookingId,
            'user_id' => $userId,
            'request_meta' => ['booking_id' => $bookingId],
        ]);

        try {
        $booking = DB::transaction(function () use ($bookingId, $userId) {
            $booking = Booking::query()->whereKey($bookingId)->lockForUpdate()->firstOrFail();

            if (! $booking->canBeConfirmed()) {
                throw new Exception('Booking cannot be confirmed');
            }

            $booking->load('agency');

            if ($booking->payment_method === 'wallet') {
                if ($booking->wallet_transaction_id) {
                    throw new Exception('پرداخت این بلیت قبلاً ثبت شده است');
                }

                $existingDebit = \App\Models\WalletTransaction::query()
                    ->where('agency_id', $booking->agency_id)
                    ->where('type', 'debit')
                    ->where('status', 'completed')
                    ->where('metadata->booking_id', $booking->id)
                    ->lockForUpdate()
                    ->first();

                if ($existingDebit) {
                    $booking->update([
                        'payment_status' => 'completed',
                        'wallet_transaction_id' => $existingDebit->id,
                        'financial_status' => 'paid_by_agency',
                    ]);
                } else {
                    try {
                        $isGroupBooking = $booking->group_size > 1 || $booking->booking_type === 'group';
                        $description = $isGroupBooking
                            ? "پرداخت بلیط گروهی - PNR: {$booking->pnr_code} ({$booking->group_size} صندلی)"
                            : "پرداخت بلیط - PNR: {$booking->pnr_code}";

                        $transaction = $this->walletService->debit(
                            $booking->agency,
                            $booking->final_amount,
                            $description,
                            [
                                'booking_id' => $booking->id,
                                'trip_id' => $booking->trip_id,
                                'seat_id' => $booking->seat_id,
                                'pnr_code' => $booking->pnr_code,
                                'group_booking_id' => $booking->group_booking_id,
                                'group_size' => $booking->group_size,
                                'booking_type' => $booking->booking_type,
                                'reference' => 'booking_debit:'.$booking->id,
                            ]
                        );

                        $booking->update([
                            'payment_status' => 'completed',
                            'wallet_transaction_id' => $transaction->id,
                            'financial_status' => 'paid_by_agency',
                        ]);
                    } catch (Exception $e) {
                        Log::error('Wallet payment failed during booking confirmation', [
                            'booking_id' => $booking->id,
                            'error' => $e->getMessage(),
                        ]);
                        throw new Exception('خطا در پردازش پرداخت: ' . $e->getMessage());
                    }
                }
            }

            $booking->confirm();
            $booking->update(['confirmed_by' => $userId]);

            $booking->loadMissing('trip');
            $commissionPercent = (float) ($booking->trip->agent_commission_percent ?? 0);
            $agencyCommission = round(((float) $booking->final_amount) * $commissionPercent / 100, 2);
            $fareBreakdown = $booking->fare_breakdown ?? [];
            $fareBreakdown['commission_amount'] = $agencyCommission;
            $booking->update([
                'agency_commission' => $agencyCommission,
                'company_commission' => round(((float) $booking->final_amount) - $agencyCommission, 2),
                'fare_breakdown' => $fareBreakdown,
            ]);

            $seatIds = TripSeat::query()
                ->where('booking_id', $booking->id)
                ->orderBy('id')
                ->lockForUpdate()
                ->pluck('id');

            if ($seatIds->isEmpty() && $booking->seat_id) {
                $seatIds = collect([(int) $booking->seat_id]);
            }

            $metaSeatIds = collect($booking->booking_metadata['seat_details'] ?? [])
                ->pluck('seat_id')
                ->filter()
                ->map(fn ($id) => (int) $id);
            $seatIds = $seatIds->merge($metaSeatIds)->unique()->sort()->values();

            TripSeat::query()
                ->whereIn('id', $seatIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->each(function (TripSeat $tripSeat) use ($booking) {
                    if ((int) $tripSeat->booking_id === (int) $booking->id || $tripSeat->booking_id === null) {
                        if ($tripSeat->booking_id === null) {
                            $tripSeat->book($booking->id, $booking->agency_id);
                        }
                        $tripSeat->markAsPaid();
                    }
                });

            $booking->trip?->updateSeatAvailability();

            return $booking->fresh();
        });

        // afterCommit on job + queue config prevents notify/PDF before wallet commit
        \App\Jobs\ProcessBookingConfirmedJob::dispatch($booking->id);

        $this->operationLogger->success($op, [
            'booking_id' => $booking->id,
            'agency_id' => $booking->agency_id,
            'wallet_transaction_id' => $booking->wallet_transaction_id,
            'final_amount' => (float) $booking->final_amount,
            'payment_status' => $booking->payment_status,
            'financial_status' => $booking->financial_status,
            'queued_side_effects' => ['notifications', 'pdf'],
        ], [
            'agency_id' => $booking->agency_id,
            'entity_type' => 'booking',
            'entity_id' => $booking->id,
        ]);

        return $booking;
        } catch (\Throwable $e) {
            $this->operationLogger->fail($op, $e, ['booking_id' => $bookingId]);
            throw $e;
        }
    }

    /**
     * Cancel a booking
     */
    public function cancelBooking(int $bookingId, string $reason = null, int $userId = null): Booking
    {
        $op = $this->operationLogger->start('BookingService', 'cancelBooking', [
            'entity_type' => 'booking',
            'entity_id' => $bookingId,
            'user_id' => $userId,
            'request_meta' => ['booking_id' => $bookingId, 'reason' => $reason],
        ]);

        try {
        $booking = DB::transaction(function () use ($bookingId, $reason, $userId) {
            $booking = Booking::query()->whereKey($bookingId)->lockForUpdate()->firstOrFail();

            if (! $booking->canBeCancelled()) {
                throw new Exception('امکان لغو این بلیت وجود ندارد');
            }

            $wasPaid = $booking->isPaymentCompleted();
            $cancellationFee = $this->calculateCancellationFee($booking);

            $booking->cancel($reason, $cancellationFee);
            $booking->update(['cancelled_by' => $userId]);

            $seatIds = TripSeat::query()
                ->where('booking_id', $booking->id)
                ->orderBy('id')
                ->lockForUpdate()
                ->pluck('id')
                ->all();

            $metaSeatIds = collect($booking->booking_metadata['seat_details'] ?? [])
                ->pluck('seat_id')
                ->filter()
                ->map(fn ($id) => (int) $id)
                ->all();

            if ($booking->seat_id) {
                $seatIds[] = (int) $booking->seat_id;
            }

            $seatIds = array_values(array_unique(array_merge($seatIds, $metaSeatIds)));
            sort($seatIds);

            TripSeat::query()
                ->whereIn('id', $seatIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->each(function (TripSeat $tripSeat) use ($booking) {
                    if ($tripSeat->booking_id === null || (int) $tripSeat->booking_id === (int) $booking->id) {
                        $tripSeat->release();
                    }
                });

            $booking->loadMissing('trip');
            $booking->trip?->updateSeatAvailability();

            if ($wasPaid && (float) $booking->refund_amount > 0 && $booking->payment_status !== 'refunded') {
                $this->processRefund($booking);
                $booking->update(['payment_status' => 'refunded']);
            }

            return $booking->fresh();
        });

        \App\Jobs\ProcessBookingCancelledJob::dispatch($booking->id);

        $this->operationLogger->success($op, [
            'booking_id' => $booking->id,
            'agency_id' => $booking->agency_id,
            'refund_amount' => (float) ($booking->refund_amount ?? 0),
            'cancellation_fee' => (float) ($booking->cancellation_fee ?? 0),
            'payment_status' => $booking->payment_status,
            'status' => $booking->status,
        ], [
            'agency_id' => $booking->agency_id,
            'entity_type' => 'booking',
            'entity_id' => $booking->id,
        ]);

        return $booking;
        } catch (\Throwable $e) {
            $this->operationLogger->fail($op, $e, ['booking_id' => $bookingId]);
            throw $e;
        }
    }

    /**
     * Complete a booking
     */
    public function completeBooking(int $bookingId): Booking
    {
        $booking = Booking::findOrFail($bookingId);

        if (!$booking->isConfirmed()) {
            throw new Exception('Only confirmed bookings can be completed');
        }

        $booking->complete();

        // Completion side-effects stay lightweight; confirm/cancel already queue notifications.
        return $booking;
    }

    /**
     * Get booking statistics
     */
    public function getBookingStats(int $agencyId = null): array
    {
        $query = Booking::query();

        if ($agencyId) {
            $query->where('agency_id', $agencyId);
        }

        $stats = $query->selectRaw('
            COUNT(*) as total_bookings,
            SUM(CASE WHEN status = "confirmed" THEN 1 ELSE 0 END) as confirmed_bookings,
            SUM(CASE WHEN status = "pending" THEN 1 ELSE 0 END) as pending_bookings,
            SUM(CASE WHEN status = "cancelled" THEN 1 ELSE 0 END) as cancelled_bookings,
            SUM(CASE WHEN status = "completed" THEN 1 ELSE 0 END) as completed_bookings,
            SUM(final_amount) as total_revenue,
            AVG(final_amount) as average_booking_value
        ')->first();

        return [
            'total_bookings' => $stats->total_bookings,
            'confirmed_bookings' => $stats->confirmed_bookings,
            'pending_bookings' => $stats->pending_bookings,
            'cancelled_bookings' => $stats->cancelled_bookings,
            'completed_bookings' => $stats->completed_bookings,
            'total_revenue' => (float) $stats->total_revenue,
            'average_booking_value' => (float) $stats->average_booking_value,
        ];
    }

    /**
     * Clean up expired holds
     */
    public function cleanupExpiredHolds(): int
    {
        $expiredHolds = BookingHold::expired()->get();

        foreach ($expiredHolds as $hold) {
            $hold->expire();
            $hold->seat->release();
            $hold->trip->updateSeatAvailability();
        }

        return $expiredHolds->count();
    }

    /**
     * Validate booking data
     */
    private function validateBooking(Trip $trip, Seat $seat, array $bookingData): void
    {
        if (!$trip->isAvailable()) {
            throw new Exception('Trip is not available');
        }

        if (!$seat->canBeBooked()) {
            throw new Exception('Seat is not available');
        }

        if (!$trip->isBookingOpen()) {
            throw new Exception('Booking is not open for this trip');
        }

        // Validate required fields
        $requiredFields = ['passenger_name', 'passenger_phone', 'passenger_national_id'];
        foreach ($requiredFields as $field) {
            if (empty($bookingData[$field])) {
                throw new Exception("Field {$field} is required");
            }
        }
    }

    /**
     * Calculate pricing for booking
     */
    private function calculatePricing(Trip $trip, Seat $seat, array $bookingData): array
    {
        $basePrice = $seat->getEffectivePrice();
        $discount = $bookingData['discount_amount'] ?? 0;
        $tax = $bookingData['tax_amount'] ?? 0;
        $finalAmount = $basePrice - $discount + $tax;

        return [
            'base_price' => $basePrice,
            'discount' => $discount,
            'tax' => $tax,
            'final_amount' => $finalAmount,
        ];
    }

    /**
     * Calculate cancellation fee
     */
    private function calculateCancellationFee(Booking $booking): float
    {
        $booking->loadMissing('trip');
        $trip = $booking->trip;

        if (! $trip) {
            return 0;
        }

        if ($trip->allow_cancellation === false) {
            return (float) $booking->final_amount;
        }

        $timeString = $trip->departure_time instanceof \Carbon\Carbon
            ? $trip->departure_time->toTimeString()
            : (string) $trip->departure_time;

        $departure = \Carbon\Carbon::parse($trip->departure_date)->setTimeFromTimeString($timeString ?: '00:00:00');
        $hoursUntilDeparture = now()->floatDiffInHours($departure, false);
        $window = max(1, (int) ($trip->cancellation_hours ?: 24));

        // Optional structured rules in refund_rules JSON:
        // {"near_departure_hours":2,"near_departure_percent":50,"within_window_percent":25,"outside_window_percent":0}
        $rules = $this->parseRefundRules($trip->refund_rules);
        $nearHours = (float) ($rules['near_departure_hours'] ?? 2);
        $nearPercent = (float) ($rules['near_departure_percent'] ?? 50);
        $withinPercent = (float) ($rules['within_window_percent'] ?? 25);
        $outsidePercent = (float) ($rules['outside_window_percent'] ?? 0);

        $amount = (float) $booking->final_amount;

        if ($hoursUntilDeparture < 0) {
            return $amount;
        }

        if ($hoursUntilDeparture < $nearHours) {
            return round($amount * ($nearPercent / 100), 2);
        }

        if ($hoursUntilDeparture < $window) {
            return round($amount * ($withinPercent / 100), 2);
        }

        return round($amount * ($outsidePercent / 100), 2);
    }

    private function parseRefundRules(?string $raw): array
    {
        if (! $raw) {
            return [];
        }

        $trimmed = trim($raw);
        if ($trimmed === '' || $trimmed[0] !== '{') {
            return [];
        }

        $decoded = json_decode($trimmed, true);

        return is_array($decoded) ? $decoded : [];
    }

    /**
     * Process wallet payment
     */
    private function processWalletPayment(Booking $booking, Agency $agency): void
    {
        try {
            $this->walletService->debit(
                $agency,
                $booking->final_amount,
                "Booking payment for PNR: {$booking->pnr_code}",
                [
                    'booking_id' => $booking->id,
                    'trip_id' => $booking->trip_id,
                    'seat_id' => $booking->seat_id,
                ]
            );

            $booking->update(['payment_status' => 'completed']);
        } catch (Exception $e) {
            Log::error('Wallet payment failed for booking', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
            throw new Exception('Payment processing failed: ' . $e->getMessage());
        }
    }

    /**
     * Process refund
     */
    private function processRefund(Booking $booking): void
    {
        if (! $booking->isPaymentCompleted() || $booking->refund_amount <= 0) {
            return;
        }

        $existingRefund = \App\Models\WalletTransaction::query()
            ->where('agency_id', $booking->agency_id)
            ->where('type', 'credit')
            ->where('status', 'completed')
            ->where('metadata->booking_id', $booking->id)
            ->where(function ($q) {
                $q->where('description', 'like', 'Refund%')
                    ->orWhere('metadata->refund', true);
            })
            ->exists();

        if ($existingRefund) {
            return;
        }

        $this->walletService->credit(
            $booking->agency,
            $booking->refund_amount,
            "Refund for cancelled booking PNR: {$booking->pnr_code}",
            [
                'booking_id' => $booking->id,
                'refund' => true,
                'cancellation_reason' => $booking->cancellation_reason,
                'reference' => 'booking_refund:'.$booking->id,
            ]
        );
    }

    /**
     * Generate unique booking reference
     */
    private function generateBookingReference(): string
    {
        do {
            $reference = 'BK' . strtoupper(substr(md5(uniqid()), 0, 8));
        } while (Booking::where('booking_reference', $reference)->exists());

        return $reference;
    }
}

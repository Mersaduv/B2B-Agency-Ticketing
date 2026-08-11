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

    public function __construct(
        WalletService $walletService,
        NotificationService $notificationService,
        ScheduleService $scheduleService
    ) {
        $this->walletService = $walletService;
        $this->notificationService = $notificationService;
        $this->scheduleService = $scheduleService;
    }

    /**
     * Search available trips
     */
    public function searchTrips(array $criteria): array
    {
        // تولید خودکار سفرهای همیشگی برای تاریخ مورد نظر
        // CRITICAL FIX: Generate recurring trips ONLY if they don't exist for the searched date
        // This prevents creating duplicate trips when browsing different dates
        // The ScheduleService will also check for existing trips per schedule_id
        if (isset($criteria['departure_date'])) {
            try {
                $departureDate = Carbon::parse($criteria['departure_date']);
                $today = Carbon::today();
                $maxFutureDays = 30; // Maximum days in the future to generate trips
                $maxDate = $today->copy()->addDays($maxFutureDays);

                // بررسی اینکه آیا سفرهای همیشگی باید برای این تاریخ تولید شوند
                // فقط برای تاریخ‌های آینده یا امروز و در محدوده معقول (تا 30 روز آینده)
                if ($departureDate->gte($today) && $departureDate->lte($maxDate)) {
                    Log::info('Checking for recurring trips generation', [
                        'departure_date' => $departureDate->format('Y-m-d'),
                        'days_from_today' => $today->diffInDays($departureDate),
                        'within_range' => true
                    ]);

                    // پاک‌سازی سفرهای موقت قدیمی قبل از تولید سفر جدید
                    $this->scheduleService->cleanupTemporaryTrips();

                    // تولید سفرهای همیشگی برای این تاریخ
                    // ScheduleService will check for existing trips per schedule_id and skip if they exist
                    // This ensures no duplicates are created
                    $result = $this->scheduleService->generateTripsForDate($departureDate, true);

                    Log::info('Recurring trips generation result', [
                        'departure_date' => $departureDate->format('Y-m-d'),
                        'generated_count' => $result['generated_count'] ?? 0,
                        'skipped_count' => ($result['total_schedules'] ?? 0) - ($result['generated_count'] ?? 0),
                        'total_schedules' => $result['total_schedules'] ?? 0,
                        'errors' => $result['errors'] ?? []
                    ]);
                } else {
                    Log::info('Skipping trip generation - date out of range', [
                        'departure_date' => $departureDate->format('Y-m-d'),
                        'is_past' => $departureDate->lt($today),
                        'is_too_future' => $departureDate->gt($maxDate),
                        'max_future_days' => $maxFutureDays
                    ]);
                }
            } catch (\Exception $e) {
                Log::error('Error generating recurring trips during search', [
                    'error' => $e->getMessage(),
                    'departure_date' => $criteria['departure_date'] ?? null,
                    'trace' => $e->getTraceAsString()
                ]);
                // ادامه می‌دهیم حتی اگر تولید سفر با خطا مواجه شد
            }
        }

        $query = Trip::with(['route', 'company', 'vehicle', 'seats'])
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

        $trips = $query->orderBy('created_at', 'desc')
                    ->orderBy('departure_date', 'desc')
                    ->orderBy('departure_time', 'desc')
                    ->get();

        // CRITICAL FIX: Update seat availability for each trip to ensure accurate occupancy calculation
        // This ensures that available_seats and occupancy_percentage reflect the current bookings for each specific date
        foreach ($trips as $trip) {
            $trip->updateSeatAvailability();
            // Refresh the trip to get updated available_seats
            $trip->refresh();
        }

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
        });

        Log::info('Search trips results', [
            'departure_date' => $criteria['departure_date'] ?? null,
            'trips_count' => $trips->count(),
            'trip_ids' => $trips->pluck('id')->toArray(),
            'trip_dates' => $trips->pluck('departure_date')->toArray()
        ]);

        return $trips->map(function ($trip) use ($now, $appTimezone) {
                        // Calculate time until departure
                        // departure_time is cast as datetime:H:i, so it's a Carbon instance
                        // We need to extract just the time part (H:i:s) and combine with departure_date
                        if ($trip->departure_time instanceof Carbon) {
                            // Use toTimeString() to get H:i:s format
                            $timeString = $trip->departure_time->toTimeString(); // Returns H:i:s format
                        } elseif (is_string($trip->departure_time)) {
                            $timeString = $trip->departure_time;
                        } else {
                            // Fallback: try to parse as time
                            $timeString = Carbon::parse($trip->departure_time)->toTimeString();
                        }

                        $departureDateTime = Carbon::parse($trip->departure_date, $appTimezone)->setTimeFromTimeString($timeString);
                        $minutesUntilDeparture = $now->diffInMinutes($departureDateTime, false);
                        $departureWarning = $minutesUntilDeparture <= 30 && $minutesUntilDeparture > 0;

                        return [
                            'id' => $trip->id,
                            'trip_code' => $trip->trip_code,
                            'schedule_id' => $trip->schedule_id, // CRITICAL: Add schedule_id to identify recurring trips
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
                            'departure_warning' => $departureWarning, // Warning if departure is within 30 minutes
                            'minutes_until_departure' => $minutesUntilDeparture > 0 ? $minutesUntilDeparture : null,
                        ];
                    })->toArray();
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

            // Send notifications
            $this->notificationService->notifyBookingCreated($booking);

            return $booking;
        });
    }

    /**
     * Confirm a booking
     */
    public function confirmBooking(int $bookingId, int $userId): Booking
    {
        $booking = Booking::findOrFail($bookingId);

        if (!$booking->canBeConfirmed()) {
            throw new Exception('Booking cannot be confirmed');
        }

        return DB::transaction(function () use ($booking, $userId) {
            // Load agency relationship
            $booking->load('agency');

            // Process wallet payment if using wallet
            if ($booking->payment_method === 'wallet') {
                try {
                    // Determine if this is a group booking
                    $isGroupBooking = $booking->group_size > 1 || $booking->booking_type === 'group';

                    // Create appropriate description
                    if ($isGroupBooking) {
                        $description = "پرداخت بلیط گروهی - PNR: {$booking->pnr_code} ({$booking->group_size} صندلی)";
                    } else {
                        $description = "پرداخت بلیط - PNR: {$booking->pnr_code}";
                    }

                    $this->walletService->debit(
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
                        ]
                    );

                    $booking->update(['payment_status' => 'completed']);
                } catch (Exception $e) {
                    Log::error('Wallet payment failed during booking confirmation', [
                        'booking_id' => $booking->id,
                        'error' => $e->getMessage(),
                    ]);
                    throw new Exception('خطا در پردازش پرداخت: ' . $e->getMessage());
                }
            }

            $booking->confirm();
            $booking->update(['confirmed_by' => $userId]);

            // Mark seats as paid
            $booking->load(['tripSeat', 'seat']);

            // Mark ALL seats associated with this booking as paid
            // This includes:
            // 1. Primary seat (tripSeat/seat)
            // 2. All seats with booking_id = booking->id (for batch bookings)
            // 3. All seats in booking_metadata['seat_details']

            // Mark primary TripSeat as paid
            if ($booking->tripSeat) {
                $booking->tripSeat->markAsPaid();
            }

            // Mark primary Seat model as paid
            if ($booking->seat) {
                $booking->seat->markAsPaid();
            }

            // Mark ALL TripSeats with this booking_id as paid (for batch bookings with multiple seats)
            \App\Models\TripSeat::where('booking_id', $booking->id)
                ->where('trip_id', $booking->trip_id)
                ->get()
                ->each(function ($tripSeat) {
                    $tripSeat->markAsPaid();
                });

            // Also check booking_metadata['seat_details'] as backup (for batch bookings with multiple seats)
            if ($booking->booking_metadata && isset($booking->booking_metadata['seat_details']) && is_array($booking->booking_metadata['seat_details'])) {
                foreach ($booking->booking_metadata['seat_details'] as $seatDetail) {
                    if (isset($seatDetail['seat_id'])) {
                        $tripSeat = \App\Models\TripSeat::find($seatDetail['seat_id']);
                        if ($tripSeat && $tripSeat->booking_id === $booking->id) {
                            $tripSeat->markAsPaid();
                        }
                    }
                }
            }

            // If it's a group booking (multiple Booking records with same group_booking_id), mark all group seats as paid
            if ($booking->group_booking_id) {
                $groupBookings = Booking::where('group_booking_id', $booking->group_booking_id)
                    ->where('agency_id', $booking->agency_id)
                    ->get();

                foreach ($groupBookings as $groupBooking) {
                    $groupBooking->load(['tripSeat', 'seat']);
                    if ($groupBooking->tripSeat) {
                        $groupBooking->tripSeat->markAsPaid();
                    }
                    if ($groupBooking->seat) {
                        $groupBooking->seat->markAsPaid();
                    }

                    // Also check seat_details in group booking metadata
                    if ($groupBooking->booking_metadata && isset($groupBooking->booking_metadata['seat_details']) && is_array($groupBooking->booking_metadata['seat_details'])) {
                        foreach ($groupBooking->booking_metadata['seat_details'] as $seatDetail) {
                            if (isset($seatDetail['seat_id'])) {
                                $tripSeat = \App\Models\TripSeat::find($seatDetail['seat_id']);
                                if ($tripSeat) {
                                    $tripSeat->markAsPaid();
                                }
                            }
                        }
                    }
                }
            }

            // Update trip availability
            $booking->trip->updateSeatAvailability();

            // Send confirmation notification
            $this->notificationService->notifyBookingConfirmed($booking);

            return $booking;
        });
    }

    /**
     * Cancel a booking
     */
    public function cancelBooking(int $bookingId, string $reason = null, int $userId = null): Booking
    {
        $booking = Booking::findOrFail($bookingId);

        if (!$booking->canBeCancelled()) {
            throw new Exception('امکان لغو این بلیت وجود ندارد');
        }

        return DB::transaction(function () use ($booking, $reason, $userId) {
            // Calculate cancellation fee
            $cancellationFee = $this->calculateCancellationFee($booking);

            // Cancel the booking
            $booking->cancel($reason, $cancellationFee);
            $booking->update(['cancelled_by' => $userId]);

            // Release the seats (primary + companions)
            $booking->loadMissing(['seat', 'tripSeat']);

            $releasedSeatIds = [];

            if ($booking->seat) {
                $booking->seat->release();
                if ($booking->seat->id) {
                    $releasedSeatIds[] = $booking->seat->id;
                }
            }

            if ($booking->tripSeat) {
                $booking->tripSeat->release();
                if ($booking->tripSeat->id) {
                    $releasedSeatIds[] = $booking->tripSeat->id;
                }
            }

            $seatDetails = $booking->booking_metadata['seat_details'] ?? [];
            if (!empty($seatDetails) && is_array($seatDetails)) {
                foreach ($seatDetails as $detail) {
                    $seatId = $detail['seat_id'] ?? null;
                    if (!$seatId || in_array($seatId, $releasedSeatIds, true)) {
                        continue;
                    }

                    $tripSeat = TripSeat::find($seatId);
                    if ($tripSeat) {
                        $tripSeat->release();
                        $releasedSeatIds[] = $seatId;
                    }
                }
            }

            // Update trip availability
            $booking->trip->updateSeatAvailability();

            // Process refund if applicable
            if ($booking->refund_amount > 0) {
                $this->processRefund($booking);
            }

            // Send cancellation notification
            $this->notificationService->notifyBookingCancelled($booking);

            return $booking;
        });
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

        // Send completion notification
        $this->notificationService->notifyBookingCompleted($booking);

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
        $hoursUntilDeparture = now()->diffInHours($booking->trip->departure_time, false);

        if ($hoursUntilDeparture < 2) {
            return $booking->final_amount * 0.5; // 50% fee
        } elseif ($hoursUntilDeparture < 24) {
            return $booking->final_amount * 0.25; // 25% fee
        }

        return 0; // No fee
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
        if ($booking->refund_amount > 0) {
            $this->walletService->credit(
                $booking->agency,
                $booking->refund_amount,
                "Refund for cancelled booking PNR: {$booking->pnr_code}",
                [
                    'booking_id' => $booking->id,
                    'cancellation_reason' => $booking->cancellation_reason,
                ]
            );
        }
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

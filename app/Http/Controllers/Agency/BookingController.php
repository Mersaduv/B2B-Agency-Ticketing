<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Services\BookingService;
use App\Services\OperationLogger;
use App\Services\TicketPdfService;
use App\Services\WalletService;
use App\Models\Booking;
use App\Models\Trip;
use App\Models\Route;
use App\Models\Company;
use App\Models\TripSeat;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Carbon\Carbon;

class BookingController extends Controller
{
    private BookingService $bookingService;
    private WalletService $walletService;
    private TicketPdfService $ticketPdfService;
    private OperationLogger $operationLogger;

    public function __construct(
        BookingService $bookingService,
        WalletService $walletService,
        TicketPdfService $ticketPdfService,
        OperationLogger $operationLogger
    ) {
        $this->bookingService = $bookingService;
        $this->walletService = $walletService;
        $this->ticketPdfService = $ticketPdfService;
        $this->operationLogger = $operationLogger;
    }

    /**
     * Display booking dashboard with filters
     */
    public function index(Request $request): Response
    {
        $agency = Auth::user()->agency;

        $stats = $this->bookingService->getBookingStats($agency->id);

        // Build query with filters
        $query = Booking::with(['trip.route.originCity', 'trip.route.destinationCity', 'trip.company', 'seat', 'tripSeat'])
            ->where('agency_id', $agency->id);

        // Search filter
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('passenger_name', 'like', "%{$search}%")
                  ->orWhere('passenger_phone', 'like', "%{$search}%")
                  ->orWhere('pnr_code', 'like', "%{$search}%")
                  ->orWhere('booking_reference', 'like', "%{$search}%")
                  ->orWhere('passenger_national_id', 'like', "%{$search}%");
            });
        }

        // Status filter
        if ($request->filled('status') && $request->status !== '') {
            $query->where('status', $request->status);
        }

        // Payment status filter
        if ($request->filled('payment_status') && $request->payment_status !== '') {
            $query->where('payment_status', $request->payment_status);
        }

        // Booking type filter
        if ($request->filled('booking_type') && $request->booking_type !== '') {
            $query->where('booking_type', $request->booking_type);
        }

        // Date range filter
        if ($request->filled('date_from')) {
            $query->whereDate('booking_date', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $query->whereDate('booking_date', '<=', $request->date_to);
        }

        // Sorting
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');

        $allowedSortFields = ['created_at', 'booking_date', 'status', 'final_amount', 'passenger_name'];
        if (in_array($sortBy, $allowedSortFields)) {
            $query->orderBy($sortBy, $sortOrder);
        } else {
            $query->orderBy('created_at', 'desc');
        }

        // Paginate results
        $bookings = $query->paginate(15);

        $groupIds = $bookings->getCollection()
            ->pluck('group_booking_id')
            ->filter()
            ->unique()
            ->values();

        $groupStats = collect();
        if ($groupIds->isNotEmpty()) {
            $groupStats = Booking::query()
                ->where('agency_id', $agency->id)
                ->whereIn('group_booking_id', $groupIds)
                ->selectRaw('group_booking_id, COUNT(*) as group_size, SUM(final_amount) as group_total')
                ->groupBy('group_booking_id')
                ->get()
                ->keyBy('group_booking_id');
        }

        $bookings->through(function ($booking) use ($groupStats) {
            $groupTotal = $booking->final_amount;
            $groupSize = 1;

            if ($booking->group_booking_id && $groupStats->has($booking->group_booking_id)) {
                $stat = $groupStats->get($booking->group_booking_id);
                $groupTotal = (float) $stat->group_total;
                $groupSize = (int) $stat->group_size;
            }

            $booking->group_total_amount = $groupTotal;
            $booking->group_size = $groupSize;
            $booking->display_amount = $groupTotal;

            if ($booking->tripSeat) {
                $booking->seat_display = $booking->tripSeat->seat_no;
            } elseif ($booking->seat) {
                $booking->seat_display = $booking->seat->seat_number ?? $booking->seat->seat_no ?? 'نامشخص';
            } else {
                $booking->seat_display = 'نامشخص';
            }

            return $booking;
        });

        // Status options for filter
        $statusOptions = [
            ['value' => 'pending', 'label' => 'در انتظار'],
            ['value' => 'confirmed', 'label' => 'تایید شده'],
            ['value' => 'cancelled', 'label' => 'لغو شده'],
            ['value' => 'completed', 'label' => 'تکمیل شده'],
        ];

        // Payment status options
        $paymentStatusOptions = [
            ['value' => 'pending', 'label' => 'در انتظار پرداخت'],
            ['value' => 'paid', 'label' => 'پرداخت شده'],
            ['value' => 'failed', 'label' => 'ناموفق'],
            ['value' => 'refunded', 'label' => 'بازگشت داده شده'],
        ];

        // Booking type options
        $bookingTypeOptions = [
            ['value' => 'regular', 'label' => 'عادی'],
            ['value' => 'group', 'label' => 'گروهی'],
            ['value' => 'corporate', 'label' => 'سازمانی'],
        ];

        return Inertia::render('Agency/Bookings/Index', [
            'stats' => $stats,
            'bookings' => $bookings,
            'filters' => $request->only(['search', 'status', 'payment_status', 'booking_type', 'date_from', 'date_to', 'sort_by', 'sort_order']),
            'statusOptions' => $statusOptions,
            'paymentStatusOptions' => $paymentStatusOptions,
            'bookingTypeOptions' => $bookingTypeOptions,
        ]);
    }

    /**
     * Legacy search page — redirect to booking create flow
     */
    public function search()
    {
        return redirect()->route('agency.bookings.create');
    }

    /**
     * Search trips API
     */
    public function searchTrips(Request $request): JsonResponse
    {
        // Debug: Log the received data
        Log::info('Search trips request:', $request->all());

        $request->validate([
            'origin' => 'nullable|string',
            'destination' => 'nullable|string',
            'departure_date' => 'required|date|after_or_equal:today',
            'passengers' => 'integer|min:1|max:10',
            'trip_type' => 'nullable|string|in:regular,one_way,round_trip,charter',
            'bus_type' => 'nullable|string|in:Regular,VIP,Semi-VIP',
            'min_price' => 'nullable|numeric|min:0',
            'max_price' => 'nullable|numeric|min:0',
            'company' => 'nullable|string',
            'amenities' => 'nullable|array',
        ]);

        try {
            $criteria = $request->only([
                'origin', 'destination', 'departure_date',
                'trip_type', 'bus_type', 'min_price', 'max_price',
                'company', 'amenities'
            ]);

            $trips = $this->bookingService->searchTrips($criteria);

            return response()->json([
                'success' => true,
                'data' => $trips,
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Validation failed',
                'errors' => $e->errors(),
            ], 422);
        } catch (\Exception $e) {
            Log::error('Search trips error:', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'An error occurred while searching trips',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function materializeTrip(Request $request): JsonResponse
    {
        $data = $request->validate([
            'schedule_id' => 'required|exists:trip_schedules,id',
            'departure_date' => 'required|date|after_or_equal:today',
        ]);

        try {
            $trip = $this->bookingService->materializeTrip(
                (int) $data['schedule_id'],
                $data['departure_date']
            );

            return response()->json([
                'success' => true,
                'data' => [
                    'trip_id' => $trip->id,
                ],
            ]);
        } catch (\Exception $e) {
            Log::error('Materialize trip failed', [
                'schedule_id' => $data['schedule_id'],
                'departure_date' => $data['departure_date'],
                'error' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Get available seats for a trip
     */
    public function getSeats(Request $request, int $tripId): JsonResponse
    {
        $request->validate([
            'seat_type' => 'string|in:standard,vip,luxury,accessible',
            'seat_position' => 'string|in:window,aisle,middle',
            'accessible' => 'boolean',
            'amenities' => 'array',
        ]);

        $preferences = $request->only([
            'seat_type', 'seat_position', 'accessible', 'amenities'
        ]);

        try {
            $trip = Trip::findOrFail($tripId);

            $query = $trip->tripSeats()->with('booking');

            // Apply filters based on preferences
            if (isset($preferences['seat_type'])) {
                $query->whereJsonContains('seat_metadata->type', $preferences['seat_type']);
            }

            if (isset($preferences['seat_position'])) {
                $query->whereJsonContains('seat_metadata->position', $preferences['seat_position']);
            }

            if (isset($preferences['accessible']) && $preferences['accessible']) {
                $query->whereJsonContains('seat_metadata->accessible', true);
            }

            if (isset($preferences['amenities']) && is_array($preferences['amenities'])) {
                foreach ($preferences['amenities'] as $amenity) {
                    $query->whereJsonContains('seat_metadata->amenities', $amenity);
                }
            }

            $seats = $query->orderBy('seat_no')->get()->map(function ($tripSeat) use ($trip) {
                $metadata = $tripSeat->seat_metadata ?? [];

                $passengerGender = null;
                $booking = $tripSeat->booking;
                if ($booking) {
                    if ($booking->booking_metadata && isset($booking->booking_metadata['seat_details'])) {
                        $seatDetail = collect($booking->booking_metadata['seat_details'])->firstWhere('seat_id', $tripSeat->id);
                        if ($seatDetail && isset($seatDetail['passenger_gender'])) {
                            $passengerGender = $seatDetail['passenger_gender'];
                        }
                    }
                    if (!$passengerGender && $booking->booking_metadata && isset($booking->booking_metadata['companion_passengers'])) {
                        $companionPassenger = collect($booking->booking_metadata['companion_passengers'])->firstWhere('seat_id', $tripSeat->id);
                        if ($companionPassenger && isset($companionPassenger['gender'])) {
                            $passengerGender = $companionPassenger['gender'];
                        }
                    }
                    if (!$passengerGender && $booking->passenger_gender) {
                        $passengerGender = $booking->passenger_gender;
                    }
                }

                return [
                    'id' => $tripSeat->id,
                    'seat_number' => $tripSeat->seat_no,
                    'status' => $tripSeat->status,
                    'seat_type' => $metadata['type'] ?? 'standard',
                    'seat_position' => $metadata['position'] ?? 'middle',
                    'price' => $metadata['price'] ?? $trip->base_price ?? 0,
                    'is_accessible' => $metadata['accessible'] ?? false,
                    'amenities' => $metadata['amenities'] ?? [],
                    'has_power_outlet' => $metadata['power_outlet'] ?? false,
                    'has_wifi' => $metadata['wifi'] ?? false,
                    'hold_token' => $tripSeat->hold_token,
                    'hold_expires_at' => $tripSeat->hold_expires_at,
                    'held_by_agency_id' => $tripSeat->held_by_agency_id,
                    'booking_id' => $tripSeat->booking_id,
                    'passenger_gender' => $passengerGender,
                ];
            });

            // Add trip information
            $response = [
                'success' => true,
                'data' => $seats,
                'trip_info' => [
                    'total_seats' => $trip->total_seats,
                    'available_seats' => $trip->available_seats,
                    'actual_seats_count' => $seats->count(),
                ]
            ];

            return response()->json($response);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Release a seat hold
     */
    public function releaseSeat(Request $request): JsonResponse
    {
        $request->validate([
            'seat_id' => 'required|exists:trip_seats,id',
            'hold_token' => 'required|string',
        ]);

        try {
            $agency = Auth::user()->agency;
            $released = app(\App\Services\SeatInventoryService::class)
                ->releaseHoldForAgency((int) $request->seat_id, (int) $agency->id, $request->hold_token);

            if (! $released) {
                return response()->json([
                    'success' => false,
                    'message' => 'آزادسازی ممکن نیست؛ صندلی متعلق به شما نیست یا به بلیت متصل است',
                ], 400);
            }

            return response()->json([
                'success' => true,
                'message' => 'صندلی آزاد شد',
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Hold a seat
     */
    public function holdSeat(Request $request): JsonResponse
    {
        $request->validate([
            'trip_id' => 'required|exists:trips,id',
            'seat_id' => 'required|exists:trip_seats,id',
            'passenger_data' => 'array',
            'hold_minutes' => 'integer|min:5|max:30',
        ]);

        try {
            $agency = Auth::user()->agency;
            $tripSeat = TripSeat::findOrFail($request->seat_id);

            if ((int) $tripSeat->trip_id !== (int) $request->trip_id) {
                return response()->json([
                    'success' => false,
                    'message' => 'صندلی متعلق به این سفر نیست',
                ], 400);
            }

            if (! $tripSeat->relationLoaded('trip') || ! $tripSeat->trip) {
                $tripSeat->load('trip.company');
            }

            $ttlMinutes = (int) ($request->hold_minutes
                ?? $tripSeat->trip?->company?->defaultHoldMinutes()
                ?? 15);

            $held = app(\App\Services\SeatInventoryService::class)
                ->holdSeatForAgency($tripSeat, $agency->id, max(5, min(30, $ttlMinutes)) * 60);

            if (! $held) {
                return response()->json([
                    'success' => false,
                    'message' => 'صندلی در دسترس نیست یا قبلاً رزرو شده است',
                ], 400);
            }

            $tripSeat->refresh();

            return response()->json([
                'success' => true,
                'data' => [
                    'hold_token' => $tripSeat->hold_token,
                    'expires_at' => $tripSeat->hold_expires_at,
                    'seat_id' => $tripSeat->id,
                    'status' => $tripSeat->status,
                ],
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Create a booking
     */
public function store(Request $request): JsonResponse
    {
        $request->validate([
            'trip_id' => 'required|exists:trips,id',
            'seat_id' => 'required|exists:trip_seats,id',
            'passenger_name' => 'required|string|max:255',
            'passenger_phone' => 'required|string|max:20',
            'passenger_national_id' => 'required|string|max:20',
            'passenger_gender' => 'nullable|string|in:male,female,other',
            'passenger_birth_date' => 'nullable|date|before:today',
            'passenger_email' => 'nullable|email|max:255',
            'passenger_address' => 'nullable|string|max:500',
            'emergency_contact_name' => 'nullable|string|max:255',
            'emergency_contact_phone' => 'nullable|string|max:20',
            'booking_type' => 'nullable|string|in:regular,group,corporate',
            'special_requirements' => 'nullable|string|max:1000',
            'seat_preferences' => 'nullable|array',
            'payment_method' => 'nullable|string|in:wallet',
            'discount_amount' => 'prohibited',
            'tax_amount' => 'prohibited',
            'hold_token' => 'nullable|string',
            'group_booking_id' => 'nullable|string', // Add group booking support
            'group_size' => 'nullable|integer|min:1',
            'idempotency_key' => 'nullable|string|max:64',
        ]);

        $op = $this->operationLogger->start('AgencyBookingController', 'store', [
            'agency_id' => Auth::user()?->agency_id,
            'entity_type' => 'trip',
            'entity_id' => $request->trip_id,
            'request_meta' => [
                'trip_id' => $request->trip_id,
                'seat_id' => $request->seat_id,
                'payment_method' => $request->payment_method,
            ],
        ]);

        try {
            $agency = Auth::user()->agency;
            $tripSeat = TripSeat::findOrFail($request->seat_id);
            $trip = Trip::with(['route', 'company'])->findOrFail($request->trip_id);

            if ((int) $tripSeat->trip_id !== (int) $trip->id) {
                $this->operationLogger->fail($op, 'صندلی متعلق به این سفر نیست');
                return response()->json([
                    'success' => false,
                    'message' => 'صندلی متعلق به این سفر نیست',
                ], 422);
            }

            // Verify hold token if provided
            if ($request->hold_token && $tripSeat->hold_token !== $request->hold_token) {
                $this->operationLogger->fail($op, 'صندلی با hold token مطابقت ندارد');
                return response()->json([
                    'success' => false,
                    'message' => 'صندلی با hold token مطابقت ندارد',
                ], 400);
            }

            // Check if seat can be booked
            if (!$tripSeat->canBeBooked($agency->id)) {
                $this->operationLogger->fail($op, 'صندلی در دسترس نیست');
                return response()->json([
                    'success' => false,
                    'message' => 'صندلی در دسترس نیست یا رزرو آن منقضی شده است',
                ], 400);
            }

            // Server-side pricing only — ignore client discount/tax/payment_method
            $metadata = $tripSeat->seat_metadata ?? [];
            $basePrice = (float) ($metadata['price'] ?? $trip->base_price);
            $discountAmount = 0;
            $taxAmount = 0;
            $finalAmount = $basePrice;
            $paymentMethod = 'wallet';

            $walletError = $this->ensureWalletCanCover($agency, $paymentMethod, $finalAmount);
            if ($walletError) {
                $this->operationLogger->fail($op, 'موجودی کیف پول کافی نیست');
                return $walletError;
            }

            // Calculate fare breakdown
            $fareBreakdown = [
                'base' => $basePrice,
                'tax' => $taxAmount,
                'service_fee' => 0,
                'commission_amount' => 0,
                'currency' => 'AFN',
                'discount' => $discountAmount,
            ];

            // Generate PNR and booking reference before creating booking
            $bookingReference = $this->generateBookingReference();
            $pnrCode = $this->generatePnrCode($trip);

            // Generate or use provided group booking ID
            $groupBookingId = $request->group_booking_id;
            if (!$groupBookingId && $request->group_size && $request->group_size > 1) {
                $groupBookingId = 'GRP-' . strtoupper(Str::random(10));
            }

            // Check idempotency if provided
            $idempotencyKey = $request->idempotency_key;
            if ($idempotencyKey) {
                $existingBooking = Booking::where('idempotency_key', $idempotencyKey)->first();
                if ($existingBooking) {
                    return response()->json([
                        'success' => true,
                        'data' => [
                            'booking_id' => $existingBooking->id,
                            'pnr_code' => $existingBooking->pnr_code,
                            'booking_reference' => $existingBooking->booking_reference,
                            'final_amount' => $existingBooking->final_amount,
                            'status' => $existingBooking->status,
                            'qr_code' => $existingBooking->qr_code,
                            'group_booking_id' => $existingBooking->group_booking_id,
                            'group_size' => $existingBooking->group_size,
                        ],
                        'message' => 'Booking already exists (idempotent)',
                    ]);
                }
            }

            // Create booking + claim seat atomically (prevents double-sell)
            $booking = DB::transaction(function () use (
                $request,
                $agency,
                $trip,
                $tripSeat,
                $bookingReference,
                $pnrCode,
                $groupBookingId,
                $idempotencyKey,
                $basePrice,
                $discountAmount,
                $taxAmount,
                $finalAmount,
                $fareBreakdown
            ) {
                if ($idempotencyKey) {
                    $existing = Booking::where('idempotency_key', $idempotencyKey)->lockForUpdate()->first();
                    if ($existing) {
                        return $existing;
                    }
                }

                $booking = Booking::create([
                    'agency_id' => $agency->id,
                    'operator_id' => $trip->company_id,
                    'trip_id' => $trip->id,
                    'seat_id' => $tripSeat->id,
                    'passenger_name' => $request->passenger_name,
                    'passenger_phone' => $request->passenger_phone,
                    'passenger_national_id' => $request->passenger_national_id,
                    'passenger_gender' => $request->passenger_gender,
                    'passenger_birth_date' => $request->passenger_birth_date,
                    'passenger_email' => $request->passenger_email,
                    'passenger_address' => $request->passenger_address,
                    'emergency_contact_name' => $request->emergency_contact_name,
                    'emergency_contact_phone' => $request->emergency_contact_phone,
                    'contact_phone' => $request->contact_phone ?? $request->passenger_phone,
                    'booking_reference' => $bookingReference,
                    'idempotency_key' => $idempotencyKey,
                    'pnr' => $pnrCode,
                    'pnr_code' => $pnrCode,
                    'group_booking_id' => $groupBookingId,
                    'group_size' => $request->group_size ?? 1,
                    'total_amount' => $basePrice,
                    'discount_amount' => $discountAmount,
                    'tax_amount' => $taxAmount,
                    'final_amount' => $finalAmount,
                    'fare_breakdown' => $fareBreakdown,
                    'status' => 'pending',
                    'booking_type' => $request->booking_type ?? ($groupBookingId ? 'group' : 'regular'),
                    'special_requirements' => $request->special_requirements,
                    'notes' => $request->notes,
                    'seat_preferences' => $request->seat_preferences,
                    'payment_method' => 'wallet',
                    'payment_status' => 'pending',
                    'booking_source' => 'agency',
                    'booking_channel' => 'web',
                    'booking_ip' => $request->ip(),
                    'user_agent' => $request->userAgent(),
                    'booking_date' => now(),
                    'issued_at' => now(),
                    'expires_at' => now()->addHours(2),
                    'created_by' => Auth::id(),
                    'issued_by' => Auth::id(),
                ]);

                app(\App\Services\SeatInventoryService::class)
                    ->claimSeatsForBooking([$tripSeat->id], $booking->id, $agency->id, $trip->id);

                $tripSeat->refresh();

                $kabulTz = 'Asia/Kabul';
                $departureJalali = $trip->departure_date
                    ? $this->ticketPdfService->formatJalaliDate(Carbon::parse($trip->departure_date)->setTimezone($kabulTz))
                    : '';
                $issuedJalali = $this->ticketPdfService->formatJalaliDateTime(Carbon::now($kabulTz));

                $qrData = [
                    'شناسه_بلیت' => $booking->id,
                    'کد_پرواز' => $pnrCode,
                    'نام_مسافر' => $request->passenger_name,
                    'شماره_صندلی' => $tripSeat->seat_no,
                    'مبدا' => $trip->route->originCity->name ?? $trip->route->origin ?? '',
                    'مقصد' => $trip->route->destinationCity->name ?? $trip->route->destination ?? '',
                    'تاریخ_حرکت' => $departureJalali,
                    'ساعت_حرکت' => $trip->departure_time ?
                        (is_string($trip->departure_time) ?
                            $trip->departure_time :
                            (method_exists($trip->departure_time, 'format') ? $trip->departure_time->format('H:i') : $trip->departure_time)
                        ) : '',
                    'شرکت' => $trip->company->name ?? '',
                    'نوع_اتوبوس' => $trip->bus_type ?? '',
                    'قیمت' => number_format($finalAmount) . ' افغانی',
                    'وضعیت' => 'در انتظار تأیید',
                    'تاریخ_صدور' => $issuedJalali,
                ];

                $qrPayload = [
                    'pnr' => $pnrCode,
                    'trip_id' => $trip->id,
                    'agency_id' => $agency->id,
                    'seat_id' => $tripSeat->id,
                    'issued_at' => now()->timestamp,
                ];
                $qrSignature = hash_hmac('sha256', json_encode($qrPayload), config('app.key'));

                $booking->update([
                    'qr_code_data' => json_encode($qrData, JSON_UNESCAPED_UNICODE),
                    'qr_code' => base64_encode(json_encode($qrData, JSON_UNESCAPED_UNICODE)),
                    'qr_signature' => $qrSignature,
                ]);

                return $booking->fresh();
            });

            // Note: Payment will be processed when booking is confirmed

            $this->operationLogger->success($op, [
                'booking_id' => $booking->id,
                'agency_id' => $booking->agency_id,
                'final_amount' => (float) $booking->final_amount,
                'payment_status' => $booking->payment_status,
                'status' => $booking->status,
                'seat_claimed' => true,
                'wallet_debited' => false,
            ], [
                'agency_id' => $booking->agency_id,
                'entity_type' => 'booking',
                'entity_id' => $booking->id,
            ]);

            return response()->json([
                'success' => true,
                'data' => [
                    'booking_id' => $booking->id,
                    'pnr_code' => $booking->pnr_code,
                    'booking_reference' => $booking->booking_reference,
                    'final_amount' => $booking->final_amount,
                    'status' => $booking->status,
                    'qr_code' => $booking->qr_code,
                    'group_booking_id' => $booking->group_booking_id,
                    'group_size' => $booking->group_size,
                ],
                'message' => 'Booking created successfully',
            ]);
        } catch (\InvalidArgumentException $e) {
            $this->operationLogger->fail($op, $e);
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 409);
        } catch (\Exception $e) {
            $this->operationLogger->fail($op, $e);
            Log::error('Booking creation error: ' . $e->getMessage(), [
                'request_data' => $request->all(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'خطا در ایجاد بلیت: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Create multiple bookings in a single request (BATCH BOOKING) - FIXED DUPLICATE BUG
     */
    public function storeBatch(Request $request): JsonResponse
    {
        $request->validate([
            'trip_id' => 'required|exists:trips,id',
            'selected_seats' => 'required|array|min:1',
            'selected_seats.*.seat_id' => 'required|exists:trip_seats,id',
            'passenger_name' => 'required|string|max:255',
            'passenger_phone' => 'required|string|max:20',
            'passenger_national_id' => 'required|string|max:20',
            'passenger_gender' => 'nullable|string|in:male,female,other',
            'passenger_birth_date' => 'nullable|date|before:today',
            'passenger_email' => 'nullable|email|max:255',
            'passenger_address' => 'nullable|string|max:500',
            'emergency_contact_name' => 'nullable|string|max:255',
            'emergency_contact_phone' => 'nullable|string|max:20',
            'booking_type' => 'nullable|string|in:regular,group,corporate',
            'special_requirements' => 'nullable|string|max:1000',
            'payment_method' => 'nullable|string|in:wallet',
            'discount_amount' => 'prohibited',
            'tax_amount' => 'prohibited',
            'group_booking_id' => 'nullable|string',
            'group_size' => 'nullable|integer|min:1',
            'idempotency_key' => 'required|string|max:64',
            'companion_passengers' => 'nullable|array|max:50',
            'companion_passengers.*.seat_id' => 'nullable|integer',
            'companion_passengers.*.full_name' => 'nullable|string|max:255',
            'companion_passengers.*.gender' => 'nullable|string|in:male,female,other',
        ]);

        $op = $this->operationLogger->start('AgencyBookingController', 'storeBatch', [
            'agency_id' => Auth::user()?->agency_id,
            'entity_type' => 'trip',
            'entity_id' => $request->trip_id,
            'request_meta' => [
                'trip_id' => $request->trip_id,
                'seat_count' => count($request->selected_seats ?? []),
                'payment_method' => $request->payment_method,
            ],
        ]);

        try {
            $agency = Auth::user()->agency;
            $trip = Trip::with(['route', 'company'])->findOrFail($request->trip_id);
            $selectedSeats = $request->selected_seats;
            $companionPassengers = collect($request->input('companion_passengers', []));
            $companionsBySeatId = $companionPassengers->keyBy('seat_id');

            // Validate all seats are available and belong to trip
            foreach ($selectedSeats as $seatData) {
                $tripSeat = TripSeat::findOrFail($seatData['seat_id']);
                if ((int) $tripSeat->trip_id !== (int) $trip->id) {
                    $this->operationLogger->fail($op, "صندلی {$tripSeat->seat_no} متعلق به این سفر نیست");
                    return response()->json([
                        'success' => false,
                        'message' => "صندلی {$tripSeat->seat_no} متعلق به این سفر نیست",
                    ], 422);
                }
                if (!$tripSeat->canBeBooked($agency->id)) {
                    $this->operationLogger->fail($op, "صندلی {$tripSeat->seat_no} در دسترس نیست");
                    return response()->json([
                        'success' => false,
                        'message' => "صندلی {$tripSeat->seat_no} در دسترس نیست",
                    ], 400);
                }
            }

            // Server-side pricing only
            $totalBasePrice = 0;
            $seatNumbers = [];
            foreach ($selectedSeats as $seatData) {
                $tripSeat = TripSeat::findOrFail($seatData['seat_id']);
                $metadata = $tripSeat->seat_metadata ?? [];
                $seatPrice = (float) ($metadata['price'] ?? $trip->base_price);
                $totalBasePrice += $seatPrice;
                $seatNumbers[] = $tripSeat->seat_no;
            }

            $discountAmount = 0;
            $taxAmount = 0;
            $finalAmount = $totalBasePrice;
            $paymentMethod = 'wallet';

            $walletError = $this->ensureWalletCanCover($agency, $paymentMethod, $finalAmount);
            if ($walletError) {
                $this->operationLogger->fail($op, 'موجودی کیف پول کافی نیست');
                return $walletError;
            }

            // Calculate fare breakdown
            $fareBreakdown = [
                'base' => $totalBasePrice,
                'tax' => $taxAmount,
                'service_fee' => 0,
                'commission_amount' => 0,
                'currency' => 'AFN',
                'discount' => $discountAmount,
            ];

            // Generate PNR and booking reference
            $bookingReference = $this->generateBookingReference();
            $pnrCode = $this->generatePnrCode($trip);

            // Generate or use provided group booking ID
            $groupBookingId = $request->group_booking_id;
            if (!$groupBookingId && count($selectedSeats) > 1) {
                $groupBookingId = 'GRP-' . strtoupper(Str::random(10));
            }

            // Check idempotency if provided
            $idempotencyKey = $request->idempotency_key;
            if ($idempotencyKey) {
                $existingBooking = Booking::where('idempotency_key', $idempotencyKey)->first();
                if ($existingBooking) {
                    return response()->json([
                        'success' => true,
                        'data' => [
                            'booking_id' => $existingBooking->id,
                            'pnr_code' => $existingBooking->pnr_code,
                            'booking_reference' => $existingBooking->booking_reference,
                            'final_amount' => $existingBooking->final_amount,
                            'status' => $existingBooking->status,
                            'qr_code' => $existingBooking->qr_code,
                            'group_booking_id' => $existingBooking->group_booking_id,
                            'group_size' => $existingBooking->group_size,
                            'seat_numbers' => $seatNumbers,
                        ],
                        'message' => 'Booking already exists (idempotent)',
                    ]);
                }
            }

            // Prepare seat details for metadata
            $seatDetails = [];
            foreach ($selectedSeats as $seatData) {
                $tripSeat = TripSeat::findOrFail($seatData['seat_id']);
                $metadata = $tripSeat->seat_metadata ?? [];
                $seatPrice = $metadata['price'] ?? $trip->base_price;
                $isSupervisorSeat = $seatData['is_supervisor'] ?? false;
                $companionInfo = $companionsBySeatId->get($tripSeat->id);
                $passengerName = $seatData['passenger_name']
                    ?? ($isSupervisorSeat ? $request->passenger_name : ($companionInfo['full_name'] ?? null));
                $passengerGender = $seatData['passenger_gender']
                    ?? ($isSupervisorSeat ? $request->passenger_gender : ($companionInfo['gender'] ?? null));

                $seatDetails[] = [
                    'seat_id' => $tripSeat->id,
                    'seat_number' => $tripSeat->seat_no,
                    'price' => $seatPrice,
                    'type' => $metadata['type'] ?? 'standard',
                    'is_supervisor' => $isSupervisorSeat,
                    'passenger_name' => $passengerName,
                    'passenger_gender' => $passengerGender,
                ];
            }

            // Create SINGLE booking for ALL seats atomically
            $booking = DB::transaction(function () use (
                $request,
                $agency,
                $trip,
                $selectedSeats,
                $seatNumbers,
                $seatDetails,
                $companionPassengers,
                $bookingReference,
                $pnrCode,
                $groupBookingId,
                $idempotencyKey,
                $totalBasePrice,
                $discountAmount,
                $taxAmount,
                $finalAmount,
                $fareBreakdown
            ) {
                if ($idempotencyKey) {
                    $existing = Booking::where('idempotency_key', $idempotencyKey)->lockForUpdate()->first();
                    if ($existing) {
                        return $existing;
                    }
                }

                $seatIds = array_map(fn ($s) => (int) $s['seat_id'], $selectedSeats);

                $booking = Booking::create([
                    'agency_id' => $agency->id,
                    'operator_id' => $trip->company_id,
                    'trip_id' => $trip->id,
                    'seat_id' => $selectedSeats[0]['seat_id'],
                    'passenger_name' => $request->passenger_name,
                    'passenger_phone' => $request->passenger_phone,
                    'passenger_national_id' => $request->passenger_national_id,
                    'passenger_gender' => $request->passenger_gender,
                    'passenger_birth_date' => $request->passenger_birth_date,
                    'passenger_email' => $request->passenger_email,
                    'passenger_address' => $request->passenger_address,
                    'emergency_contact_name' => $request->emergency_contact_name,
                    'emergency_contact_phone' => $request->emergency_contact_phone,
                    'contact_phone' => $request->contact_phone ?? $request->passenger_phone,
                    'booking_reference' => $bookingReference,
                    'idempotency_key' => $idempotencyKey,
                    'pnr' => $pnrCode,
                    'pnr_code' => $pnrCode,
                    'group_booking_id' => $groupBookingId,
                    'group_size' => count($selectedSeats),
                    'total_amount' => $totalBasePrice,
                    'discount_amount' => $discountAmount,
                    'tax_amount' => $taxAmount,
                    'final_amount' => $finalAmount,
                    'fare_breakdown' => $fareBreakdown,
                    'status' => 'pending',
                    'booking_type' => $request->booking_type ?? (count($selectedSeats) > 1 ? 'group' : 'regular'),
                    'special_requirements' => $request->special_requirements,
                    'notes' => $request->notes,
                    'seat_preferences' => $seatDetails,
                    'booking_metadata' => [
                        'is_batch_booking' => true,
                        'seat_count' => count($selectedSeats),
                        'primary_seat_id' => $request->input('primary_seat_id'),
                        'seat_details' => $seatDetails,
                        'companion_passengers' => $companionPassengers->map(function ($companion) {
                            return [
                                'seat_id' => $companion['seat_id'] ?? null,
                                'seat_number' => $companion['seat_number'] ?? null,
                                'full_name' => $companion['full_name'] ?? null,
                                'gender' => $companion['gender'] ?? null,
                            ];
                        })->values()->toArray(),
                    ],
                    'payment_method' => 'wallet',
                    'payment_status' => 'pending',
                    'booking_source' => 'agency',
                    'booking_channel' => 'web',
                    'booking_ip' => $request->ip(),
                    'user_agent' => $request->userAgent(),
                    'booking_date' => now(),
                    'issued_at' => now(),
                    'expires_at' => now()->addHours(2),
                    'created_by' => Auth::id(),
                    'issued_by' => Auth::id(),
                ]);

                app(\App\Services\SeatInventoryService::class)
                    ->claimSeatsForBooking($seatIds, $booking->id, $agency->id, $trip->id);

                $kabulTz = 'Asia/Kabul';
                $departureJalali = $trip->departure_date
                    ? $this->ticketPdfService->formatJalaliDate(Carbon::parse($trip->departure_date)->setTimezone($kabulTz))
                    : '';
                $issuedJalali = $this->ticketPdfService->formatJalaliDateTime(Carbon::now($kabulTz));

                $qrData = [
                    'شناسه_بلیت' => $booking->id,
                    'کد_پرواز' => $pnrCode,
                    'نام_مسافر' => $request->passenger_name,
                    'شماره_صندلی' => implode(', ', $seatNumbers),
                    'تعداد_صندلی' => count($selectedSeats),
                    'مبدا' => $trip->route->originCity->name ?? $trip->route->origin ?? '',
                    'مقصد' => $trip->route->destinationCity->name ?? $trip->route->destination ?? '',
                    'تاریخ_حرکت' => $departureJalali,
                    'ساعت_حرکت' => $trip->departure_time ?
                        (is_string($trip->departure_time) ?
                            $trip->departure_time :
                            (method_exists($trip->departure_time, 'format') ? $trip->departure_time->format('H:i') : $trip->departure_time)
                        ) : '',
                    'شرکت' => $trip->company->name ?? '',
                    'نوع_اتوبوس' => $trip->bus_type ?? '',
                    'قیمت_کل' => number_format($finalAmount) . ' افغانی',
                    'وضعیت' => 'در انتظار تأیید',
                    'تاریخ_صدور' => $issuedJalali,
                ];

                $qrPayload = [
                    'pnr' => $pnrCode,
                    'trip_id' => $trip->id,
                    'agency_id' => $agency->id,
                    'seat_ids' => $seatIds,
                    'issued_at' => now()->timestamp,
                ];
                $qrSignature = hash_hmac('sha256', json_encode($qrPayload), config('app.key'));

                $booking->update([
                    'qr_code_data' => json_encode($qrData, JSON_UNESCAPED_UNICODE),
                    'qr_code' => base64_encode(json_encode($qrData, JSON_UNESCAPED_UNICODE)),
                    'qr_signature' => $qrSignature,
                ]);

                return $booking->fresh();
            });

            $this->operationLogger->success($op, [
                'booking_id' => $booking->id,
                'agency_id' => $booking->agency_id,
                'final_amount' => (float) $booking->final_amount,
                'seat_count' => count($selectedSeats),
                'payment_status' => $booking->payment_status,
                'status' => $booking->status,
                'seat_claimed' => true,
                'wallet_debited' => false,
            ], [
                'agency_id' => $booking->agency_id,
                'entity_type' => 'booking',
                'entity_id' => $booking->id,
            ]);

            return response()->json([
                'success' => true,
                'data' => [
                    'booking_id' => $booking->id,
                    'pnr_code' => $booking->pnr_code,
                    'booking_reference' => $booking->booking_reference,
                    'final_amount' => $booking->final_amount,
                    'status' => $booking->status,
                    'qr_code' => $booking->qr_code,
                    'group_booking_id' => $booking->group_booking_id,
                    'group_size' => $booking->group_size,
                    'seat_numbers' => $seatNumbers,
                ],
                'message' => count($selectedSeats) === 1 ?
                    'Booking created successfully' :
                    'Group booking created successfully for ' . count($selectedSeats) . ' seats',
            ]);
        } catch (\InvalidArgumentException $e) {
            $this->operationLogger->fail($op, $e);
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 409);
        } catch (\Exception $e) {
            $this->operationLogger->fail($op, $e);
            Log::error('Batch booking creation error: ' . $e->getMessage(), [
                'request_data' => $request->all(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'خطا در ایجاد بلیت: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Generate booking reference
     */
    private function generateBookingReference(): string
    {
        do {
            $reference = 'BK' . strtoupper(Str::random(8));
        } while (Booking::where('booking_reference', $reference)->exists());

        return $reference;
    }

    /**
     * Generate PNR code in format: <CityCode>-<YYMMDD>-<Seq4>
     */
    private function generatePnrCode($trip): string
    {
        // Determine city code using destination city name/slug; fall back to origin or default
        $rawCity = $trip->route->destinationCity->code
            ?? $trip->route->destinationCity->slug
            ?? $trip->route->destinationCity->name_en
            ?? $trip->route->destinationCity->name
            ?? $trip->route->destination
            ?? $trip->route->origin
            ?? 'KBL';

        // Normalize: remove spaces/dashes, convert to uppercase, keep alphanumeric
        $normalized = strtoupper(preg_replace('/[^A-Z0-9]/', '', str_replace([' ', '-', '_'], '', $rawCity)));

        if (strlen($normalized) < 3) {
            $normalized = strtoupper(
                str_pad($normalized, 3, 'X')
            );
        }

        $cityCode = substr($normalized, 0, 3);

        // Get date in YYMMDD format
        $dateCode = $trip->departure_date->format('ymd');

        // Generate unique 4-digit sequence for this day and city
        $basePattern = $cityCode . '-' . $dateCode . '-%';
        $existingCount = Booking::where('pnr_code', 'LIKE', $basePattern)
                               ->orWhere('pnr', 'LIKE', $basePattern)
                               ->count();

        do {
            $sequence = str_pad($existingCount + 1, 4, '0', STR_PAD_LEFT);
            $pnr = $cityCode . '-' . $dateCode . '-' . $sequence;
            $existingCount++;
        } while (Booking::where('pnr_code', $pnr)->orWhere('pnr', $pnr)->exists());

        return $pnr;
    }

    /**
     * Show booking details
     */
    public function show($id): Response
    {
        $booking = Booking::with(['trip.route.originCity', 'trip.route.destinationCity', 'trip.company', 'trip.tripSeats', 'seat', 'agency', 'tripSeat'])
            ->where('agency_id', Auth::user()->agency_id)
            ->findOrFail((int) $id);

        // Add seat display for single booking too
        if ($booking->tripSeat) {
            $booking->seat_display = $booking->tripSeat->seat_no;
        } elseif ($booking->seat) {
            $booking->seat_display = $booking->seat->seat_number ?? $booking->seat->seat_no ?? 'نامشخص';
        } else {
            $booking->seat_display = 'نامشخص';
        }

        // Load group bookings if this is part of a group
        $groupBookings = [];
        if ($booking->group_booking_id) {
            $groupBookings = Booking::with(['tripSeat', 'seat'])
                ->where('group_booking_id', $booking->group_booking_id)
                ->where('agency_id', Auth::user()->agency_id)
                ->orderBy('created_at')
                ->get()
                ->map(function ($groupBooking) {
                    // Debug: Add seat number information
                    if ($groupBooking->tripSeat) {
                        $groupBooking->seat_display = $groupBooking->tripSeat->seat_no;
                    } elseif ($groupBooking->seat) {
                        $groupBooking->seat_display = $groupBooking->seat->seat_number ?? $groupBooking->seat->seat_no ?? 'نامشخص';
                    } else {
                        $groupBooking->seat_display = 'نامشخص';
                    }
                    return $groupBooking;
                });
        }

        // Ensure nested relations are properly serialized
        $bookingData = $booking->toArray();
        if ($booking->trip && $booking->trip->route) {
            $bookingData['trip']['route']['originCity'] = $booking->trip->route->originCity ? $booking->trip->route->originCity->toArray() : null;
            $bookingData['trip']['route']['destinationCity'] = $booking->trip->route->destinationCity ? $booking->trip->route->destinationCity->toArray() : null;
        }

        // Handle batch booking metadata for new booking method
        if ($booking->booking_metadata && isset($booking->booking_metadata['is_batch_booking']) && $booking->booking_metadata['is_batch_booking']) {
            // This is a new batch booking - enhance seat details if needed
            if (isset($booking->booking_metadata['seat_details'])) {
                $enhancedSeatDetails = [];
                $companionPassengers = collect($booking->booking_metadata['companion_passengers'] ?? [])->keyBy('seat_id');
                foreach ($booking->booking_metadata['seat_details'] as $seatDetail) {
                    $tripSeat = TripSeat::find($seatDetail['seat_id']);
                    if ($tripSeat) {
                        $detailData = $seatDetail;
                        $detailData['seat_number'] = $tripSeat->seat_no;
                        $detailData['price'] = $seatDetail['price'] ?? ($tripSeat->seat_metadata['price'] ?? $booking->trip->base_price ?? 0);
                        $detailData['type'] = $seatDetail['type'] ?? ($tripSeat->seat_metadata['type'] ?? 'standard');

                        if (!isset($detailData['passenger_name'])) {
                            if (!empty($seatDetail['is_supervisor'])) {
                                $detailData['passenger_name'] = $booking->passenger_name;
                            } else {
                                $detailData['passenger_name'] = $companionPassengers->get($tripSeat->id)['full_name'] ?? null;
                            }
                        }

                        if (!isset($detailData['passenger_gender'])) {
                            if (!empty($seatDetail['is_supervisor'])) {
                                $detailData['passenger_gender'] = $booking->passenger_gender;
                            } else {
                                $detailData['passenger_gender'] = $companionPassengers->get($tripSeat->id)['gender'] ?? null;
                            }
                        }

                        $enhancedSeatDetails[] = $detailData;
                    }
                }
                $bookingData['booking_metadata']['seat_details'] = $enhancedSeatDetails;
            }
        }

        return Inertia::render('Agency/Bookings/Show', [
            'booking' => $bookingData,
            'groupBookings' => $groupBookings,
        ]);
    }

    /**
     * Download/Print booking ticket as PDF
     */
    public function download(int $id)
    {
        $booking = Booking::with(['trip.route.originCity', 'trip.route.destinationCity', 'trip.company', 'tripSeat', 'agency', 'operator', 'issuedByUser'])
            ->where('agency_id', Auth::user()->agency_id)
            ->findOrFail($id);

        // DEV: چاپ/دانلود مجدد در زمان توسعه مجاز است — printed_at به‌روزرسانی نمی‌شود
        return $this->ticketPdfService->downloadResponse($booking);
    }

    /**
     * Print ticket (HTML view — opens in browser for printing)
     */
    public function print(int $id)
    {
        $booking = Booking::with(['trip.route.originCity', 'trip.route.destinationCity', 'trip.company', 'tripSeat', 'agency', 'operator', 'issuedByUser'])
            ->where('agency_id', Auth::user()->agency_id)
            ->findOrFail($id);

        return view('tickets.pdf', $this->ticketPdfService->buildTicketViewData($booking, autoPrint: true));
    }

    /**
     * بازتولید/به‌روزرسانی داده‌های QR Code با وضعیت فعلی و تاریخ‌های شمسی کابل
     */
    private function refreshQrCodeData(Booking $booking): void
    {
        try {
            $kabulTz = 'Asia/Kabul';
            $trip = $booking->trip()->with(['route.originCity', 'route.destinationCity', 'company'])->first();
            if (!$trip) {
                return;
            }

            $departureJalali = $trip->departure_date
                ? $this->ticketPdfService->formatJalaliDate(\Carbon\Carbon::parse($trip->departure_date)->setTimezone($kabulTz))
                : '';
            $issuedAt = $booking->issued_at ? \Carbon\Carbon::parse($booking->issued_at)->setTimezone($kabulTz) : \Carbon\Carbon::now($kabulTz);
            $issuedJalali = $this->ticketPdfService->formatJalaliDateTime($issuedAt);

            // Try to decode existing qr_code_data if present
            $existing = [];
            if (!empty($booking->qr_code_data)) {
                $decoded = json_decode($booking->qr_code_data, true);
                if (is_array($decoded)) {
                    $existing = $decoded;
                }
            }

            // Build updated data preserving unrelated keys
            $updated = $existing;
            $updated['شناسه_بلیت'] = $booking->id;
            $updated['کد_پرواز'] = $booking->pnr_code ?? $booking->pnr ?? ($updated['کد_پرواز'] ?? null);
            $updated['نام_مسافر'] = $booking->passenger_name ?? ($updated['نام_مسافر'] ?? null);
            $updated['مبدا'] = $trip->route->originCity->name ?? $trip->route->origin ?? ($updated['مبدا'] ?? null);
            $updated['مقصد'] = $trip->route->destinationCity->name ?? $trip->route->destination ?? ($updated['مقصد'] ?? null);
            $updated['شرکت'] = $trip->company->name ?? ($updated['شرکت'] ?? null);
            $updated['تاریخ_حرکت'] = $departureJalali;
            $updated['ساعت_حرکت'] = $trip->departure_time
                ? (is_string($trip->departure_time) ? $trip->departure_time : (method_exists($trip->departure_time, 'format') ? $trip->departure_time->format('H:i') : $trip->departure_time))
                : ($updated['ساعت_حرکت'] ?? null);
            $updated['وضعیت'] = $booking->status;
            $updated['تاریخ_صدور'] = $issuedJalali;

            $booking->update([
                'qr_code_data' => json_encode($updated, JSON_UNESCAPED_UNICODE),
            ]);
        } catch (\Throwable $e) {
            \Log::warning('Failed to refresh QR code data', [
                'booking_id' => $booking->id,
                'error' => $e->getMessage(),
            ]);
        }
    }

    /**
     * Confirm a booking
     */
    public function confirm(int $id): JsonResponse
    {
        try {
            $agencyId = Auth::user()?->agency_id;
            $owned = Booking::query()
                ->whereKey($id)
                ->where('agency_id', $agencyId)
                ->exists();

            if (! $owned) {
                return response()->json([
                    'success' => false,
                    'message' => 'دسترسی به این بلیت مجاز نیست',
                ], 403);
            }

            $booking = $this->bookingService->confirmBooking($id, Auth::id());

            // Update QR data with latest status and dates (Jalali/Kabul)
            $this->refreshQrCodeData($booking);

            return response()->json([
                'success' => true,
                'message' => 'Booking confirmed successfully',
                'data' => [
                    'status' => $booking->status,
                    'confirmed_at' => $booking->confirmed_at,
                ],
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Cancel a booking
     */
    public function cancel(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'reason' => 'nullable|string|max:500',
        ]);

        try {
            $agencyId = Auth::user()?->agency_id;
            $owned = Booking::query()
                ->whereKey($id)
                ->where('agency_id', $agencyId)
                ->exists();

            if (! $owned) {
                return response()->json([
                    'success' => false,
                    'message' => 'دسترسی به این بلیت مجاز نیست',
                ], 403);
            }

            $booking = $this->bookingService->cancelBooking(
                $id,
                $request->reason,
                Auth::id()
            );

            // Update QR data with latest status and dates (Jalali/Kabul)
            $this->refreshQrCodeData($booking);

            return response()->json([
                'success' => true,
                'message' => 'Booking cancelled successfully',
                'data' => [
                    'status' => $booking->status,
                    'cancelled_at' => $booking->cancelled_at,
                    'refund_amount' => $booking->refund_amount,
                ],
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }

    /**
     * Get booking list with filters
     */
    public function getBookings(Request $request): JsonResponse
    {
        $request->validate([
            'status' => 'nullable|string|in:pending,confirmed,cancelled,completed',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date|after_or_equal:date_from',
            'search' => 'nullable|string|max:255',
            'per_page' => 'integer|min:1|max:100',
        ]);

        $agency = Auth::user()->agency;

        $query = Booking::with(['trip.route', 'seat'])
            ->where('agency_id', $agency->id);

        if ($request->status) {
            $query->where('status', $request->status);
        }

        if ($request->date_from) {
            $query->whereDate('booking_date', '>=', $request->date_from);
        }

        if ($request->date_to) {
            $query->whereDate('booking_date', '<=', $request->date_to);
        }

        if ($request->search) {
            $query->where(function ($q) use ($request) {
                $q->where('passenger_name', 'like', "%{$request->search}%")
                  ->orWhere('pnr_code', 'like', "%{$request->search}%")
                  ->orWhere('booking_reference', 'like', "%{$request->search}%");
            });
        }

        $bookings = $query->orderBy('created_at', 'desc')
            ->paginate($request->per_page ?? 15);

        return response()->json([
            'success' => true,
            'data' => $bookings,
        ]);
    }

    /**
     * Get routes for search
     */
    public function getRoutes(): JsonResponse
    {
        $routes = Route::with(['originCity', 'destinationCity'])
            ->where('is_active', true)
            ->get()
            ->map(function ($route) {
                return [
                    'origin' => $route->originCity ? $route->originCity->name : 'Unknown',
                    'destination' => $route->destinationCity ? $route->destinationCity->name : 'Unknown',
                ];
            })
            ->unique(function ($item) {
                return $item['origin'] . '-' . $item['destination'];
            })
            ->values();

        return response()->json([
            'success' => true,
            'data' => $routes,
        ]);
    }

    /**
     * Get companies
     */
    public function getCompanies(): JsonResponse
    {
        $companies = Company::select('id', 'name', 'logo')
            ->where('status', 'active')
            ->orderBy('name')
            ->get();

        return response()->json([
            'success' => true,
            'data' => $companies,
        ]);
    }

    /**
     * Show create booking form
     */
public function create(Request $request)
    {
        $tripId = $request->get('trip_id');
        $trip = null;
        $seats = [];

        if ($tripId) {
            $trip = Trip::with(['route.originCity', 'route.destinationCity', 'company', 'tripSeats'])->find($tripId);

            if ($trip) {
                $seats = $trip->tripSeats->sortBy('seat_no')->values()->map(function ($tripSeat) use ($trip) {
                    $metadata = $tripSeat->seat_metadata ?? [];
                    return [
                        'id' => $tripSeat->id,
                        'seat_number' => $tripSeat->seat_no,
                        'status' => $tripSeat->status,
                        'seat_type' => $metadata['type'] ?? 'standard',
                        'seat_position' => $metadata['position'] ?? 'middle',
                        'price' => $metadata['price'] ?? $trip->base_price,
                        'is_accessible' => $metadata['accessible'] ?? false,
                        'amenities' => $metadata['amenities'] ?? [],
                        'has_power_outlet' => $metadata['power_outlet'] ?? false,
                        'has_wifi' => $metadata['wifi'] ?? false,
                        'hold_token' => $tripSeat->hold_token,
                        'hold_expires_at' => $tripSeat->hold_expires_at,
                        'held_by_agency_id' => $tripSeat->held_by_agency_id,
                        'booking_id' => $tripSeat->booking_id,
                    ];
                });
            }
        }

        // اگر trip_id ارسال شده اما سفر پیدا نشد، کاربر را به صدور بلیت هدایت کن
        if ($tripId && !$trip) {
            return redirect()->route('agency.bookings.create')
                ->with('error', 'سفر مورد نظر یافت نشد. لطفاً دوباره جستجو کنید.');
        }

        // Slim distinct origin/destination pairs (no full Route Eloquent graph)
        $routes = DB::table('routes')
            ->join('cities as origin_cities', 'routes.origin_city_id', '=', 'origin_cities.id')
            ->join('cities as dest_cities', 'routes.destination_city_id', '=', 'dest_cities.id')
            ->where('routes.is_active', true)
            ->select('origin_cities.name as origin', 'dest_cities.name as destination')
            ->distinct()
            ->orderBy('origin_cities.name')
            ->orderBy('dest_cities.name')
            ->get();

        $companies = Company::select('id', 'name', 'logo')
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'logo']);

        // Format trip data for frontend
        $formattedTrip = null;
        if ($trip) {
            $formattedTrip = [
                'id' => $trip->id,
                'trip_code' => $trip->trip_code,
                'route' => ($trip->route->originCity ? $trip->route->originCity->name : 'Unknown') . ' - ' . ($trip->route->destinationCity ? $trip->route->destinationCity->name : 'Unknown'),
                'company' => $trip->company->name,
                'departure_time' => $trip->departure_time,
                'arrival_time' => $trip->arrival_time,
                'departure_date' => $trip->departure_date,
                'price' => $trip->price,
                'base_price' => $trip->base_price,
                'available_seats' => $trip->available_seats,
                'total_seats' => $trip->total_seats,
                'bus_type' => $trip->bus_type,
                'amenities' => $trip->amenities,
                'occupancy_percentage' => $trip->getOccupancyPercentage(),
            ];
        }

        return Inertia::render('Agency/Bookings/Create', [
            'trip' => $formattedTrip,
            'seats' => $seats,
            'routes' => $routes,
            'companies' => $companies,
        ]);
    }

    private function ensureWalletCanCover($agency, ?string $paymentMethod, float $amount)
    {
        // Agency sales are wallet-only; never skip balance check.
        if ((float) $agency->wallet_balance < $amount) {
            return response()->json([
                'success' => false,
                'message' => 'موجودی کیف پول برای صدور این بلیت کافی نیست',
            ], 400);
        }

        return null;
    }
}

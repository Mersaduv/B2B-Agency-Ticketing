<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Services\BookingService;
use App\Services\WalletService;
use App\Models\Booking;
use App\Models\Trip;
use App\Models\Route;
use App\Models\Company;
use App\Models\TripSeat;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\View\View;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class BookingController extends Controller
{
    private BookingService $bookingService;
    private WalletService $walletService;

    public function __construct(BookingService $bookingService, WalletService $walletService)
    {
        $this->bookingService = $bookingService;
        $this->walletService = $walletService;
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
        $bookings = $query->paginate(15)->through(function ($booking) {
            // Calculate group total if this booking is part of a group
            $groupTotal = $booking->final_amount;
            $groupSize = 1;

            if ($booking->group_booking_id) {
                $groupBookings = Booking::where('group_booking_id', $booking->group_booking_id)
                    ->where('agency_id', $booking->agency_id)
                    ->get();

                $groupTotal = $groupBookings->sum('final_amount');
                $groupSize = $groupBookings->count();
            }

            // Add group information to booking
            $booking->group_total_amount = $groupTotal;
            $booking->group_size = $groupSize;
            $booking->display_amount = $groupTotal;

            // Add seat display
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
     * Show search trips page
     */
    public function search(): Response
    {
        // Get routes for search dropdown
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

        // Get companies for search dropdown
        $companies = Company::select('id', 'name', 'logo')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        // Get unique origins and destinations for better UX
        $origins = $routes->pluck('origin')->unique()->values();
        $destinations = $routes->pluck('destination')->unique()->values();

        // Get price statistics for price range
        $priceStats = Trip::selectRaw('
            MIN(price) as min_price,
            MAX(price) as max_price,
            AVG(price) as avg_price
        ')->first();

        return Inertia::render('Agency/Bookings/Search', [
            'routes' => $routes,
            'companies' => $companies,
            'origins' => $origins,
            'destinations' => $destinations,
            'priceStats' => $priceStats,
        ]);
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

    /**
     * Get available seats for a trip
     */
    public function getSeats(Request $request, int $tripId): JsonResponse
    {
        $request->validate([
            'seat_type' => 'string|in:standard,premium,luxury,accessible',
            'seat_position' => 'string|in:window,aisle,middle',
            'accessible' => 'boolean',
            'amenities' => 'array',
        ]);

        $preferences = $request->only([
            'seat_type', 'seat_position', 'accessible', 'amenities'
        ]);

        try {
            // Use TripSeat model instead of Seat model
            $trip = Trip::findOrFail($tripId);

            $query = $trip->tripSeats();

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
            $tripSeat = TripSeat::findOrFail($request->seat_id);

            // Verify hold token
            if ($tripSeat->hold_token !== $request->hold_token) {
                return response()->json([
                    'success' => false,
                    'message' => 'Hold token مطابقت ندارد',
                ], 400);
            }

            // Release the seat
            $tripSeat->release();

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

            // Check if seat can be held
            if (!$tripSeat->canBeHeld()) {
                return response()->json([
                    'success' => false,
                    'message' => 'صندلی در دسترس نیست یا قبلاً رزرو شده است',
                ], 400);
            }

            // Hold the seat
            $holdSuccess = $tripSeat->hold($agency->id, ($request->hold_minutes ?? 15) * 60);

            if (!$holdSuccess) {
                return response()->json([
                    'success' => false,
                    'message' => 'خطا در رزرو صندلی',
                ], 400);
            }

            return response()->json([
                'success' => true,
                'data' => [
                    'hold_token' => $tripSeat->hold_token,
                    'expires_at' => $tripSeat->hold_expires_at,
                    'seat_id' => $tripSeat->id,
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
            'payment_method' => 'nullable|string|in:wallet,cash,card',
            'discount_amount' => 'nullable|numeric|min:0',
            'tax_amount' => 'nullable|numeric|min:0',
            'hold_token' => 'nullable|string',
            'group_booking_id' => 'nullable|string', // Add group booking support
            'group_size' => 'nullable|integer|min:1',
        ]);

        try {
            $agency = Auth::user()->agency;
            $tripSeat = TripSeat::findOrFail($request->seat_id);
            $trip = Trip::with(['route', 'company'])->findOrFail($request->trip_id);

            // Verify hold token if provided
            if ($request->hold_token && $tripSeat->hold_token !== $request->hold_token) {
                return response()->json([
                    'success' => false,
                    'message' => 'صندلی با hold token مطابقت ندارد',
                ], 400);
            }

            // Check if seat can be booked
            if (!$tripSeat->canBeBooked()) {
                return response()->json([
                    'success' => false,
                    'message' => 'صندلی در دسترس نیست یا رزرو آن منقضی شده است',
                ], 400);
            }

            // Calculate pricing
            $metadata = $tripSeat->seat_metadata ?? [];
            $basePrice = $metadata['price'] ?? $trip->base_price;
            $discountAmount = $request->discount_amount ?? 0;
            $taxAmount = $request->tax_amount ?? 0;
            $finalAmount = $basePrice - $discountAmount + $taxAmount;

            // Generate PNR and booking reference before creating booking
            $bookingReference = $this->generateBookingReference();
            $pnrCode = $this->generatePnrCode($trip);

            // Generate or use provided group booking ID
            $groupBookingId = $request->group_booking_id;
            if (!$groupBookingId && $request->group_size && $request->group_size > 1) {
                $groupBookingId = 'GRP-' . strtoupper(Str::random(10));
            }

            // Create booking directly (bypass BookingService due to TripSeat vs Seat model mismatch)
            $booking = Booking::create([
                'agency_id' => $agency->id,
                'trip_id' => $trip->id,
                'seat_id' => $tripSeat->id, // This will be the TripSeat ID
                'passenger_name' => $request->passenger_name,
                'passenger_phone' => $request->passenger_phone,
                'passenger_national_id' => $request->passenger_national_id,
                'passenger_gender' => $request->passenger_gender,
                'passenger_birth_date' => $request->passenger_birth_date,
                'passenger_email' => $request->passenger_email,
                'passenger_address' => $request->passenger_address,
                'emergency_contact_name' => $request->emergency_contact_name,
                'emergency_contact_phone' => $request->emergency_contact_phone,
                'booking_reference' => $bookingReference,
                'pnr' => $pnrCode, // Add pnr field
                'pnr_code' => $pnrCode, // Add pnr_code field as well
                'group_booking_id' => $groupBookingId,
                'group_size' => $request->group_size ?? 1,
                'total_amount' => $basePrice,
                'discount_amount' => $discountAmount,
                'tax_amount' => $taxAmount,
                'final_amount' => $finalAmount,
                'status' => 'pending',
                'booking_type' => $request->booking_type ?? ($groupBookingId ? 'group' : 'regular'),
                'special_requirements' => $request->special_requirements,
                'seat_preferences' => $request->seat_preferences,
                'payment_method' => $request->payment_method ?? 'wallet',
                'payment_status' => 'pending',
                'booking_source' => 'agency',
                'booking_channel' => 'web',
                'booking_ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'booking_date' => now(),
                'expires_at' => now()->addHours(2),
                'created_by' => Auth::id(),
            ]);

            // Generate comprehensive QR code with Persian details
            $qrData = [
                'شناسه_بلیت' => $booking->id,
                'کد_پرواز' => $pnrCode,
                'نام_مسافر' => $request->passenger_name,
                'شماره_صندلی' => $tripSeat->seat_no,
                'مبدا' => $trip->route->origin ?? '',
                'مقصد' => $trip->route->destination ?? '',
                'تاریخ_حرکت' => $trip->departure_date ?
                    (is_string($trip->departure_date) ?
                        $trip->departure_date :
                        (method_exists($trip->departure_date, 'format') ? $trip->departure_date->format('Y/m/d') : $trip->departure_date)
                    ) : '',
                'ساعت_حرکت' => $trip->departure_time ?
                    (is_string($trip->departure_time) ?
                        $trip->departure_time :
                        (method_exists($trip->departure_time, 'format') ? $trip->departure_time->format('H:i') : $trip->departure_time)
                    ) : '',
                'شرکت' => $trip->company->name ?? '',
                'نوع_اتوبوس' => $trip->bus_type ?? '',
                'قیمت' => number_format($finalAmount) . ' افغانی',
                'وضعیت' => 'در انتظار تأیید',
                'تاریخ_صدور' => now()->format('Y/m/d H:i'),
            ];

            $booking->update([
                'qr_code_data' => json_encode($qrData, JSON_UNESCAPED_UNICODE),
                'qr_code' => base64_encode(json_encode($qrData, JSON_UNESCAPED_UNICODE))
            ]);

            // Book the seat
            $tripSeat->book($booking->id);

            // Update trip availability
            $trip->updateSeatAvailability();

            // Note: Payment will be processed when booking is confirmed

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
        } catch (\Exception $e) {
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
            'payment_method' => 'nullable|string|in:wallet,cash,card',
            'discount_amount' => 'nullable|numeric|min:0',
            'tax_amount' => 'nullable|numeric|min:0',
            'group_booking_id' => 'nullable|string',
            'group_size' => 'nullable|integer|min:1',
        ]);

        try {
            $agency = Auth::user()->agency;
            $trip = Trip::with(['route', 'company'])->findOrFail($request->trip_id);
            $selectedSeats = $request->selected_seats;

            // Validate all seats are available
            foreach ($selectedSeats as $seatData) {
                $tripSeat = TripSeat::findOrFail($seatData['seat_id']);
                if (!$tripSeat->canBeBooked()) {
                    return response()->json([
                        'success' => false,
                        'message' => "صندلی {$tripSeat->seat_no} در دسترس نیست",
                    ], 400);
                }
            }

            // Calculate total pricing
            $totalBasePrice = 0;
            $seatNumbers = [];
            foreach ($selectedSeats as $seatData) {
                $tripSeat = TripSeat::findOrFail($seatData['seat_id']);
                $metadata = $tripSeat->seat_metadata ?? [];
                $seatPrice = $metadata['price'] ?? $trip->base_price;
                $totalBasePrice += $seatPrice;
                $seatNumbers[] = $tripSeat->seat_no;
            }

            $discountAmount = $request->discount_amount ?? 0;
            $taxAmount = $request->tax_amount ?? 0;
            $finalAmount = $totalBasePrice - $discountAmount + $taxAmount;

            // Generate PNR and booking reference
            $bookingReference = $this->generateBookingReference();
            $pnrCode = $this->generatePnrCode($trip);

            // Generate or use provided group booking ID
            $groupBookingId = $request->group_booking_id;
            if (!$groupBookingId && count($selectedSeats) > 1) {
                $groupBookingId = 'GRP-' . strtoupper(Str::random(10));
            }

            // Prepare seat details for metadata
            $seatDetails = [];
            foreach ($selectedSeats as $seatData) {
                $tripSeat = TripSeat::findOrFail($seatData['seat_id']);
                $metadata = $tripSeat->seat_metadata ?? [];
                $seatPrice = $metadata['price'] ?? $trip->base_price;

                $seatDetails[] = [
                    'seat_id' => $tripSeat->id,
                    'seat_number' => $tripSeat->seat_no,
                    'price' => $seatPrice,
                    'type' => $metadata['type'] ?? 'standard',
                ];
            }

            // Create SINGLE booking for ALL seats with detailed seat metadata
            $booking = Booking::create([
                'agency_id' => $agency->id,
                'trip_id' => $trip->id,
                'seat_id' => $selectedSeats[0]['seat_id'], // Primary seat for backward compatibility
                'passenger_name' => $request->passenger_name,
                'passenger_phone' => $request->passenger_phone,
                'passenger_national_id' => $request->passenger_national_id,
                'passenger_gender' => $request->passenger_gender,
                'passenger_birth_date' => $request->passenger_birth_date,
                'passenger_email' => $request->passenger_email,
                'passenger_address' => $request->passenger_address,
                'emergency_contact_name' => $request->emergency_contact_name,
                'emergency_contact_phone' => $request->emergency_contact_phone,
                'booking_reference' => $bookingReference,
                'pnr' => $pnrCode,
                'pnr_code' => $pnrCode,
                'group_booking_id' => $groupBookingId,
                'group_size' => count($selectedSeats),
                'total_amount' => $totalBasePrice,
                'discount_amount' => $discountAmount,
                'tax_amount' => $taxAmount,
                'final_amount' => $finalAmount,
                'status' => 'pending',
                'booking_type' => $request->booking_type ?? (count($selectedSeats) > 1 ? 'group' : 'regular'),
                'special_requirements' => $request->special_requirements,
                'seat_preferences' => $seatDetails, // Store all seat details in metadata
                'booking_metadata' => [
                    'is_batch_booking' => true,
                    'seat_count' => count($selectedSeats),
                    'seat_details' => $seatDetails,
                ],
                'payment_method' => $request->payment_method ?? 'wallet',
                'payment_status' => 'pending',
                'booking_source' => 'agency',
                'booking_channel' => 'web',
                'booking_ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'booking_date' => now(),
                'expires_at' => now()->addHours(2),
                'created_by' => Auth::id(),
            ]);

            // Generate comprehensive QR code
            $qrData = [
                'شناسه_بلیت' => $booking->id,
                'کد_پرواز' => $pnrCode,
                'نام_مسافر' => $request->passenger_name,
                'شماره_صندلی' => implode(', ', $seatNumbers),
                'تعداد_صندلی' => count($selectedSeats),
                'مبدا' => $trip->route->origin ?? '',
                'مقصد' => $trip->route->destination ?? '',
                'تاریخ_حرکت' => $trip->departure_date ?
                    (is_string($trip->departure_date) ?
                        $trip->departure_date :
                        (method_exists($trip->departure_date, 'format') ? $trip->departure_date->format('Y/m/d') : $trip->departure_date)
                    ) : '',
                'ساعت_حرکت' => $trip->departure_time ?
                    (is_string($trip->departure_time) ?
                        $trip->departure_time :
                        (method_exists($trip->departure_time, 'format') ? $trip->departure_time->format('H:i') : $trip->departure_time)
                    ) : '',
                'شرکت' => $trip->company->name ?? '',
                'نوع_اتوبوس' => $trip->bus_type ?? '',
                'قیمت_کل' => number_format($finalAmount) . ' افغانی',
                'وضعیت' => 'در انتظار تأیید',
                'تاریخ_صدور' => now()->format('Y/m/d H:i'),
            ];

            $booking->update([
                'qr_code_data' => json_encode($qrData, JSON_UNESCAPED_UNICODE),
                'qr_code' => base64_encode(json_encode($qrData, JSON_UNESCAPED_UNICODE))
            ]);

            // Book ALL selected seats
            foreach ($selectedSeats as $seatData) {
                $tripSeat = TripSeat::findOrFail($seatData['seat_id']);
                $tripSeat->book($booking->id);
            }

            // Update trip availability
            $trip->updateSeatAvailability();

            // Note: Payment will be processed when booking is confirmed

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
        } catch (\Exception $e) {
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
        // Get city code from route origin (first 3 characters, uppercase)
        $cityCode = strtoupper(substr(str_replace([' ', '-', '_'], '', $trip->route->origin ?? 'KBL'), 0, 3));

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
    public function show(int $id): Response
    {
        $booking = Booking::with(['trip.route.originCity', 'trip.route.destinationCity', 'trip.company', 'seat', 'agency', 'tripSeat'])
            ->where('agency_id', Auth::user()->agency_id)
            ->findOrFail($id);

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
                foreach ($booking->booking_metadata['seat_details'] as $seatDetail) {
                    $tripSeat = TripSeat::find($seatDetail['seat_id']);
                    if ($tripSeat) {
                        $enhancedSeatDetails[] = [
                            'seat_id' => $seatDetail['seat_id'],
                            'seat_number' => $tripSeat->seat_no,
                            'price' => $seatDetail['price'],
                            'type' => $seatDetail['type'],
                        ];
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
     * Download booking ticket as PDF
     */
    public function download(int $id): \Illuminate\Http\JsonResponse
    {
        $booking = Booking::with(['trip.route', 'trip.company', 'tripSeat', 'agency'])
            ->where('agency_id', Auth::user()->agency_id)
            ->findOrFail($id);

        // For now, return a simple PDF or redirect to a PDF generator
        // This can be enhanced with actual PDF generation later
        return response()->json([
            'success' => true,
            'message' => 'PDF generation will be implemented',
            'booking' => $booking
        ]);
    }

    /**
     * Confirm a booking
     */
    public function confirm(int $id): JsonResponse
    {
        try {
            $booking = $this->bookingService->confirmBooking($id, Auth::id());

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
            $booking = $this->bookingService->cancelBooking(
                $id,
                $request->reason,
                Auth::id()
            );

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
            $trip = Trip::with(['route', 'company', 'tripSeats'])->find($tripId);

            if ($trip) {
                // Get seats using TripSeat model
                $seats = $trip->tripSeats()->orderBy('seat_no')->get()->map(function ($tripSeat) {
                    $metadata = $tripSeat->seat_metadata ?? [];
                    return [
                        'id' => $tripSeat->id,
                        'seat_number' => $tripSeat->seat_no,
                        'status' => $tripSeat->status,
                        'seat_type' => $metadata['type'] ?? 'standard',
                        'seat_position' => $metadata['position'] ?? 'middle',
                        'price' => $metadata['price'] ?? $tripSeat->trip->base_price,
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

        // اگر trip_id ارسال شده اما سفر پیدا نشد، کاربر را به جستجو هدایت کن
        if ($tripId && !$trip) {
            return redirect()->route('agency.bookings.search')
                ->with('error', 'سفر مورد نظر یافت نشد. لطفاً دوباره جستجو کنید.');
        }

        // Get routes for search dropdown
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

        // Get companies for search dropdown
        $companies = Company::select('id', 'name', 'logo')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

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
}

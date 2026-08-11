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
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Mpdf\Mpdf;
use Carbon\Carbon;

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
            // Use TripSeat model instead of Seat model
            $trip = Trip::findOrFail($tripId);

            // CRITICAL FIX: Update seat availability before returning seats
            // This ensures that available_seats and seat statuses reflect the current bookings for this specific trip date
            $trip->updateSeatAvailability();
            $trip->refresh();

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

                // دریافت اطلاعات جنسیت از رزرو (اگر صندلی رزرو شده باشد)
                $passengerGender = null;
                if ($tripSeat->booking_id) {
                    $booking = Booking::find($tripSeat->booking_id);
                    if ($booking) {
                        // اگر booking_metadata شامل seat_details باشد (برای رزروهای گروهی)
                        if ($booking->booking_metadata && isset($booking->booking_metadata['seat_details'])) {
                            $seatDetail = collect($booking->booking_metadata['seat_details'])->firstWhere('seat_id', $tripSeat->id);
                            if ($seatDetail && isset($seatDetail['passenger_gender'])) {
                                $passengerGender = $seatDetail['passenger_gender'];
                            }
                        }
                        // اگر اطلاعات جنسیت در companion_passengers باشد (برای رزروهای گروهی)
                        if (!$passengerGender && $booking->booking_metadata && isset($booking->booking_metadata['companion_passengers'])) {
                            $companionPassenger = collect($booking->booking_metadata['companion_passengers'])->firstWhere('seat_id', $tripSeat->id);
                            if ($companionPassenger && isset($companionPassenger['gender'])) {
                                $passengerGender = $companionPassenger['gender'];
                            }
                        }
                        // اگر اطلاعات جنسیت در خود booking باشد (برای رزروهای تکی)
                        if (!$passengerGender && $booking->passenger_gender) {
                            $passengerGender = $booking->passenger_gender;
                        }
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
                    'passenger_gender' => $passengerGender, // اضافه کردن اطلاعات جنسیت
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

            // Create booking directly (bypass BookingService due to TripSeat vs Seat model mismatch)
            $booking = Booking::create([
                'agency_id' => $agency->id,
                'operator_id' => $trip->company_id, // Store operator/company reference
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
                'contact_phone' => $request->contact_phone ?? $request->passenger_phone,
                'booking_reference' => $bookingReference,
                'idempotency_key' => $idempotencyKey,
                'pnr' => $pnrCode, // Add pnr field
                'pnr_code' => $pnrCode, // Add pnr_code field as well
                'group_booking_id' => $groupBookingId,
                'group_size' => $request->group_size ?? 1,
                'total_amount' => $basePrice,
                'discount_amount' => $discountAmount,
                'tax_amount' => $taxAmount,
                'final_amount' => $finalAmount,
                'fare_breakdown' => $fareBreakdown, // Store comprehensive fare breakdown
                'status' => 'pending',
                'booking_type' => $request->booking_type ?? ($groupBookingId ? 'group' : 'regular'),
                'special_requirements' => $request->special_requirements,
                'notes' => $request->notes,
                'seat_preferences' => $request->seat_preferences,
                'payment_method' => $request->payment_method ?? 'wallet',
                'payment_status' => 'pending',
                'booking_source' => 'agency',
                'booking_channel' => 'web',
                'booking_ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'booking_date' => now(),
                'issued_at' => now(), // Set issued_at when booking is created
                'expires_at' => now()->addHours(2),
                'created_by' => Auth::id(),
                'issued_by' => Auth::id(), // Track who issued the ticket
            ]);

            // Generate comprehensive QR code with Persian details
            $kabulTz = 'Asia/Kabul';
            $departureJalali = $trip->departure_date
                ? $this->formatJalaliDate(Carbon::parse($trip->departure_date)->setTimezone($kabulTz))
                : '';
            $issuedJalali = $this->formatJalaliDateTime(Carbon::now($kabulTz));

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

            // Generate QR signature for security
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
            $companionPassengers = collect($request->input('companion_passengers', []));
            $companionsBySeatId = $companionPassengers->keyBy('seat_id');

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

            // Create SINGLE booking for ALL seats with detailed seat metadata
            $booking = Booking::create([
                'agency_id' => $agency->id,
                'operator_id' => $trip->company_id, // Store operator/company reference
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
                'fare_breakdown' => $fareBreakdown, // Store comprehensive fare breakdown
                'status' => 'pending',
                'booking_type' => $request->booking_type ?? (count($selectedSeats) > 1 ? 'group' : 'regular'),
                'special_requirements' => $request->special_requirements,
                'notes' => $request->notes,
                'seat_preferences' => $seatDetails, // Store all seat details in metadata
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
                'payment_method' => $request->payment_method ?? 'wallet',
                'payment_status' => 'pending',
                'booking_source' => 'agency',
                'booking_channel' => 'web',
                'booking_ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'booking_date' => now(),
                'issued_at' => now(), // Set issued_at when booking is created
                'expires_at' => now()->addHours(2),
                'created_by' => Auth::id(),
                'issued_by' => Auth::id(), // Track who issued the ticket
            ]);

            // Generate comprehensive QR code
            $kabulTz = 'Asia/Kabul';
            $departureJalali = $trip->departure_date
                ? $this->formatJalaliDate(Carbon::parse($trip->departure_date)->setTimezone($kabulTz))
                : '';
            $issuedJalali = $this->formatJalaliDateTime(Carbon::now($kabulTz));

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

            // Generate QR signature for security
            $qrPayload = [
                'pnr' => $pnrCode,
                'trip_id' => $trip->id,
                'agency_id' => $agency->id,
                'seat_ids' => array_column($selectedSeats, 'seat_id'),
                'issued_at' => now()->timestamp,
            ];
            $qrSignature = hash_hmac('sha256', json_encode($qrPayload), config('app.key'));

            $booking->update([
                'qr_code_data' => json_encode($qrData, JSON_UNESCAPED_UNICODE),
                'qr_code' => base64_encode(json_encode($qrData, JSON_UNESCAPED_UNICODE)),
                'qr_signature' => $qrSignature,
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
        $booking = Booking::with(['trip.route.originCity', 'trip.route.destinationCity', 'trip.company', 'tripSeat', 'agency', 'operator'])
            ->where('agency_id', Auth::user()->agency_id)
            ->findOrFail($id);

        if ($booking->printed_at) {
            return response()->json([
                'success' => false,
                'message' => 'این بلیت قبلاً چاپ یا دانلود شده است و امکان چاپ یا دانلود مجدد وجود ندارد.',
            ], 403);
        }

        // Mark as printed if not already printed
        if (!$booking->printed_at) {
            $booking->update(['printed_at' => now()]);
        }

        // Generate PDF
        $pdf = $this->generateTicketPdf($booking);

        return response($pdf->Output("ticket-{$booking->pnr_code}.pdf", 'D'), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="ticket-' . $booking->pnr_code . '.pdf"',
        ]);
    }

    /**
     * Print ticket (opens PDF in new window for printing)
     */
    public function print(int $id)
    {
        $booking = Booking::with(['trip.route.originCity', 'trip.route.destinationCity', 'trip.company', 'tripSeat', 'agency', 'operator'])
            ->where('agency_id', Auth::user()->agency_id)
            ->findOrFail($id);

        if ($booking->printed_at) {
            return response('این بلیت قبلاً چاپ یا دانلود شده است و امکان چاپ مجدد وجود ندارد.', 403);
        }

        // Mark as printed if not already printed
        if (!$booking->printed_at) {
            $booking->update(['printed_at' => now()]);
        }

        // Generate PDF
        $pdf = $this->generateTicketPdf($booking);

        // Return PDF with inline disposition for printing
        return response($pdf->Output("ticket-{$booking->pnr_code}.pdf", 'I'), 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="ticket-' . $booking->pnr_code . '.pdf"',
        ]);
    }

    /**
     * Generate ticket PDF
     */
    private function generateTicketPdf(Booking $booking)
    {
        $booking->load(['trip.route.originCity', 'trip.route.destinationCity', 'trip.company', 'tripSeat', 'agency', 'operator', 'issuedByUser']);

        // Get seat numbers
        $seatNumbers = [];
        if ($booking->group_booking_id) {
            $groupBookings = Booking::where('group_booking_id', $booking->group_booking_id)
                ->where('agency_id', $booking->agency_id)
                ->with('tripSeat')
                ->get();
            foreach ($groupBookings as $gb) {
                $seatNumbers[] = $gb->tripSeat->seat_no ?? 'نامشخص';
            }
        } else {
            $seatNumbers[] = $booking->tripSeat->seat_no ?? 'نامشخص';
        }

        // Format dates (Asia/Kabul + Jalali)
        $kabulTz = 'Asia/Kabul';
        $departureCarbon = $booking->trip->departure_date ? Carbon::parse($booking->trip->departure_date)->setTimezone($kabulTz) : null;
        $departureDate = $departureCarbon ? $this->formatJalaliDate($departureCarbon) : '';
        $departureTime = $booking->trip->departure_time ? Carbon::parse($booking->trip->departure_time)->setTimezone($kabulTz)->format('H:i') : '';

        $arrivalCarbon = $booking->trip->arrival_date ? Carbon::parse($booking->trip->arrival_date)->setTimezone($kabulTz) : null;
        $arrivalDate = $arrivalCarbon ? $this->formatJalaliDate($arrivalCarbon) : $departureDate;
        $arrivalTime = $booking->trip->arrival_estimated_time ? Carbon::parse($booking->trip->arrival_estimated_time)->setTimezone($kabulTz)->format('H:i') : '';

        // Get fare breakdown
        $fareBreakdown = $booking->fare_breakdown ?? [
            'base' => $booking->total_amount,
            'tax' => $booking->tax_amount,
            'service_fee' => 0,
            'commission_amount' => $booking->agency_commission ?? 0,
            'currency' => 'AFN',
            'discount' => $booking->discount_amount ?? 0,
        ];

        // Get agency logo as base64
        $agencyLogoBase64 = null;
        if ($booking->agency && $booking->agency->agency_logo_path) {
            $agencyLogoBase64 = $this->getAgencyLogoAsBase64($booking->agency->agency_logo_path);
        }

        $data = [
            'booking' => $booking,
            'trip' => $booking->trip,
            'route' => $booking->trip->route,
            'agency' => $booking->agency,
            'agency_logo_base64' => $agencyLogoBase64,
            'operator' => $booking->operator ?? $booking->trip->company,
            'passengers' => $booking->passengers ?? [],
            'seat_details' => $booking->booking_metadata['seat_details'] ?? [],
            'companion_passengers' => $booking->booking_metadata['companion_passengers'] ?? [],
            'tripSeat' => $booking->tripSeat,
            'seatNumbers' => $seatNumbers,
            'qr_code' => $booking->qr_code,
            'qr_signature' => $booking->qr_signature,
            'generated_at' => $this->formatJalaliDateTime(Carbon::now($kabulTz)),
            'ticket_number' => $booking->pnr_code ?? $booking->pnr,
            'issued_at' => $booking->issued_at ? $this->formatJalaliDateTime(Carbon::parse($booking->issued_at)->setTimezone($kabulTz)) : '',
            'printed_at' => $booking->printed_at ? $booking->printed_at->format('Y-m-d H:i:s') : '',
            'issued_by' => $booking->issuedByUser->name ?? 'سیستم',
            'departure_info' => [
                'date' => $departureDate,
                'time' => $departureTime,
                'terminal' => $booking->trip->departure_terminal ?? 'ترمینال اصلی'
            ],
            'arrival_info' => [
                'date' => $arrivalDate,
                'time' => $arrivalTime,
                'terminal' => $booking->trip->arrival_terminal ?? 'ترمینال مقصد'
            ],
            'fare_breakdown' => $fareBreakdown,
            'contact_phone' => $booking->contact_phone ?? $booking->passenger_phone,
            'notes' => $booking->notes,
        ];

        // Generate HTML content
        $html = \Illuminate\Support\Facades\View::make('tickets.pdf', $data)->render();

        // Configure Mpdf with English/LTR support
        $mpdf = new Mpdf([
            'mode' => 'utf-8',
            'format' => 'A4',
            'orientation' => 'P',
            'margin_left' => 6,
            'margin_right' => 6,
            'margin_top' => 6,
            'margin_bottom' => 6,
            'margin_header' => 0,
            'margin_footer' => 0,
            'default_font' => 'dejavusans',
            'default_font_size' => 9,
            'directionality' => 'ltr',
            'autoScriptToLang' => true,
            'autoLangToFont' => true,
            'tempDir' => storage_path('app/temp'),
            'shrink_tables_to_fit' => 1,
            'use_kwt' => true,
            'keep_table_proportions' => true,
        ]);

        // Write HTML content
        $mpdf->WriteHTML($html);

        return $mpdf;
    }

    /**
     * تبدیل لوگوی آژانس به base64 برای استفاده در PDF
     */
    private function getAgencyLogoAsBase64($logoPath)
    {
        try {
            // Remove /storage/ prefix if exists
            $cleanPath = ltrim($logoPath, '/storage/');
            $cleanPath = ltrim($cleanPath, 'storage/');

            $absolutePath = null;
            $fileContent = null;

            // Check if file exists in public disk
            if (Storage::disk('public')->exists($cleanPath)) {
                $fileContent = Storage::disk('public')->get($cleanPath);
                $absolutePath = storage_path('app/public/' . $cleanPath);
            } else {
                // Fallback: try absolute path
                $absolutePath = storage_path('app/public/' . $cleanPath);
                if (file_exists($absolutePath)) {
                    $fileContent = file_get_contents($absolutePath);
                }
            }

            if ($fileContent && $absolutePath && file_exists($absolutePath)) {
                // Determine mime type from file extension
                $extension = strtolower(pathinfo($absolutePath, PATHINFO_EXTENSION));
                $mimeTypes = [
                    'jpg' => 'image/jpeg',
                    'jpeg' => 'image/jpeg',
                    'png' => 'image/png',
                    'gif' => 'image/gif',
                    'webp' => 'image/webp',
                    'svg' => 'image/svg+xml',
                ];

                $mimeType = $mimeTypes[$extension] ?? 'image/jpeg';

                return 'data:' . $mimeType . ';base64,' . base64_encode($fileContent);
            }
        } catch (\Exception $e) {
            Log::warning("Failed to convert agency logo to base64", [
                'logo_path' => $logoPath,
                'error' => $e->getMessage()
            ]);
        }

        return null;
    }

    /**
     * تبدیل تاریخ میلادی Carbon به رشته شمسی (YYYY/MM/DD)
     */
    private function formatJalaliDate(Carbon $carbon): string
    {
        [$jy, $jm, $jd] = $this->gregorianToJalali((int)$carbon->format('Y'), (int)$carbon->format('n'), (int)$carbon->format('j'));
        return sprintf('%04d/%02d/%02d', $jy, $jm, $jd);
    }

    /**
     * تبدیل تاریخ-زمان میلادی Carbon به شمسی + زمان (YYYY/MM/DD HH:MM)
     */
    private function formatJalaliDateTime(Carbon $carbon): string
    {
        $date = $this->formatJalaliDate($carbon);
        return $date . ' ' . $carbon->format('H:i');
    }

    /**
     * الگوریتم تبدیل میلادی به جلالی (شمسی)
     * خروجی: آرایه [سال, ماه, روز]
     */
    private function gregorianToJalali(int $gy, int $gm, int $gd): array
    {
        $g_d_m = [0,31,59,90,120,151,181,212,243,273,304,334];
        $gy2 = ($gm > 2) ? ($gy + 1) : $gy;
        $days = 355666 + (365 * $gy) + (int)(($gy2 + 3) / 4) - (int)(($gy2 + 99) / 100) + (int)(($gy2 + 399) / 400) + $gd + $g_d_m[$gm - 1];
        $jy = -1595 + (33 * (int)($days / 12053));
        $days %= 12053;
        $jy += 4 * (int)($days / 1461);
        $days %= 1461;
        if ($days > 365) {
            $jy += (int)(($days - 1) / 365);
            $days = ($days - 1) % 365;
        }
        if ($days < 186) {
            $jm = 1 + (int)($days / 31);
            $jd = 1 + ($days % 31);
        } else {
            $jm = 7 + (int)(($days - 186) / 30);
            $jd = 1 + (($days - 186) % 30);
        }
        return [$jy, $jm, $jd];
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
                ? $this->formatJalaliDate(\Carbon\Carbon::parse($trip->departure_date)->setTimezone($kabulTz))
                : '';
            $issuedAt = $booking->issued_at ? \Carbon\Carbon::parse($booking->issued_at)->setTimezone($kabulTz) : \Carbon\Carbon::now($kabulTz);
            $issuedJalali = $this->formatJalaliDateTime($issuedAt);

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

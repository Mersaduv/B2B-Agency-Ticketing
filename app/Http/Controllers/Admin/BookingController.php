<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Agency;
use App\Models\Trip;
use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class BookingController extends Controller
{
    /**
     * Display all tickets with comprehensive filters and analytics
     */
    public function index(Request $request): Response
    {
        // Get statistics for dashboard cards
        $stats = $this->getBookingStatistics();

        // Build query with comprehensive filters
        $query = Booking::with([
            'agency:id,name,email,phone',
            'trip.route.originCity:id,name',
            'trip.route.destinationCity:id,name',
            'trip.company:id,name,logo',
            'tripSeat:id,seat_no,trip_id'
        ]);

        // Search filter (PNR, passenger name, phone, national ID, booking reference)
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('pnr_code', 'like', "%{$search}%")
                  ->orWhere('passenger_name', 'like', "%{$search}%")
                  ->orWhere('passenger_phone', 'like', "%{$search}%")
                  ->orWhere('passenger_national_id', 'like', "%{$search}%")
                  ->orWhere('booking_reference', 'like', "%{$search}%")
                  ->orWhere('passenger_email', 'like', "%{$search}%");
            });
        }

        // Agency filter
        if ($request->filled('agency_id') && $request->agency_id !== '') {
            $query->where('agency_id', $request->agency_id);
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

        // Company filter
        if ($request->filled('company_id') && $request->company_id !== '') {
            $query->whereHas('trip', function($q) use ($request) {
                $q->where('company_id', $request->company_id);
            });
        }

        // Date range filters
        if ($request->filled('date_from')) {
            $query->whereDate('booking_date', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $query->whereDate('booking_date', '<=', $request->date_to);
        }

        // Trip date filter
        if ($request->filled('trip_date')) {
            $query->whereHas('trip', function($q) use ($request) {
                $q->whereDate('departure_date', $request->trip_date);
            });
        }

        // Amount range filter
        if ($request->filled('min_amount')) {
            $query->where('final_amount', '>=', $request->min_amount);
        }
        if ($request->filled('max_amount')) {
            $query->where('final_amount', '<=', $request->max_amount);
        }

        // Group booking filter
        if ($request->filled('is_group') && $request->is_group === 'yes') {
            $query->whereNotNull('group_booking_id');
        } elseif ($request->filled('is_group') && $request->is_group === 'no') {
            $query->whereNull('group_booking_id');
        }

        // Sorting
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        
        $allowedSortFields = [
            'created_at', 'booking_date', 'status', 'final_amount', 
            'passenger_name', 'payment_status', 'pnr_code'
        ];
        
        if (in_array($sortBy, $allowedSortFields)) {
            $query->orderBy($sortBy, $sortOrder);
        } else {
            $query->orderBy('created_at', 'desc');
        }

        // Paginate results
        $perPage = $request->get('per_page', 20);
        $bookings = $query->paginate($perPage)->through(function ($booking) {
            return $this->transformBooking($booking);
        });

        // Get filter options
        $agencies = Agency::select('id', 'name')
            ->where('status', 'approved')
            ->orderBy('name')
            ->get();

        $companies = Company::select('id', 'name')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        return Inertia::render('Admin/Bookings/Index', [
            'stats' => $stats,
            'bookings' => $bookings,
            'agencies' => $agencies,
            'companies' => $companies,
            'filters' => $request->only([
                'search', 'agency_id', 'status', 'payment_status', 
                'booking_type', 'company_id', 'date_from', 'date_to',
                'trip_date', 'min_amount', 'max_amount', 'is_group',
                'sort_by', 'sort_order', 'per_page'
            ]),
            'statusOptions' => $this->getStatusOptions(),
            'paymentStatusOptions' => $this->getPaymentStatusOptions(),
            'bookingTypeOptions' => $this->getBookingTypeOptions(),
        ]);
    }

    /**
     * Get comprehensive booking statistics
     */
    private function getBookingStatistics(): array
    {
        $today = now()->startOfDay();
        $thisMonth = now()->startOfMonth();

        return [
            // Overall statistics
            'total_bookings' => Booking::count(),
            'total_revenue' => Booking::where('payment_status', 'paid')->sum('final_amount'),
            'pending_bookings' => Booking::where('status', 'pending')->count(),
            'confirmed_bookings' => Booking::where('status', 'confirmed')->count(),
            'cancelled_bookings' => Booking::where('status', 'cancelled')->count(),
            'completed_bookings' => Booking::where('status', 'completed')->count(),
            
            // Payment statistics
            'pending_payment' => Booking::where('payment_status', 'pending')->count(),
            'paid_bookings' => Booking::where('payment_status', 'paid')->count(),
            'failed_payment' => Booking::where('payment_status', 'failed')->count(),
            'refunded_bookings' => Booking::where('payment_status', 'refunded')->count(),
            
            // Today's statistics
            'today_bookings' => Booking::whereDate('booking_date', $today)->count(),
            'today_revenue' => Booking::whereDate('booking_date', $today)
                ->where('payment_status', 'paid')
                ->sum('final_amount'),
            
            // This month's statistics
            'month_bookings' => Booking::where('booking_date', '>=', $thisMonth)->count(),
            'month_revenue' => Booking::where('booking_date', '>=', $thisMonth)
                ->where('payment_status', 'paid')
                ->sum('final_amount'),
            
            // Group bookings
            'group_bookings' => Booking::whereNotNull('group_booking_id')
                ->distinct('group_booking_id')
                ->count('group_booking_id'),
            
            // Top agencies
            'top_agencies' => Booking::select('agency_id', DB::raw('COUNT(*) as booking_count'))
                ->with('agency:id,name')
                ->groupBy('agency_id')
                ->orderByDesc('booking_count')
                ->limit(5)
                ->get()
                ->map(function($item) {
                    return [
                        'agency_name' => $item->agency->name ?? 'N/A',
                        'booking_count' => $item->booking_count,
                    ];
                }),
            
            // Revenue by payment method
            'revenue_by_method' => Booking::select('payment_method', DB::raw('SUM(final_amount) as total'))
                ->where('payment_status', 'paid')
                ->groupBy('payment_method')
                ->get()
                ->pluck('total', 'payment_method'),
        ];
    }

    /**
     * Transform booking data for frontend
     */
    private function transformBooking($booking): array
    {
        // Calculate group information
        $groupTotal = $booking->final_amount;
        $groupSize = 1;
        $seatNumbers = [];

        if ($booking->group_booking_id) {
            $groupBookings = Booking::where('group_booking_id', $booking->group_booking_id)
                ->with('tripSeat')
                ->get();

            $groupTotal = $groupBookings->sum('final_amount');
            $groupSize = $groupBookings->count();
            $seatNumbers = $groupBookings->pluck('tripSeat.seat_no')->filter()->toArray();
        } else {
            $seatNumbers = $booking->tripSeat ? [$booking->tripSeat->seat_no] : [];
        }

        return [
            'id' => $booking->id,
            'pnr_code' => $booking->pnr_code,
            'booking_reference' => $booking->booking_reference,
            'passenger_name' => $booking->passenger_name,
            'passenger_phone' => $booking->passenger_phone,
            'passenger_national_id' => $booking->passenger_national_id,
            'passenger_email' => $booking->passenger_email,
            'status' => $booking->status,
            'payment_status' => $booking->payment_status,
            'payment_method' => $booking->payment_method,
            'booking_type' => $booking->booking_type,
            'total_amount' => $booking->total_amount,
            'discount_amount' => $booking->discount_amount,
            'tax_amount' => $booking->tax_amount,
            'final_amount' => $booking->final_amount,
            'booking_date' => $booking->booking_date,
            'created_at' => $booking->created_at,
            'group_booking_id' => $booking->group_booking_id,
            'group_size' => $groupSize,
            'group_total' => $groupTotal,
            'seat_numbers' => $seatNumbers,
            'agency' => $booking->agency ? [
                'id' => $booking->agency->id,
                'name' => $booking->agency->name,
                'email' => $booking->agency->email,
                'phone' => $booking->agency->phone,
            ] : null,
            'trip' => $booking->trip ? [
                'id' => $booking->trip->id,
                'departure_date' => $booking->trip->departure_date,
                'departure_time' => $booking->trip->departure_time,
                'arrival_time' => $booking->trip->arrival_time,
                'bus_type' => $booking->trip->bus_type,
                'route' => $booking->trip->route ? [
                    'origin' => $booking->trip->route->originCity->name ?? 'N/A',
                    'destination' => $booking->trip->route->destinationCity->name ?? 'N/A',
                ] : null,
                'company' => $booking->trip->company ? [
                    'id' => $booking->trip->company->id,
                    'name' => $booking->trip->company->name,
                    'logo' => $booking->trip->company->logo,
                ] : null,
            ] : null,
        ];
    }

    /**
     * Get status options for filters
     */
    private function getStatusOptions(): array
    {
        return [
            ['value' => 'pending', 'label' => 'در انتظار'],
            ['value' => 'confirmed', 'label' => 'تایید شده'],
            ['value' => 'cancelled', 'label' => 'لغو شده'],
            ['value' => 'completed', 'label' => 'تکمیل شده'],
        ];
    }

    /**
     * Get payment status options
     */
    private function getPaymentStatusOptions(): array
    {
        return [
            ['value' => 'pending', 'label' => 'در انتظار پرداخت'],
            ['value' => 'paid', 'label' => 'پرداخت شده'],
            ['value' => 'failed', 'label' => 'ناموفق'],
            ['value' => 'refunded', 'label' => 'بازگشت داده شده'],
        ];
    }

    /**
     * Get booking type options
     */
    private function getBookingTypeOptions(): array
    {
        return [
            ['value' => 'regular', 'label' => 'عادی'],
            ['value' => 'group', 'label' => 'گروهی'],
            ['value' => 'corporate', 'label' => 'سازمانی'],
        ];
    }

    /**
     * Show single booking details
     */
    public function show($id): Response
    {
        $booking = Booking::with([
            'agency',
            'trip.route.originCity',
            'trip.route.destinationCity',
            'trip.company',
            'tripSeat',
        ])->findOrFail($id);

        // Get group bookings if applicable
        $groupBookings = [];
        if ($booking->group_booking_id) {
            $groupBookings = Booking::where('group_booking_id', $booking->group_booking_id)
                ->with('tripSeat')
                ->get()
                ->map(fn($b) => $this->transformBooking($b));
        }

        return Inertia::render('Admin/Bookings/Show', [
            'booking' => $this->transformBooking($booking),
            'groupBookings' => $groupBookings,
        ]);
    }

    /**
     * Export bookings to CSV/Excel
     */
    public function export(Request $request)
    {
        // This would implement export functionality
        // For now, returning a placeholder response
        return response()->json([
            'success' => true,
            'message' => 'Export functionality will be implemented',
        ]);
    }

    /**
     * Bulk update booking status
     */
    public function bulkUpdateStatus(Request $request)
    {
        $request->validate([
            'booking_ids' => 'required|array',
            'booking_ids.*' => 'exists:bookings,id',
            'status' => 'required|in:pending,confirmed,cancelled,completed',
        ]);

        Booking::whereIn('id', $request->booking_ids)
            ->update(['status' => $request->status]);

        return response()->json([
            'success' => true,
            'message' => 'وضعیت بلیت‌های انتخاب شده با موفقیت به‌روزرسانی شد',
        ]);
    }

    /**
     * Get analytics data for charts
     */
    public function analytics(Request $request)
    {
        $period = $request->get('period', '30days');
        
        // Implementation for analytics charts
        return response()->json([
            'success' => true,
            'data' => [
                'revenue_trend' => [],
                'booking_trend' => [],
                'status_distribution' => [],
                'agency_performance' => [],
            ],
        ]);
    }
}

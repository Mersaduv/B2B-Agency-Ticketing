<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\TripSeat;
use App\Services\BookingService;
use App\Services\TicketPdfService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class BookingController extends Controller
{
    public function __construct(
        private BookingService $bookingService,
        private TicketPdfService $ticketPdfService,
    ) {
    }

    public function index(Request $request): Response
    {
        $companyId = Auth::user()->company_id;
        $base = $this->companyBookingsQuery($companyId);

        $stats = [
            'total' => (clone $base)->count(),
            'pending' => (clone $base)->where('status', 'pending')->count(),
            'confirmed' => (clone $base)->where('status', 'confirmed')->where('payment_status', 'completed')->count(),
            'cancelled' => (clone $base)->where('status', 'cancelled')->count(),
            'revenue' => (float) (clone $base)
                ->where('payment_status', 'completed')
                ->whereIn('status', ['confirmed', 'completed'])
                ->sum('final_amount'),
            'pending_amount' => (float) (clone $base)->where('status', 'pending')->sum('final_amount'),
        ];

        $query = $this->companyBookingsQuery($companyId)
            ->with([
                'agency:id,name',
                'trip.route.originCity',
                'trip.route.destinationCity',
                'tripSeat',
                'seat',
            ]);

        if ($request->filled('search')) {
            $search = $request->string('search')->toString();
            $query->where(function ($q) use ($search) {
                $q->where('passenger_name', 'like', "%{$search}%")
                    ->orWhere('passenger_phone', 'like', "%{$search}%")
                    ->orWhere('pnr_code', 'like', "%{$search}%")
                    ->orWhere('pnr', 'like', "%{$search}%")
                    ->orWhere('booking_reference', 'like', "%{$search}%")
                    ->orWhere('passenger_national_id', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('payment_status')) {
            $paymentStatus = $request->payment_status === 'paid' ? 'completed' : $request->payment_status;
            $query->where('payment_status', $paymentStatus);
        }

        if ($request->filled('agency_id')) {
            $query->where('agency_id', $request->agency_id);
        }

        if ($request->filled('route_id')) {
            $query->whereHas('trip', fn ($q) => $q->where('route_id', $request->route_id));
        }

        if ($request->filled('trip_id')) {
            $query->where('trip_id', $request->trip_id);
        }

        if ($request->filled('date_from')) {
            $query->whereDate('booking_date', '>=', $request->date_from);
        }

        if ($request->filled('date_to')) {
            $query->whereDate('booking_date', '<=', $request->date_to);
        }

        if ($request->filled('financial_status')) {
            $query->where('financial_status', $request->financial_status);
        }

        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $allowed = ['created_at', 'booking_date', 'status', 'final_amount', 'passenger_name'];
        $query->orderBy(in_array($sortBy, $allowed, true) ? $sortBy : 'created_at', $sortOrder === 'asc' ? 'asc' : 'desc');

        $bookings = $query->paginate(20)->withQueryString()->through(function (Booking $booking) {
            $seat = $booking->tripSeat?->seat_no
                ?? $booking->seat?->seat_number
                ?? $booking->seat?->seat_no
                ?? '—';

            return [
                'id' => $booking->id,
                'pnr' => $booking->pnr_code ?: $booking->pnr,
                'passenger_name' => $booking->passenger_name,
                'passenger_phone' => $booking->passenger_phone,
                'agency' => $booking->agency?->name,
                'agency_id' => $booking->agency_id,
                'route' => ($booking->trip?->route?->originCity?->name ?? '—')
                    .' → '
                    .($booking->trip?->route?->destinationCity?->name ?? '—'),
                'trip_id' => $booking->trip_id,
                'seat' => $seat,
                'status' => $booking->status,
                'payment_status' => $booking->payment_status,
                'financial_status' => $booking->financial_status,
                'final_amount' => (float) $booking->final_amount,
                'agency_commission' => (float) $booking->agency_commission,
                'refund_amount' => (float) $booking->refund_amount,
                'booking_date' => $booking->booking_date?->toDateString(),
                'created_at' => $booking->created_at?->toIso8601String(),
                'can_cancel' => $booking->canBeCancelled(),
            ];
        });

        $agencies = \App\Models\Agency::query()
            ->whereIn('id', $this->companyBookingsQuery($companyId)->distinct()->pluck('agency_id'))
            ->orderBy('name')
            ->get(['id', 'name']);

        return Inertia::render('Transport/Bookings/Index', [
            'stats' => $stats,
            'bookings' => $bookings,
            'agencies' => $agencies,
            'filters' => [
                'search' => $request->input('search'),
                'status' => $request->input('status'),
                'payment_status' => $request->input('payment_status'),
                'agency_id' => $request->input('agency_id'),
                'route_id' => $request->input('route_id'),
                'trip_id' => $request->input('trip_id'),
                'date_from' => $request->input('date_from'),
                'date_to' => $request->input('date_to'),
                'financial_status' => $request->input('financial_status'),
            ],
            'statusOptions' => [
                ['value' => 'pending', 'label' => 'در انتظار پرداخت'],
                ['value' => 'confirmed', 'label' => 'تأیید شده'],
                ['value' => 'cancelled', 'label' => 'لغو شده'],
                ['value' => 'completed', 'label' => 'تکمیل شده'],
            ],
            'paymentStatusOptions' => [
                ['value' => 'pending', 'label' => 'در انتظار'],
                ['value' => 'completed', 'label' => 'پرداخت شده'],
                ['value' => 'refunded', 'label' => 'استرداد شده'],
            ],
        ]);
    }

    public function show(int $id): Response
    {
        $booking = $this->findCompanyBookingOrFail($id);
        $booking->load([
            'agency:id,name,phone,email',
            'trip.route.originCity',
            'trip.route.destinationCity',
            'trip.company:id,name,logo',
            'trip.tripSeats',
            'trip.vehicle:id,bus_number,bus_type',
            'trip.driver:id,name,phone',
            'tripSeat',
            'seat',
            'walletTransaction',
            'issuedByUser:id,name,fullname',
            'settlementRun',
            'passengers',
        ]);

        if ($booking->tripSeat) {
            $booking->seat_display = $booking->tripSeat->seat_no;
        } elseif ($booking->seat) {
            $booking->seat_display = $booking->seat->seat_number ?? $booking->seat->seat_no ?? 'نامشخص';
        } else {
            $booking->seat_display = 'نامشخص';
        }

        $groupBookings = [];
        if ($booking->group_booking_id) {
            $groupBookings = Booking::with(['tripSeat', 'seat'])
                ->where('group_booking_id', $booking->group_booking_id)
                ->orderBy('created_at')
                ->get()
                ->map(function (Booking $groupBooking) {
                    if ($groupBooking->tripSeat) {
                        $groupBooking->seat_display = $groupBooking->tripSeat->seat_no;
                    } elseif ($groupBooking->seat) {
                        $groupBooking->seat_display = $groupBooking->seat->seat_number
                            ?? $groupBooking->seat->seat_no
                            ?? 'نامشخص';
                    } else {
                        $groupBooking->seat_display = 'نامشخص';
                    }

                    return $groupBooking;
                });
        }

        $bookingData = $booking->toArray();
        if ($booking->trip && $booking->trip->route) {
            $bookingData['trip']['route']['originCity'] = $booking->trip->route->originCity
                ? $booking->trip->route->originCity->toArray()
                : null;
            $bookingData['trip']['route']['destinationCity'] = $booking->trip->route->destinationCity
                ? $booking->trip->route->destinationCity->toArray()
                : null;
        }

        $bookingData['seat_display'] = $booking->seat_display;
        $bookingData['can_cancel'] = $booking->canBeCancelled();
        $bookingData['issued_by'] = $booking->issuedByUser?->fullname ?: $booking->issuedByUser?->name;
        $bookingData['pnr'] = $booking->pnr_code ?: $booking->pnr;
        $bookingData['wallet_transaction'] = $booking->walletTransaction ? [
            'id' => $booking->walletTransaction->id,
            'type' => $booking->walletTransaction->type,
            'amount' => (float) $booking->walletTransaction->amount,
            'balance_after' => (float) $booking->walletTransaction->balance_after,
            'reference' => $booking->walletTransaction->reference,
            'description' => $booking->walletTransaction->description,
            'created_at' => $booking->walletTransaction->created_at?->toIso8601String(),
        ] : null;
        $bookingData['settlement_run'] = $booking->settlementRun ? [
            'id' => $booking->settlementRun->id,
            'status' => $booking->settlementRun->status,
            'period_from' => $booking->settlementRun->period_from?->toDateString(),
            'period_to' => $booking->settlementRun->period_to?->toDateString(),
            'net_amount' => (float) $booking->settlementRun->net_amount,
            'paid_reference' => $booking->settlementRun->paid_reference,
        ] : null;

        if ($booking->booking_metadata && isset($booking->booking_metadata['is_batch_booking']) && $booking->booking_metadata['is_batch_booking']) {
            if (isset($booking->booking_metadata['seat_details'])) {
                $enhancedSeatDetails = [];
                $companionPassengers = collect($booking->booking_metadata['companion_passengers'] ?? [])->keyBy('seat_id');
                foreach ($booking->booking_metadata['seat_details'] as $seatDetail) {
                    $tripSeat = TripSeat::find($seatDetail['seat_id'] ?? null);
                    if ($tripSeat) {
                        $detailData = $seatDetail;
                        $detailData['seat_number'] = $tripSeat->seat_no;
                        $detailData['price'] = $seatDetail['price'] ?? ($tripSeat->seat_metadata['price'] ?? $booking->trip->base_price ?? 0);
                        $detailData['type'] = $seatDetail['type'] ?? ($tripSeat->seat_metadata['type'] ?? 'standard');

                        if (! isset($detailData['passenger_name'])) {
                            if (! empty($seatDetail['is_supervisor'])) {
                                $detailData['passenger_name'] = $booking->passenger_name;
                            } else {
                                $detailData['passenger_name'] = $companionPassengers->get($tripSeat->id)['full_name'] ?? null;
                            }
                        }

                        if (! isset($detailData['passenger_gender'])) {
                            if (! empty($seatDetail['is_supervisor'])) {
                                $detailData['passenger_gender'] = $booking->passenger_gender;
                            } else {
                                $detailData['passenger_gender'] = $companionPassengers->get($tripSeat->id)['gender'] ?? null;
                            }
                        }

                        $enhancedSeatDetails[] = $detailData;
                    } else {
                        $enhancedSeatDetails[] = $seatDetail;
                    }
                }
                $bookingData['booking_metadata']['seat_details'] = $enhancedSeatDetails;
            }
        }

        return Inertia::render('Transport/Bookings/Show', [
            'booking' => $bookingData,
            'groupBookings' => $groupBookings,
        ]);
    }

    public function download(int $id)
    {
        $booking = $this->findCompanyBookingOrFail($id);
        $booking->load([
            'trip.route.originCity',
            'trip.route.destinationCity',
            'trip.company',
            'tripSeat',
            'agency',
            'operator',
            'issuedByUser',
        ]);

        return $this->ticketPdfService->downloadResponse($booking);
    }

    public function cancel(Request $request, int $id)
    {
        $booking = $this->findCompanyBookingOrFail($id);

        $data = $request->validate([
            'reason' => 'nullable|string|max:500',
        ]);

        try {
            $this->bookingService->cancelBooking(
                $booking->id,
                $data['reason'] ?? 'لغو توسط شرکت حمل',
                Auth::id()
            );
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'بلیت لغو شد و در صورت پرداخت، استرداد طبق قوانین اعمال شد.');
    }

    private function companyBookingsQuery(int $companyId)
    {
        return Booking::query()->where(function ($q) use ($companyId) {
            $q->where('operator_id', $companyId)
                ->orWhereHas('trip', fn ($trip) => $trip->where('company_id', $companyId));
        });
    }

    private function findCompanyBookingOrFail(int $id): Booking
    {
        return $this->companyBookingsQuery(Auth::user()->company_id)->findOrFail($id);
    }
}

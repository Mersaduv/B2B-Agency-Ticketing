<?php

namespace App\Services\Excel;

use App\Models\Booking;
use App\Models\TripSeat;
use App\Support\AfghanDateFormatter;
use Illuminate\Http\Request;

class BookingExcelExportService
{
    private const STATUS_LABELS = [
        'pending' => 'در انتظار',
        'confirmed' => 'تأیید شده',
        'cancelled' => 'لغو شده',
        'completed' => 'تکمیل شده',
    ];

    private const PAYMENT_LABELS = [
        'pending' => 'در انتظار پرداخت',
        'paid' => 'پرداخت شده',
        'failed' => 'ناموفق',
        'refunded' => 'بازگشت داده شده',
        'completed' => 'پرداخت شده',
    ];

    public function export(Request $request)
    {
        $query = Booking::with([
            'agency:id,name,phone,email',
            'trip.route.originCity:id,name',
            'trip.route.destinationCity:id,name',
            'trip.company:id,name',
            'tripSeat:id,seat_no,trip_id',
        ]);

        $this->applyFilters($request, $query);

        $bookings = $query->orderByDesc('created_at')->limit(5000)->get();

        $headers = [
            'PNR',
            'کد رزرو',
            'مسافر',
            'تلفن',
            'آژانس',
            'مبدا',
            'مقصد',
            'تاریخ سفر',
            'ساعت حرکت',
            'صندلی‌ها',
            'تعداد صندلی',
            'وضعیت بلیت',
            'وضعیت پرداخت',
            'روش پرداخت',
            'مبلغ نهایی (افغانی)',
            'تاریخ رزرو',
            'شرکت حمل',
        ];

        $rows = $bookings->map(function (Booking $booking) {
            $seatNumbers = $this->resolveSeatNumbers($booking);
            $route = $booking->trip?->route;

            return [
                $booking->pnr_code ?? '—',
                $booking->booking_reference ?? '—',
                $booking->passenger_name ?? '—',
                $booking->passenger_phone ?? '—',
                $booking->agency?->name ?? '—',
                $route?->originCity?->name ?? '—',
                $route?->destinationCity?->name ?? '—',
                AfghanDateFormatter::formatDate($booking->trip?->departure_date),
                AfghanDateFormatter::formatTime($booking->trip?->departure_time),
                ! empty($seatNumbers) ? implode('، ', $seatNumbers) : '—',
                count($seatNumbers) > 0 ? (count($seatNumbers) . ' صندلی') : '—',
                self::STATUS_LABELS[$booking->status] ?? $booking->status,
                self::PAYMENT_LABELS[$booking->payment_status] ?? $booking->payment_status,
                $this->paymentMethodLabel($booking->payment_method),
                AfghanDateFormatter::formatCurrency($booking->final_amount ?? 0),
                AfghanDateFormatter::formatDateTime($booking->booking_date ?? $booking->created_at),
                $booking->trip?->company?->name ?? '—',
            ];
        })->all();

        $filename = 'bookings-' . now()->format('Y-m-d') . '.xlsx';
        $title = 'گزارش بلیت‌ها — ' . AfghanDateFormatter::formatDateTime(now());

        return (new RtlExcelExporter())
            ->addSheet($title, $headers, $rows, [14, 16, 22, 14, 20, 14, 14, 18, 12, 18, 12, 14, 16, 14, 18, 22, 20])
            ->streamResponse($filename);
    }

    public function resolveSeatNumbers(Booking $booking): array
    {
        $metadata = is_array($booking->booking_metadata) ? $booking->booking_metadata : [];
        $seatDetails = $metadata['seat_details'] ?? [];

        $numbers = collect($seatDetails)->map(function ($detail) {
            if (! empty($detail['seat_number'])) {
                return (string) $detail['seat_number'];
            }
            if (! empty($detail['seat_no'])) {
                return (string) $detail['seat_no'];
            }
            if (! empty($detail['seat_id'])) {
                $seat = TripSeat::find($detail['seat_id']);

                return $seat?->seat_no;
            }

            return null;
        })->filter()->values()->all();

        if (! empty($numbers)) {
            return $this->sortSeatNumbers($numbers);
        }

        if ($booking->group_booking_id) {
            $numbers = Booking::where('group_booking_id', $booking->group_booking_id)
                ->with('tripSeat:id,seat_no')
                ->get()
                ->map(fn (Booking $item) => $item->tripSeat?->seat_no)
                ->filter()
                ->values()
                ->all();

            if (! empty($numbers)) {
                return $this->sortSeatNumbers($numbers);
            }
        }

        if ($booking->relationLoaded('tripSeat') && $booking->tripSeat?->seat_no) {
            return [(string) $booking->tripSeat->seat_no];
        }

        if ($booking->trip_seat_id) {
            $seat = TripSeat::find($booking->trip_seat_id);
            if ($seat?->seat_no) {
                return [(string) $seat->seat_no];
            }
        }

        return [];
    }

    private function sortSeatNumbers(array $numbers): array
    {
        return collect($numbers)
            ->filter()
            ->map(fn ($value) => trim((string) $value))
            ->unique()
            ->sort(function ($a, $b) {
                $aNum = (int) $a;
                $bNum = (int) $b;
                $aIsNumeric = (string) $aNum === $a;
                $bIsNumeric = (string) $bNum === $b;

                if ($aIsNumeric && $bIsNumeric) {
                    return $aNum <=> $bNum;
                }

                return strnatcmp($a, $b);
            })
            ->values()
            ->all();
    }

    private function paymentMethodLabel(?string $method): string
    {
        return match ($method) {
            'wallet' => 'کیف پول',
            'cash' => 'نقدی',
            'card' => 'کارت بانکی',
            default => $method ?: '—',
        };
    }

    private function applyFilters(Request $request, $query): void
    {
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('pnr_code', 'like', "%{$search}%")
                    ->orWhere('passenger_name', 'like', "%{$search}%")
                    ->orWhere('passenger_phone', 'like', "%{$search}%")
                    ->orWhere('passenger_national_id', 'like', "%{$search}%")
                    ->orWhere('booking_reference', 'like', "%{$search}%")
                    ->orWhere('passenger_email', 'like', "%{$search}%");
            });
        }

        if ($request->filled('agency_id')) {
            $query->where('agency_id', $request->agency_id);
        }
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
        if ($request->filled('payment_status')) {
            $query->where('payment_status', $request->payment_status);
        }
        if ($request->filled('booking_type')) {
            $query->where('booking_type', $request->booking_type);
        }
        if ($request->filled('company_id')) {
            $query->whereHas('trip', fn ($q) => $q->where('company_id', $request->company_id));
        }
        if ($request->filled('date_from')) {
            $query->whereDate('booking_date', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $query->whereDate('booking_date', '<=', $request->date_to);
        }
    }
}

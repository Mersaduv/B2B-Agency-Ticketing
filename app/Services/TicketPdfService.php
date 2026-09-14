<?php

namespace App\Services;

use App\Models\Booking;
use Carbon\Carbon;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\View;
use Mpdf\Mpdf;

class TicketPdfService
{
    /**
     * Generate PDF and return an attachment download response.
     */
    public function downloadResponse(Booking $booking): Response
    {
        $pdf = $this->generateTicketPdf($booking);
        $filename = 'ticket-' . ($booking->pnr_code ?? $booking->id) . '.pdf';
        $pdfContent = $pdf->Output('', 'S');

        return response($pdfContent, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            'Content-Length' => strlen($pdfContent),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function buildTicketViewData(Booking $booking, bool $autoPrint = false): array
    {
        if (! $booking->relationLoaded('trip')
            || ! $booking->trip?->relationLoaded('route')
            || ! $booking->relationLoaded('agency')
            || ! $booking->relationLoaded('tripSeat')
            || ! $booking->relationLoaded('issuedByUser')
        ) {
            $booking->loadMissing([
                'trip.route.originCity',
                'trip.route.destinationCity',
                'trip.company',
                'tripSeat',
                'agency',
                'operator',
                'issuedByUser',
            ]);
        }

        $seatDetails = $booking->booking_metadata['seat_details'] ?? [];
        $seatNumbers = collect($seatDetails)
            ->pluck('seat_number')
            ->filter()
            ->values()
            ->all();

        if (empty($seatNumbers)) {
            if ($booking->group_booking_id) {
                $seatNumbers = Booking::where('group_booking_id', $booking->group_booking_id)
                    ->where('agency_id', $booking->agency_id)
                    ->with('tripSeat:id,seat_no')
                    ->get()
                    ->map(fn ($gb) => $gb->tripSeat->seat_no ?? null)
                    ->filter()
                    ->values()
                    ->all();
            } elseif ($booking->tripSeat) {
                $seatNumbers = [$booking->tripSeat->seat_no];
            }
        }

        $ticketCount = max(
            1,
            (int) ($booking->booking_metadata['seat_count'] ?? 0),
            (int) ($booking->group_size ?? 0),
            count($seatNumbers),
            count($seatDetails)
        );

        $kabulTz = 'Asia/Kabul';
        $now = Carbon::now($kabulTz);
        $departureCarbon = $booking->trip->departure_date
            ? Carbon::parse($booking->trip->departure_date)->setTimezone($kabulTz)
            : null;
        $departureTime = $booking->trip->departure_time
            ? Carbon::parse($booking->trip->departure_time)->setTimezone($kabulTz)->format('H:i')
            : '';
        $arrivalTime = $booking->trip->arrival_estimated_time
            ? Carbon::parse($booking->trip->arrival_estimated_time)->setTimezone($kabulTz)->format('H:i')
            : '';

        $fareBreakdown = is_array($booking->fare_breakdown) ? $booking->fare_breakdown : [
            'base' => $booking->total_amount,
            'tax' => $booking->tax_amount,
            'service_fee' => 0,
            'commission_amount' => $booking->agency_commission ?? 0,
            'currency' => 'AFN',
            'discount' => $booking->discount_amount ?? 0,
        ];

        $paymentSummary = $this->buildTicketPaymentSummary($booking, $seatDetails, $ticketCount, $fareBreakdown);

        $agencyLogoBase64 = null;
        if ($booking->agency && $booking->agency->agency_logo_path) {
            $agencyLogoBase64 = $this->getAgencyLogoAsBase64Fast($booking->agency->agency_logo_path);
        }

        return [
            'booking' => $booking,
            'trip' => $booking->trip,
            'route' => $booking->trip->route,
            'agency' => $booking->agency,
            'agency_logo_base64' => $agencyLogoBase64,
            'operator' => $booking->operator ?? $booking->trip->company,
            'passengers' => $booking->passengers ?? [],
            'seat_details' => $seatDetails,
            'companion_passengers' => $booking->booking_metadata['companion_passengers'] ?? [],
            'tripSeat' => $booking->tripSeat,
            'seatNumbers' => $seatNumbers,
            'generated_at' => $this->formatJalaliDateTime($now),
            'ticket_number' => $booking->pnr_code ?? $booking->pnr,
            'issued_at' => $booking->issued_at
                ? $this->formatJalaliDateTime(Carbon::parse($booking->issued_at)->setTimezone($kabulTz))
                : '',
            'printed_at' => $booking->printed_at ? $booking->printed_at->format('Y-m-d H:i:s') : '',
            'issued_by' => $booking->issuedByUser->name ?? 'سیستم',
            'departure_info' => [
                'date' => $departureCarbon ? $this->formatJalaliDate($departureCarbon) : '',
                'time' => $departureTime,
                'terminal' => $booking->trip->departure_terminal ?? 'ترمینال اصلی',
            ],
            'arrival_info' => [
                'date' => $departureCarbon ? $this->formatJalaliDate($departureCarbon) : '',
                'time' => $arrivalTime,
                'terminal' => $booking->trip->arrival_terminal ?? 'ترمینال مقصد',
            ],
            'fare_breakdown' => $fareBreakdown,
            'payment_summary' => $paymentSummary,
            'contact_phone' => $booking->contact_phone ?? $booking->passenger_phone,
            'notes' => $booking->notes,
            'auto_print' => $autoPrint,
        ];
    }

    /**
     * Generate ticket PDF
     */
    public function generateTicketPdf(Booking $booking): Mpdf
    {
        $tempDir = storage_path('app/temp');
        if (! is_dir($tempDir)) {
            mkdir($tempDir, 0775, true);
        }

        $html = View::make('tickets.pdf', $this->buildTicketViewData($booking))->render();

        // تنظیمات سبک mPDF — autoLangToFont بسیار کند است و غیرفعال شد
        $mpdf = new Mpdf([
            'mode' => 'utf-8',
            'format' => 'A4',
            'orientation' => 'P',
            'margin_left' => 6,
            'margin_right' => 6,
            'margin_top' => 6,
            'margin_bottom' => 6,
            'default_font' => 'dejavusans',
            'default_font_size' => 9,
            'tempDir' => $tempDir,
            'autoScriptToLang' => false,
            'autoLangToFont' => false,
            'useSubstitutions' => false,
            'simpleTables' => true,
            'packTableData' => true,
        ]);

        $mpdf->WriteHTML($html);

        return $mpdf;
    }

    /**
     * خلاصه پرداخت برای چاپ: قیمت جداگانه هر صندلی + مجموع
     */
    public function buildTicketPaymentSummary(Booking $booking, array $seatDetails, int $ticketCount, array $fareBreakdown): array
    {
        $currency = 'AFN';
        $seatPrices = [];
        $ticketSubtotal = 0.0;

        foreach ($seatDetails as $detail) {
            $seat = (string) ($detail['seat_number'] ?? $detail['seat_no'] ?? '');
            if ($seat === '') {
                continue;
            }

            $seatPrices[] = [
                'seat' => $seat,
                'price' => (float) ($detail['price'] ?? 0),
            ];
        }

        $ticketSubtotal = array_sum(array_column($seatPrices, 'price'));

        if (empty($seatPrices) || $ticketSubtotal <= 0) {
            $base = (float) ($fareBreakdown['base'] ?? $booking->total_amount ?? 0);
            $count = max(1, $ticketCount, count($seatPrices));
            $unit = $count > 0 ? round($base / $count, 2) : $base;
            $seatPrices = [];

            if (! empty($seatDetails)) {
                foreach ($seatDetails as $detail) {
                    $seat = (string) ($detail['seat_number'] ?? $detail['seat_no'] ?? '');
                    if ($seat === '') {
                        continue;
                    }
                    $seatPrices[] = ['seat' => $seat, 'price' => $unit];
                }
            }

            if (empty($seatPrices)) {
                for ($i = 0; $i < $count; $i++) {
                    $seatPrices[] = ['seat' => (string) ($i + 1), 'price' => $unit];
                }
            }

            $ticketSubtotal = $base;
        }

        $discount = (float) ($fareBreakdown['discount'] ?? $booking->discount_amount ?? 0);
        $tax = (float) ($fareBreakdown['tax'] ?? $booking->tax_amount ?? 0);
        $total = (float) ($booking->final_amount ?? ($ticketSubtotal - $discount + $tax));

        return [
            'seat_prices' => $seatPrices,
            'ticket_count' => count($seatPrices),
            'subtotal' => $ticketSubtotal,
            'discount' => $discount,
            'tax' => $tax,
            'total' => $total,
            'currency' => $currency,
            'total_label' => 'Total Amount',
        ];
    }

    /**
     * لوگوی سبک برای PDF (حداکثر ~80KB) — در غیر این صورت null برای سرعت
     */
    public function getAgencyLogoAsBase64Fast($logoPath): ?string
    {
        try {
            $cleanPath = ltrim((string) $logoPath, '/');
            $cleanPath = preg_replace('#^storage/#', '', $cleanPath);

            if (! Storage::disk('public')->exists($cleanPath)) {
                return null;
            }

            if (Storage::disk('public')->size($cleanPath) > 80 * 1024) {
                return null;
            }

            $fileContent = Storage::disk('public')->get($cleanPath);
            $mimeType = Storage::disk('public')->mimeType($cleanPath) ?: 'image/png';

            return 'data:' . $mimeType . ';base64,' . base64_encode($fileContent);
        } catch (\Throwable $e) {
            return null;
        }
    }

    /**
     * تبدیل لوگوی آژانس به base64 برای استفاده در PDF
     */
    public function getAgencyLogoAsBase64($logoPath): ?string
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
            Log::warning('Failed to convert agency logo to base64', [
                'logo_path' => $logoPath,
                'error' => $e->getMessage(),
            ]);
        }

        return null;
    }

    /**
     * تبدیل تاریخ میلادی Carbon به رشته شمسی (YYYY/MM/DD)
     */
    public function formatJalaliDate(Carbon $carbon): string
    {
        [$jy, $jm, $jd] = $this->gregorianToJalali((int) $carbon->format('Y'), (int) $carbon->format('n'), (int) $carbon->format('j'));

        return sprintf('%04d/%02d/%02d', $jy, $jm, $jd);
    }

    /**
     * تبدیل تاریخ-زمان میلادی Carbon به شمسی + زمان (YYYY/MM/DD HH:MM)
     */
    public function formatJalaliDateTime(Carbon $carbon): string
    {
        $date = $this->formatJalaliDate($carbon);

        return $date . ' ' . $carbon->format('H:i');
    }

    /**
     * الگوریتم تبدیل میلادی به جلالی (شمسی)
     * خروجی: آرایه [سال, ماه, روز]
     */
    public function gregorianToJalali(int $gy, int $gm, int $gd): array
    {
        $g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
        $gy2 = ($gm > 2) ? ($gy + 1) : $gy;
        $days = 355666 + (365 * $gy) + (int) (($gy2 + 3) / 4) - (int) (($gy2 + 99) / 100) + (int) (($gy2 + 399) / 400) + $gd + $g_d_m[$gm - 1];
        $jy = -1595 + (33 * (int) ($days / 12053));
        $days %= 12053;
        $jy += 4 * (int) ($days / 1461);
        $days %= 1461;
        if ($days > 365) {
            $jy += (int) (($days - 1) / 365);
            $days = ($days - 1) % 365;
        }
        if ($days < 186) {
            $jm = 1 + (int) ($days / 31);
            $jd = 1 + ($days % 31);
        } else {
            $jm = 7 + (int) (($days - 186) / 30);
            $jd = 1 + (($days - 186) % 30);
        }

        return [$jy, $jm, $jd];
    }
}

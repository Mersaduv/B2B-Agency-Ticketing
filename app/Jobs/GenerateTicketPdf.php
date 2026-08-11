<?php

namespace App\Jobs;

use App\Models\Booking;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Mpdf\Mpdf;
use Illuminate\Support\Facades\View;
use Carbon\Carbon;

class GenerateTicketPdf implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $booking;

    /**
     * Create a new job instance.
     */
    public function __construct(Booking $booking)
    {
        $this->booking = $booking;
    }

    /**
     * Execute the job.
     */
    public function handle(): void
    {
        try {
            $booking = $this->booking->load(['passengers', 'trip.route', 'agency']);

            // تولید PDF
            $pdf = $this->generatePdf($booking);

            // ذخیره فایل
            $fileName = "tickets/{$booking->pnr}.pdf";
            $pdfContent = $pdf->Output('', 'S'); // Get PDF as string
            $filePath = Storage::disk('private')->put($fileName, $pdfContent);

            // به‌روزرسانی booking
            $booking->update([
                'ticket_path' => $fileName,
                'ticket_url' => $this->generateSignedUrl($fileName),
                'ticket_generated_at' => now()
            ]);

            // لاگ رویداد
            \App\Models\BookingEvent::logTicketGenerated($booking->id, $fileName);

            Log::info("Ticket PDF generated for booking {$booking->id}", [
                'pnr' => $booking->pnr,
                'file_path' => $fileName
            ]);

        } catch (\Exception $e) {
            Log::error("Failed to generate ticket PDF for booking {$this->booking->id}", [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            throw $e;
        }
    }

    /**
     * تولید PDF بلیط
     */
    private function generatePdf(Booking $booking)
    {
        $booking->load(['trip.route.originCity', 'trip.route.destinationCity', 'trip.company', 'tripSeat', 'agency', 'operator', 'issuedByUser']);

        // Get seat numbers
        $seatNumbers = [];
        if ($booking->group_booking_id) {
            $groupBookings = \App\Models\Booking::where('group_booking_id', $booking->group_booking_id)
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
            'passengers' => $booking->passengers ?? [],
            'agency' => $booking->agency,
            'agency_logo_base64' => $agencyLogoBase64,
            'operator' => $booking->operator ?? $booking->trip->company,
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
        $html = View::make('tickets.pdf', $data)->render();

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
     * تولید QR Code
     */
    private function generateQrCode(Booking $booking)
    {
        $payload = $booking->generateQrPayload();
        $signature = $booking->signQrPayload($payload);

        return [
            'payload' => $payload,
            'signature' => $signature,
            'data' => base64_encode($payload . '|' . $signature)
        ];
    }

    /**
     * تولید Signed URL
     */
    private function generateSignedUrl($filePath)
    {
        return Storage::disk('private')->temporaryUrl($filePath, now()->addDays(7));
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
     * تبدیل تاریخ میلادی Carbon به رشته شمسی (YYYY/MM/DD) با تقویم جلالی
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
     * Handle a job failure.
     */
    public function failed(\Throwable $exception): void
    {
        Log::error("Ticket PDF generation failed for booking {$this->booking->id}", [
            'error' => $exception->getMessage(),
            'trace' => $exception->getTraceAsString()
        ]);
    }
}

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
use Barryvdh\DomPDF\Facade\Pdf;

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
            $filePath = Storage::disk('private')->put($fileName, $pdf->output());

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
        $data = [
            'booking' => $booking,
            'trip' => $booking->trip,
            'route' => $booking->trip->route,
            'passengers' => $booking->passengers,
            'agency' => $booking->agency,
            'qr_code' => $this->generateQrCode($booking),
            'generated_at' => now()->format('Y-m-d H:i:s'),
            'ticket_number' => $booking->pnr,
            'departure_info' => [
                'date' => $booking->trip->departure_date,
                'time' => $booking->trip->departure_time,
                'terminal' => $booking->trip->departure_terminal ?? 'ترمینال اصلی'
            ],
            'arrival_info' => [
                'date' => $booking->trip->arrival_date ?? $booking->trip->departure_date,
                'time' => $booking->trip->arrival_estimated_time,
                'terminal' => $booking->trip->arrival_terminal ?? 'ترمینال مقصد'
            ]
        ];

        return Pdf::loadView('tickets.pdf', $data)
            ->setPaper('A4', 'portrait')
            ->setOptions([
                'isHtml5ParserEnabled' => true,
                'isRemoteEnabled' => true,
                'defaultFont' => 'DejaVu Sans'
            ]);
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

<?php

namespace App\Jobs;

use App\Models\Booking;
use App\Services\TicketPdfService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Throwable;

class CacheTicketPdfJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public function __construct(public int $bookingId)
    {
        $this->afterCommit();
        $this->onQueue('pdf');
    }

    public function handle(TicketPdfService $pdfService): void
    {
        $booking = Booking::with([
            'agency',
            'trip.route.originCity',
            'trip.route.destinationCity',
            'trip.company',
            'tripSeat',
        ])->find($this->bookingId);

        if (! $booking || ! in_array($booking->status, ['confirmed', 'completed'], true)) {
            return;
        }

        $mpdf = $pdfService->generateTicketPdf($booking);
        $path = 'tickets/'.$booking->id.'-'.($booking->pnr_code ?: $booking->pnr).'.pdf';
        Storage::disk('local')->put($path, $mpdf->Output('', 'S'));

        Log::info('Ticket PDF cached via queue', [
            'booking_id' => $booking->id,
            'path' => $path,
        ]);
    }

    public function failed(Throwable $e): void
    {
        Log::error('CacheTicketPdfJob failed', [
            'booking_id' => $this->bookingId,
            'error' => $e->getMessage(),
        ]);
    }
}

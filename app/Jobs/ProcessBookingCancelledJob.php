<?php

namespace App\Jobs;

use App\Models\Booking;
use App\Services\NotificationService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Throwable;

class ProcessBookingCancelledJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;

    public function __construct(public int $bookingId)
    {
        $this->afterCommit();
        $this->onQueue('notifications');
    }

    public function handle(NotificationService $notifications): void
    {
        $booking = Booking::with(['agency', 'trip'])->find($this->bookingId);

        if (! $booking || $booking->status !== 'cancelled') {
            return;
        }

        try {
            $notifications->notifyBookingCancelled($booking);
        } catch (Throwable $e) {
            Log::warning('Queued booking cancellation notification failed', [
                'booking_id' => $this->bookingId,
                'error' => $e->getMessage(),
            ]);
            throw $e;
        }
    }

    public function failed(Throwable $e): void
    {
        Log::error('ProcessBookingCancelledJob failed', [
            'booking_id' => $this->bookingId,
            'error' => $e->getMessage(),
        ]);
    }
}

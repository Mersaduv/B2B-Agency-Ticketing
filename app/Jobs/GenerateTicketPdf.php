<?php

namespace App\Jobs;

use App\Models\Booking;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

/**
 * سازگاری با کد قدیمی — کار واقعی در CacheTicketPdfJob انجام می‌شود.
 */
class GenerateTicketPdf implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public Booking $booking)
    {
        $this->afterCommit();
        $this->onQueue('pdf');
    }

    public function handle(): void
    {
        CacheTicketPdfJob::dispatchSync($this->booking->id);
    }
}

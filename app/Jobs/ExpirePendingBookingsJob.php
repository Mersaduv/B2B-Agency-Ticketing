<?php

namespace App\Jobs;

use App\Services\SeatInventoryService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class ExpirePendingBookingsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;

    public function __construct()
    {
        $this->onQueue('inventory');
    }

    public function handle(SeatInventoryService $inventory): void
    {
        $expired = $inventory->expirePendingBookings();

        if ($expired > 0) {
            Log::info('Expired pending bookings via queue', ['count' => $expired]);
        }
    }
}

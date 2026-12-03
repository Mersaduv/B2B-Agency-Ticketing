<?php

namespace App\Jobs;

use App\Services\SeatInventoryService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class ReleaseExpiredHoldsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;

    public function __construct()
    {
        $this->onQueue('inventory');
    }

    public function handle(SeatInventoryService $inventory): void
    {
        $released = $inventory->releaseExpiredHolds();

        if ($released > 0) {
            Log::info('Released expired seat holds via queue', ['count' => $released]);
        }
    }
}

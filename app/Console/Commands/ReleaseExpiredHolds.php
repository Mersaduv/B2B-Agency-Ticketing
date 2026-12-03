<?php

namespace App\Console\Commands;

use App\Jobs\ReleaseExpiredHoldsJob;
use App\Services\SeatInventoryService;
use Illuminate\Console\Command;

class ReleaseExpiredHolds extends Command
{
    protected $signature = 'seats:release-expired {--sync : Run inline instead of queue}';

    protected $description = 'Release temporary seat holds whose TTL has expired';

    public function handle(SeatInventoryService $inventory): int
    {
        if ($this->option('sync')) {
            $released = $inventory->releaseExpiredHolds();
            $this->info("Released {$released} expired seat hold(s).");

            return self::SUCCESS;
        }

        ReleaseExpiredHoldsJob::dispatch();
        $this->info('Queued ReleaseExpiredHoldsJob on inventory queue.');

        return self::SUCCESS;
    }
}

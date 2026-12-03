<?php

namespace App\Console\Commands;

use App\Jobs\ExpirePendingBookingsJob;
use App\Services\SeatInventoryService;
use Illuminate\Console\Command;

class ExpirePendingBookings extends Command
{
    protected $signature = 'bookings:expire-pending {--sync : Run inline instead of queue}';

    protected $description = 'Cancel unpaid pending bookings past expires_at and free their seats';

    public function handle(SeatInventoryService $inventory): int
    {
        if ($this->option('sync')) {
            $expired = $inventory->expirePendingBookings();
            $this->info("Expired {$expired} unpaid pending booking(s).");

            return self::SUCCESS;
        }

        ExpirePendingBookingsJob::dispatch();
        $this->info('Queued ExpirePendingBookingsJob on inventory queue.');

        return self::SUCCESS;
    }
}

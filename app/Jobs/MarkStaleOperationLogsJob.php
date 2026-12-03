<?php

namespace App\Jobs;

use App\Services\OperationLogger;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class MarkStaleOperationLogsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;

    public function __construct(public int $olderThanMinutes = 5)
    {
        $this->onQueue('ops');
    }

    public function handle(OperationLogger $logger): void
    {
        $count = $logger->markStaleStarted($this->olderThanMinutes);

        if ($count > 0) {
            Log::info('Marked stale operation logs', ['count' => $count]);
        }
    }
}

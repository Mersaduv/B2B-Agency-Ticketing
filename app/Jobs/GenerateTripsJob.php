<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Log;
use Throwable;

class GenerateTripsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 1;

    public int $timeout = 600;

    public function __construct(public int $days = 14)
    {
        $this->onQueue('ops');
    }

    public function handle(): void
    {
        $exit = Artisan::call('trips:generate', [
            '--days' => $this->days,
        ]);

        Log::info('GenerateTripsJob finished', [
            'days' => $this->days,
            'exit_code' => $exit,
            'output' => Artisan::output(),
        ]);
    }

    public function failed(Throwable $e): void
    {
        Log::error('GenerateTripsJob failed', ['error' => $e->getMessage()]);
    }
}

<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Trip;

class UpdateTripSeatAvailability extends Command
{
    protected $signature = 'trip:update-seat-availability';
    protected $description = 'Update seat availability for all trips';

    public function handle()
    {
        $this->info('Updating seat availability for all trips...');

        Trip::all()->each(function ($trip) {
            $trip->updateSeatAvailability();
        });

        $this->info('Done!');
    }
}


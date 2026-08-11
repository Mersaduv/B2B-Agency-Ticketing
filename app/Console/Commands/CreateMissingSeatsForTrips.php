<?php

namespace App\Console\Commands;

use App\Models\Trip;
use App\Models\TripSeat;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class CreateMissingSeatsForTrips extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'trips:create-missing-seats {--schedule-id= : Only process trips with this schedule_id}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Create seats for trips that don\'t have seats yet';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $scheduleId = $this->option('schedule-id');

        $query = Trip::whereDoesntHave('tripSeats')
            ->where('total_seats', '>', 0);

        if ($scheduleId) {
            $query->where('schedule_id', $scheduleId);
        }

        $trips = $query->get();

        $this->info("Found {$trips->count()} trips without seats");

        $bar = $this->output->createProgressBar($trips->count());
        $bar->start();

        $createdCount = 0;

        foreach ($trips as $trip) {
            try {
                $this->createSeatsForTrip($trip);
                $createdCount++;
            } catch (\Exception $e) {
                $this->error("Error creating seats for trip {$trip->id}: " . $e->getMessage());
                Log::error("Error creating seats for trip {$trip->id}", [
                    'trip_id' => $trip->id,
                    'error' => $e->getMessage(),
                ]);
            }

            $bar->advance();
        }

        $bar->finish();
        $this->newLine();
        $this->info("Created seats for {$createdCount} trips");

        return 0;
    }

    /**
     * Create seats for a trip based on total_seats
     */
    private function createSeatsForTrip(Trip $trip): void
    {
        $totalSeats = $trip->total_seats ?? 25;

        // Calculate rows and columns based on total_seats
        $rows = ceil($totalSeats / 10); // 10 seats per row
        $seatsPerRow = 10;

        $seatNumber = 1;
        for ($row = 1; $row <= $rows; $row++) {
            $seatsInThisRow = min($seatsPerRow, $totalSeats - ($row - 1) * $seatsPerRow);

            for ($col = 1; $col <= $seatsInThisRow; $col++) {
                $seatType = 'standard';
                $seatPosition = 'middle';

                // Window seats (first and last column)
                if ($col == 1 || $col == $seatsInThisRow) {
                    $seatPosition = 'window';
                }
                // Aisle seats (middle columns)
                elseif ($col == ceil($seatsInThisRow / 2) || $col == ceil($seatsInThisRow / 2) + 1) {
                    $seatPosition = 'aisle';
                }

                // VIP seats (first row)
                if ($row == 1) {
                    $seatType = 'vip';
                }

                TripSeat::create([
                    'trip_id' => $trip->id,
                    'seat_no' => $seatNumber,
                    'status' => 'free',
                    'seat_metadata' => [
                        'type' => $seatType,
                        'position' => $seatPosition,
                        'row' => $row,
                        'column' => $col,
                        'price' => $trip->base_price + ($seatType === 'vip' ? 50 : 0),
                        'accessible' => false,
                        'power_outlet' => $seatType === 'vip',
                        'wifi' => $seatType === 'vip',
                        'amenities' => $seatType === 'vip' ? ['power', 'wifi', 'extra_legroom'] : []
                    ]
                ]);

                $seatNumber++;
            }
        }

        // Update available_seats
        $trip->update([
            'available_seats' => $totalSeats
        ]);
    }
}


<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Trip;
use App\Models\TripSeat;

class GenerateSampleTripSeats extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'generate:sample-trip-seats {trip_id}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Generate sample trip seats for testing';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $tripId = $this->argument('trip_id');
        $trip = Trip::find($tripId);

        if (!$trip) {
            $this->error("Trip with ID {$tripId} not found.");
            return 1;
        }

        $this->info("Generating seats for trip: {$trip->trip_code}");

        // Generate 40 seats (4 rows x 10 columns)
        $seatNumber = 1;
        for ($row = 1; $row <= 4; $row++) {
            for ($col = 1; $col <= 10; $col++) {
                $seatType = 'standard';
                $seatPosition = 'middle';

                // Window seats
                if ($col == 1 || $col == 10) {
                    $seatPosition = 'window';
                }
                // Aisle seats
                elseif ($col == 5 || $col == 6) {
                    $seatPosition = 'aisle';
                }

                // VIP seats (first row)
                if ($row == 1) {
                    $seatType = 'premium';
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
                        'price' => $trip->base_price + ($seatType === 'premium' ? 50 : 0),
                        'accessible' => false,
                        'power_outlet' => $seatType === 'premium',
                        'wifi' => $seatType === 'premium',
                        'amenities' => $seatType === 'premium' ? ['power', 'wifi', 'extra_legroom'] : []
                    ]
                ]);

                $seatNumber++;
            }
        }

        $this->info("Generated 40 seats for trip {$trip->trip_code}");
        return 0;
    }
}

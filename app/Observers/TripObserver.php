<?php

namespace App\Observers;

use App\Models\Trip;
use App\Models\TripSeat;

class TripObserver
{
    /**
     * Handle the Trip "created" event.
     */
    public function created(Trip $trip): void
    {
        // CRITICAL FIX: Check if seats already exist before creating
        // This prevents duplicate seats when seats are created manually (e.g., in TripController)
        $existingSeatsCount = TripSeat::where('trip_id', $trip->id)->count();

        if ($existingSeatsCount > 0) {
            // Seats already exist, skip creation
            \Illuminate\Support\Facades\Log::info("TripObserver: Seats already exist for trip {$trip->id}, skipping creation", [
                'trip_id' => $trip->id,
                'existing_seats_count' => $existingSeatsCount
            ]);
            return;
        }

        $this->createSeatsForTrip($trip);
    }

    /**
     * Handle the Trip "updated" event.
     */
    public function updated(Trip $trip): void
    {
        // If total_seats changed, recreate seats
        if ($trip->wasChanged('total_seats')) {
            // FK: bookings.seat_id → trip_seats RESTRICT — never wipe seats with bookings
            if ($trip->bookings()->exists()) {
                \Illuminate\Support\Facades\Log::warning('TripObserver: skip seat recreate; trip has bookings', [
                    'trip_id' => $trip->id,
                    'total_seats' => $trip->total_seats,
                ]);

                return;
            }

            TripSeat::where('trip_id', $trip->id)->delete();
            $this->createSeatsForTrip($trip);
        }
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
                $seatType = 'standard'; // All seats default to standard - VIP must be set explicitly via seat_config
                $seatPosition = 'middle';

                // Window seats (first and last column)
                if ($col == 1 || $col == $seatsInThisRow) {
                    $seatPosition = 'window';
                }
                // Aisle seats (middle columns)
                elseif ($col == ceil($seatsInThisRow / 2) || $col == ceil($seatsInThisRow / 2) + 1) {
                    $seatPosition = 'aisle';
                }

                // Removed automatic VIP assignment for first row
                // VIP seats must be explicitly configured via seat_config in TripController

                TripSeat::create([
                    'trip_id' => $trip->id,
                    'seat_no' => $seatNumber,
                    'status' => 'free',
                    'seat_metadata' => [
                        'type' => $seatType,
                        'position' => $seatPosition,
                        'row' => $row,
                        'column' => $col,
                        'price' => $trip->base_price ?? 0,
                        'accessible' => false,
                        'power_outlet' => false,
                        'wifi' => false,
                        'amenities' => []
                    ]
                ]);

                $seatNumber++;
            }
        }
    }
}

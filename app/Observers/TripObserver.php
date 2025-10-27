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
        $this->createSeatsForTrip($trip);
    }

    /**
     * Handle the Trip "updated" event.
     */
    public function updated(Trip $trip): void
    {
        // If total_seats changed, recreate seats
        if ($trip->wasChanged('total_seats')) {
            // Delete existing seats
            TripSeat::where('trip_id', $trip->id)->delete();

            // Create new seats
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
    }
}

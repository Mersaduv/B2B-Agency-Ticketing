<?php

namespace App\Support;

use App\Models\TripSeat;

/**
 * Seat map payload for agency UI — never leak hold_token to other agencies.
 */
class SeatMapPresenter
{
    public static function forAgency(TripSeat $tripSeat, ?int $viewerAgencyId, $trip = null): array
    {
        $metadata = $tripSeat->seat_metadata ?? [];
        $ownsHold = $viewerAgencyId
            && (int) $tripSeat->held_by_agency_id === (int) $viewerAgencyId
            && $tripSeat->status === 'hold';

        $basePrice = $trip?->base_price ?? 0;

        return [
            'id' => $tripSeat->id,
            'seat_number' => $tripSeat->seat_no,
            'status' => $tripSeat->status,
            'seat_type' => $metadata['type'] ?? 'standard',
            'seat_position' => $metadata['position'] ?? 'middle',
            'price' => $metadata['price'] ?? $basePrice,
            'is_accessible' => $metadata['accessible'] ?? false,
            'amenities' => $metadata['amenities'] ?? [],
            'has_power_outlet' => $metadata['power_outlet'] ?? false,
            'has_wifi' => $metadata['wifi'] ?? false,
            // Only the holding agency may see/use the token
            'hold_token' => $ownsHold ? $tripSeat->hold_token : null,
            'hold_expires_at' => $ownsHold ? $tripSeat->hold_expires_at : null,
            'held_by_agency_id' => $tripSeat->held_by_agency_id,
            'booking_id' => $tripSeat->booking_id,
            'is_held_by_me' => (bool) $ownsHold,
        ];
    }
}

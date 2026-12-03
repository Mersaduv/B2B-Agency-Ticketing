<?php

namespace App\Support;

use App\Models\Trip;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Delete a trip and dependents in FK-safe order (no FOREIGN_KEY_CHECKS bypass).
 */
class TripCascadeDeleter
{
    public static function delete(Trip $trip): array
    {
        $counts = [
            'scan_logs' => 0,
            'manifests' => 0,
            'booking_holds' => 0,
            'bookings' => 0,
            'trip_seats' => 0,
            'seats' => 0,
            'trip' => 0,
        ];

        $bookingIds = $trip->bookings()->pluck('id');

        if ($bookingIds->isNotEmpty()) {
            if (Schema::hasTable('scan_logs')) {
                $counts['scan_logs'] = DB::table('scan_logs')->whereIn('booking_id', $bookingIds)->delete();
            }

            if (Schema::hasTable('support_tickets')) {
                DB::table('support_tickets')->whereIn('booking_id', $bookingIds)->update([
                    'booking_id' => null,
                    'trip_id' => null,
                    'updated_at' => now(),
                ]);
            }

            // manifests may reference booking_id with RESTRICT
            $counts['manifests'] += (int) DB::table('manifests')->whereIn('booking_id', $bookingIds)->delete();
        }

        $counts['manifests'] += (int) $trip->manifests()->delete();
        $counts['booking_holds'] = (int) $trip->bookingHolds()->delete();
        $counts['bookings'] = (int) $trip->bookings()->delete();
        $counts['trip_seats'] = (int) $trip->tripSeats()->delete();
        $counts['seats'] = (int) $trip->seats()->delete();

        if ($trip->exists) {
            $trip->delete();
            $counts['trip'] = 1;
        }

        return $counts;
    }
}

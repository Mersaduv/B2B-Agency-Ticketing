<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            // CRITICAL FIX: Add unique constraint to prevent duplicate trips
            // A trip with the same schedule_id and departure_date should not exist
            // This ensures data integrity at the database level

            // First, check if there are any duplicates and clean them up
            $duplicates = DB::select("
                SELECT schedule_id, departure_date, COUNT(*) as count, GROUP_CONCAT(id ORDER BY created_at) as trip_ids
                FROM trips
                WHERE schedule_id IS NOT NULL
                GROUP BY schedule_id, departure_date
                HAVING count > 1
            ");

            // Keep only the first trip (oldest) for each duplicate group
            foreach ($duplicates as $duplicate) {
                $tripIds = explode(',', $duplicate->trip_ids);
                $tripToKeep = array_shift($tripIds); // Keep the first one

                // Delete the rest (but only if they don't have active bookings)
                foreach ($tripIds as $tripId) {
                    $hasBookings = DB::table('bookings')
                        ->where('trip_id', $tripId)
                        ->whereIn('status', ['pending', 'confirmed'])
                        ->exists();

                    if (!$hasBookings) {
                        // Delete related records
                        DB::table('manifests')->where('trip_id', $tripId)->delete();
                        DB::table('booking_holds')->where('trip_id', $tripId)->delete();
                        DB::table('bookings')->where('trip_id', $tripId)->delete();
                        DB::table('trip_seats')->where('trip_id', $tripId)->delete();
                        DB::table('seats')->where('trip_id', $tripId)->delete();
                        DB::table('trips')->where('id', $tripId)->delete();
                    }
                }
            }

            // Add unique index on schedule_id and departure_date
            // This prevents duplicate trips at the database level
            // Note: We use a unique index name that can be checked before adding
            $indexName = 'trips_schedule_id_departure_date_unique';
            $indexExists = DB::select("
                SELECT COUNT(*) as count
                FROM information_schema.statistics
                WHERE table_schema = DATABASE()
                AND table_name = 'trips'
                AND index_name = '{$indexName}'
            ");

            if (empty($indexExists) || $indexExists[0]->count == 0) {
                $table->unique(['schedule_id', 'departure_date'], $indexName);
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            $indexName = 'trips_schedule_id_departure_date_unique';
            $indexExists = DB::select("
                SELECT COUNT(*) as count
                FROM information_schema.statistics
                WHERE table_schema = DATABASE()
                AND table_name = 'trips'
                AND index_name = '{$indexName}'
            ");

            if (!empty($indexExists) && $indexExists[0]->count > 0) {
                $table->dropUnique($indexName);
            }
        });
    }
};


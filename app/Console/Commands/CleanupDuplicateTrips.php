<?php

namespace App\Console\Commands;

use App\Models\Trip;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class CleanupDuplicateTrips extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'trips:cleanup-duplicates {--schedule-id= : Only process trips with this schedule_id} {--dry-run : Show what would be deleted without making changes}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Remove duplicate trips for the same schedule_id and departure_date';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $scheduleId = $this->option('schedule-id');
        $dryRun = $this->option('dry-run');

        $this->info('🔍 Searching for duplicate trips...');

        // Find trips with same schedule_id and departure_date
        $query = Trip::select('schedule_id', 'departure_date', DB::raw('COUNT(*) as count'))
            ->whereNotNull('schedule_id')
            ->groupBy('schedule_id', 'departure_date')
            ->havingRaw('COUNT(*) > 1');

        if ($scheduleId) {
            $query->where('schedule_id', $scheduleId);
        }

        $duplicates = $query->get();

        if ($duplicates->isEmpty()) {
            $this->info('✅ No duplicate trips found!');
            return 0;
        }

        $this->info("Found {$duplicates->count()} date(s) with duplicate trips");

        $totalDeleted = 0;
        $totalSkipped = 0;

        foreach ($duplicates as $duplicate) {
            $this->line("\n📅 Processing: schedule_id={$duplicate->schedule_id}, date={$duplicate->departure_date}");

            // Get all trips for this schedule_id and date
            $trips = Trip::where('schedule_id', $duplicate->schedule_id)
                ->whereDate('departure_date', $duplicate->departure_date)
                ->orderBy('created_at', 'asc') // Keep the oldest one
                ->get();

            $this->line("   Found {$trips->count()} trips");

            // Keep the first trip (oldest), delete the rest
            $tripToKeep = $trips->first();
            $tripsToDelete = $trips->skip(1);

            $this->line("   Keeping trip_id: {$tripToKeep->id} (created: {$tripToKeep->created_at})");

            foreach ($tripsToDelete as $trip) {
                // Check if trip has active bookings
                $hasActiveBookings = $trip->bookings()
                    ->whereIn('status', ['pending', 'confirmed'])
                    ->exists();

                if ($hasActiveBookings) {
                    $this->warn("   ⚠️  Skipping trip_id {$trip->id} - has active bookings");
                    $totalSkipped++;
                    continue;
                }

                if ($dryRun) {
                    $this->line("   [DRY RUN] Would delete trip_id: {$trip->id} (created: {$trip->created_at})");
                } else {
                    try {
                        DB::transaction(function () use ($trip) {
                            // Delete related records
                            $trip->manifests()->delete();
                            $trip->bookingHolds()->delete();
                            $trip->bookings()->delete();
                            $trip->tripSeats()->delete();
                            $trip->seats()->delete();

                            // Delete the trip
                            $trip->delete();
                        });

                        $this->info("   ✅ Deleted trip_id: {$trip->id}");
                        $totalDeleted++;

                        Log::info('Deleted duplicate trip', [
                            'trip_id' => $trip->id,
                            'schedule_id' => $trip->schedule_id,
                            'departure_date' => $trip->departure_date,
                            'kept_trip_id' => $tripToKeep->id
                        ]);
                    } catch (\Exception $e) {
                        $this->error("   ❌ Error deleting trip_id {$trip->id}: " . $e->getMessage());
                        Log::error('Error deleting duplicate trip', [
                            'trip_id' => $trip->id,
                            'error' => $e->getMessage()
                        ]);
                    }
                }
            }
        }

        $this->newLine();
        $this->info('📊 Summary:');
        $this->info("   Deleted: {$totalDeleted} trips");
        $this->info("   Skipped: {$totalSkipped} trips");

        if ($dryRun) {
            $this->warn("\n⚠️  This was a dry run. Use without --dry-run to apply changes.");
        }

        return 0;
    }
}


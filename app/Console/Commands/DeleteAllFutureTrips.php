<?php

namespace App\Console\Commands;

use App\Models\Trip;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class DeleteAllFutureTrips extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'trips:delete-all-future {--force : Force deletion even if trips have bookings} {--dry-run : Show what would be deleted without making changes}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Delete all future trips and their dependencies';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $force = $this->option('force');
        $dryRun = $this->option('dry-run');

        $today = Carbon::today();

        $this->info("🔍 Searching for future trips (departure_date >= {$today->format('Y-m-d')})...");

        // Get all future trips
        $trips = Trip::where('departure_date', '>=', $today->format('Y-m-d'))
            ->orderBy('departure_date', 'asc')
            ->get();

        if ($trips->isEmpty()) {
            $this->info('✅ No future trips found!');
            return 0;
        }

        $this->info("Found {$trips->count()} future trip(s)");

        // Check for trips with active bookings
        $tripsWithBookings = [];
        foreach ($trips as $trip) {
            $hasActiveBookings = $trip->bookings()
                ->whereIn('status', ['pending', 'confirmed'])
                ->exists();

            if ($hasActiveBookings) {
                $bookingsCount = $trip->bookings()
                    ->whereIn('status', ['pending', 'confirmed'])
                    ->count();
                $tripsWithBookings[] = [
                    'trip_id' => $trip->id,
                    'trip_code' => $trip->trip_code,
                    'departure_date' => $trip->departure_date,
                    'bookings_count' => $bookingsCount
                ];
            }
        }

        if (!empty($tripsWithBookings) && !$force) {
            $this->error("⚠️  Found " . count($tripsWithBookings) . " trip(s) with active bookings:");
            foreach ($tripsWithBookings as $tripInfo) {
                $this->line("   - Trip ID: {$tripInfo['trip_id']}, Code: {$tripInfo['trip_code']}, Date: {$tripInfo['departure_date']}, Bookings: {$tripInfo['bookings_count']}");
            }
            $this->error("\nUse --force to delete these trips anyway.");
            return 1;
        }

        if ($dryRun) {
            $this->warn("\n⚠️  DRY RUN MODE - No changes will be made");
        } else {
            if (!$this->confirm("Are you sure you want to delete {$trips->count()} future trip(s)? This action cannot be undone!")) {
                $this->info('Operation cancelled.');
                return 0;
            }
        }

        $totalDeleted = 0;
        $totalSkipped = 0;

        $bar = $this->output->createProgressBar($trips->count());
        $bar->start();

        foreach ($trips as $trip) {
            // Skip trips with active bookings unless force is used
            if (!$force) {
                $hasActiveBookings = $trip->bookings()
                    ->whereIn('status', ['pending', 'confirmed'])
                    ->exists();

                if ($hasActiveBookings) {
                    $totalSkipped++;
                    $bar->advance();
                    continue;
                }
            }

            if ($dryRun) {
                $this->newLine();
                $this->line("   [DRY RUN] Would delete trip_id: {$trip->id} (date: {$trip->departure_date}, code: {$trip->trip_code})");
            } else {
                try {
                    DB::transaction(function () use ($trip) {
                        // Delete related records in correct order
                        $trip->manifests()->delete();
                        $trip->bookingHolds()->delete();
                        $trip->bookings()->delete();
                        $trip->tripSeats()->delete();
                        $trip->seats()->delete();

                        // Delete the trip
                        $trip->delete();
                    });

                    $totalDeleted++;

                    Log::info('Deleted future trip', [
                        'trip_id' => $trip->id,
                        'trip_code' => $trip->trip_code,
                        'departure_date' => $trip->departure_date,
                        'schedule_id' => $trip->schedule_id
                    ]);
                } catch (\Exception $e) {
                    $this->newLine();
                    $this->error("❌ Error deleting trip_id {$trip->id}: " . $e->getMessage());
                    Log::error('Error deleting future trip', [
                        'trip_id' => $trip->id,
                        'error' => $e->getMessage()
                    ]);
                }
            }

            $bar->advance();
        }

        $bar->finish();
        $this->newLine();
        $this->info('📊 Summary:');
        $this->info("   Deleted: {$totalDeleted} trips");
        $this->info("   Skipped: {$totalSkipped} trips");

        if ($dryRun) {
            $this->warn("\n⚠️  This was a dry run. Use without --dry-run to apply changes.");
        } else {
            $this->info("\n✅ All future trips have been deleted!");
        }

        return 0;
    }
}


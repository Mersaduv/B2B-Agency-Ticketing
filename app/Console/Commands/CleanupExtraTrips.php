<?php

namespace App\Console\Commands;

use App\Models\Trip;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class CleanupExtraTrips extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'trips:cleanup-extra {--schedule-id= : Only process trips with this schedule_id} {--days=30 : Keep trips only for next N days} {--dry-run : Show what would be deleted without making changes}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Remove extra trips that are beyond the specified days range';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $scheduleId = $this->option('schedule-id');
        $days = (int) $this->option('days');
        $dryRun = $this->option('dry-run');

        $today = Carbon::today();
        $maxDate = $today->copy()->addDays($days);

        $this->info("🔍 Searching for trips beyond {$days} days from today...");
        $this->info("   Today: {$today->format('Y-m-d')}");
        $this->info("   Max date to keep: {$maxDate->format('Y-m-d')}");

        // Find trips beyond the specified days
        $query = Trip::whereNotNull('schedule_id')
            ->where('departure_date', '>', $maxDate->format('Y-m-d'));

        if ($scheduleId) {
            $query->where('schedule_id', $scheduleId);
        }

        $trips = $query->orderBy('departure_date', 'asc')->get();

        if ($trips->isEmpty()) {
            $this->info('✅ No extra trips found!');
            return 0;
        }

        $this->info("Found {$trips->count()} trip(s) beyond {$days} days");

        $totalDeleted = 0;
        $totalSkipped = 0;

        $bar = $this->output->createProgressBar($trips->count());
        $bar->start();

        foreach ($trips as $trip) {
            // Check if trip has active bookings
            $hasActiveBookings = $trip->bookings()
                ->whereIn('status', ['pending', 'confirmed'])
                ->exists();

            if ($hasActiveBookings) {
                $this->newLine();
                $this->warn("⚠️  Skipping trip_id {$trip->id} (date: {$trip->departure_date}) - has active bookings");
                $totalSkipped++;
                $bar->advance();
                continue;
            }

            if ($dryRun) {
                $this->newLine();
                $this->line("   [DRY RUN] Would delete trip_id: {$trip->id} (date: {$trip->departure_date}, schedule_id: {$trip->schedule_id})");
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

                    $totalDeleted++;

                    Log::info('Deleted extra trip', [
                        'trip_id' => $trip->id,
                        'schedule_id' => $trip->schedule_id,
                        'departure_date' => $trip->departure_date,
                        'days_ahead' => $today->diffInDays($trip->departure_date)
                    ]);
                } catch (\Exception $e) {
                    $this->newLine();
                    $this->error("❌ Error deleting trip_id {$trip->id}: " . $e->getMessage());
                    Log::error('Error deleting extra trip', [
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
        }

        return 0;
    }
}


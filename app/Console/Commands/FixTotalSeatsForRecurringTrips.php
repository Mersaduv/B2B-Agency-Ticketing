<?php

namespace App\Console\Commands;

use App\Models\Trip;
use App\Models\TripSeat;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class FixTotalSeatsForRecurringTrips extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'trips:fix-total-seats {--schedule-id= : Only process trips with this schedule_id} {--dry-run : Show what would be changed without making changes}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Fix total_seats for recurring trips to match the first trip with the same schedule_id';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $scheduleId = $this->option('schedule-id');
        $dryRun = $this->option('dry-run');

        // Get all schedule_ids that have trips with different total_seats
        $query = Trip::select('schedule_id')
            ->whereNotNull('schedule_id')
            ->groupBy('schedule_id')
            ->havingRaw('COUNT(DISTINCT total_seats) > 1');

        if ($scheduleId) {
            $query->where('schedule_id', $scheduleId);
        }

        $schedules = $query->pluck('schedule_id');

        $this->info("Found {$schedules->count()} schedules with inconsistent total_seats");

        $totalFixed = 0;
        $totalSkipped = 0;

        foreach ($schedules as $sid) {
            $this->info("\nProcessing schedule_id: {$sid}");

            // Get the first trip (by created_at) to use as reference
            $firstTrip = Trip::where('schedule_id', $sid)
                ->orderBy('created_at', 'asc')
                ->first();

            if (!$firstTrip) {
                $this->warn("No trips found for schedule_id: {$sid}");
                continue;
            }

            $targetTotalSeats = $firstTrip->total_seats;
            $this->info("Target total_seats: {$targetTotalSeats} (from trip_id: {$firstTrip->id})");

            // Get all trips with this schedule_id that have different total_seats
            $tripsToFix = Trip::where('schedule_id', $sid)
                ->where('total_seats', '!=', $targetTotalSeats)
                ->get();

            $this->info("Found {$tripsToFix->count()} trips to fix");

            foreach ($tripsToFix as $trip) {
                // Check if trip has active bookings
                $hasActiveBookings = $trip->bookings()
                    ->whereIn('status', ['pending', 'confirmed'])
                    ->exists();

                if ($hasActiveBookings) {
                    $this->warn("Skipping trip_id {$trip->id} - has active bookings");
                    $totalSkipped++;
                    continue;
                }

                $oldTotalSeats = $trip->total_seats;
                $seatsCount = $trip->tripSeats()->count();

                if ($dryRun) {
                    $this->line("  [DRY RUN] Would update trip_id {$trip->id}: total_seats {$oldTotalSeats} -> {$targetTotalSeats}");
                    if ($seatsCount != $targetTotalSeats) {
                        $this->line("  [DRY RUN] Would recreate {$targetTotalSeats} seats (currently has {$seatsCount})");
                    }
                } else {
                    DB::transaction(function () use ($trip, $targetTotalSeats, $oldTotalSeats) {
                        // Delete existing seats FIRST (before updating trip)
                        $deletedCount = TripSeat::where('trip_id', $trip->id)->delete();

                        // Update total_seats WITHOUT triggering observer events
                        Trip::withoutEvents(function () use ($trip, $targetTotalSeats) {
                            $trip->update([
                                'total_seats' => $targetTotalSeats,
                                'available_seats' => $targetTotalSeats,
                            ]);
                        });

                        // Refresh trip to ensure we have the latest data
                        $trip->refresh();

                        // Create new seats using TripObserver logic
                        $this->createSeatsForTrip($trip);

                        Log::info("Fixed total_seats for trip", [
                            'trip_id' => $trip->id,
                            'schedule_id' => $trip->schedule_id,
                            'old_total_seats' => $oldTotalSeats,
                            'new_total_seats' => $targetTotalSeats,
                            'deleted_seats_count' => $deletedCount,
                        ]);
                    });

                    $this->info("  Fixed trip_id {$trip->id}: total_seats {$oldTotalSeats} -> {$targetTotalSeats}");
                }

                $totalFixed++;
            }
        }

        $this->newLine();
        $this->info("Summary:");
        $this->info("  Fixed: {$totalFixed} trips");
        $this->info("  Skipped: {$totalSkipped} trips");

        if ($dryRun) {
            $this->warn("\nThis was a dry run. Use without --dry-run to apply changes.");
        }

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
    }
}


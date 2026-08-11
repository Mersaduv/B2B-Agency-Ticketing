<?php

namespace App\Console\Commands;

use App\Models\Trip;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class CleanupGeneratedTrips extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'trips:cleanup-generated
                            {--keep-days=7 : Number of past days to retain generated trips}
                            {--future-window=30 : Maximum future days to retain generated trips}
                            {--chunk=500 : Number of rows to process per chunk}
                            {--dry-run : Only report counts without deleting}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Delete auto-generated recurring trips that no longer need to be stored';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $keepDays = max(0, (int) $this->option('keep-days'));
        $futureWindow = max(0, (int) $this->option('future-window'));
        $chunkSize = max(100, (int) $this->option('chunk'));
        $isDryRun = $this->option('dry-run');

        $pastCutoff = Carbon::today()->subDays($keepDays);
        $futureCutoff = Carbon::today()->addDays($futureWindow);

        $baseQuery = Trip::query()
            ->whereNotNull('schedule_id')
            ->where(function ($builder) use ($pastCutoff, $futureCutoff) {
                $builder
                    ->whereDate('departure_date', '<', $pastCutoff->toDateString())
                    ->orWhereDate('departure_date', '>', $futureCutoff->toDateString());
            })
            ->whereDoesntHave('bookings')
            ->whereDoesntHave('bookingHolds')
            ->whereDoesntHave('manifests');

        $totalCandidates = (clone $baseQuery)->count();

        if ($totalCandidates === 0) {
            $this->info('No generated trips matched the cleanup criteria.');
            return self::SUCCESS;
        }

        $this->info(sprintf(
            'Found %d generated trips outside the [%s, %s] window without related bookings.',
            $totalCandidates,
            $pastCutoff->format('Y-m-d'),
            $futureCutoff->format('Y-m-d')
        ));

        if ($isDryRun) {
            $this->comment('Dry run enabled – no records were deleted.');
            return self::SUCCESS;
        }

        $deletedCount = 0;

        (clone $baseQuery)
            ->select('id')
            ->orderBy('id')
            ->chunkById($chunkSize, function ($tripChunk) use (&$deletedCount) {
                $tripIds = $tripChunk->pluck('id');
                $trips = Trip::with([
                    'manifests',
                    'bookingHolds',
                    'bookings',
                    'tripSeats',
                    'seats',
                ])->whereIn('id', $tripIds)->get();

                foreach ($trips as $trip) {
                    DB::transaction(function () use ($trip, &$deletedCount) {
                        $trip->manifests()->delete();
                        $trip->bookingHolds()->delete();
                        $trip->bookings()->delete();
                        $trip->tripSeats()->delete();
                        $trip->seats()->delete();

                        $trip->delete();
                        $deletedCount++;
                    });
                }
            });

        $this->info(sprintf('Deleted %d generated trips.', $deletedCount));
        Log::info('CleanupGeneratedTrips executed', [
            'deleted_count' => $deletedCount,
            'keep_days' => $this->option('keep-days'),
            'future_window' => $this->option('future-window'),
        ]);

        return self::SUCCESS;
    }
}



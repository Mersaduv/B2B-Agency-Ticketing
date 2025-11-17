<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Trip;
use App\Models\TripSeat;
use App\Models\BookingHold;
use Illuminate\Support\Facades\DB;

class DeleteCancelledTrips extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'trips:delete-cancelled
                            {--company_id= : Filter by company ID}
                            {--force : Force deletion without confirmation}
                            {--dry-run : Show what would be deleted without actually deleting}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Delete all cancelled trips and their related data (trip_seats, booking_holds, etc)';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $companyId = $this->option('company_id');
        $force = $this->option('force');
        $dryRun = $this->option('dry-run');

        // Build query for cancelled trips
        $query = Trip::where('status', 'cancelled');

        if ($companyId) {
            $query->where('company_id', $companyId);
        }

        $cancelledTrips = $query->get();
        $count = $cancelledTrips->count();

        if ($count === 0) {
            $this->info('هیچ سفر لغو شده‌ای یافت نشد.');
            return 0;
        }

        $this->info("تعداد سفرهای لغو شده: {$count}");

        if ($companyId) {
            $this->info("فیلتر شده بر اساس company_id: {$companyId}");
        }

        if ($dryRun) {
            $this->warn('حالت Dry Run - هیچ داده‌ای حذف نخواهد شد.');
            $this->table(
                ['ID', 'Trip Code', 'Route', 'Departure Date', 'Company ID'],
                $cancelledTrips->take(10)->map(function ($trip) {
                    $routeName = 'N/A';
                    if ($trip->route && $trip->route->originCity && $trip->route->destinationCity) {
                        $routeName = $trip->route->originCity->name . ' to ' . $trip->route->destinationCity->name;
                    }
                    return [
                        $trip->id,
                        $trip->trip_code,
                        $routeName,
                        $trip->departure_date,
                        $trip->company_id,
                    ];
                })
            );

            if ($count > 10) {
                $remaining = $count - 10;
                $this->info("... و {$remaining} سفر دیگر");
            }

            return 0;
        }

        if (!$force) {
            if (!$this->confirm("آیا از حذف {$count} سفر لغو شده اطمینان دارید؟ این عمل غیرقابل بازگشت است.")) {
                $this->info('عملیات لغو شد.');
                return 0;
            }
        }

        $this->info('در حال حذف سفرهای لغو شده...');

        $deletedCount = 0;
        $deletedTripSeats = 0;
        $deletedBookingHolds = 0;

        DB::transaction(function () use ($cancelledTrips, &$deletedCount, &$deletedTripSeats, &$deletedBookingHolds) {
            foreach ($cancelledTrips as $trip) {
                // Count related data before deletion
                $tripSeatsCount = $trip->tripSeats()->count();
                $bookingHoldsCount = $trip->bookingHolds()->count();

                // Delete related data first (though CASCADE should handle this)
                // We're doing it explicitly for safety and to track counts
                $trip->tripSeats()->delete();
                $trip->bookingHolds()->delete();

                // Delete the trip (bookings should remain as they have historical value,
                // but if you want to delete them too, uncomment the next line)
                // $trip->bookings()->delete();

                // Delete the trip
                $trip->delete();

                $deletedCount++;
                $deletedTripSeats += $tripSeatsCount;
                $deletedBookingHolds += $bookingHoldsCount;

                if ($deletedCount % 10 === 0) {
                    $this->info("در حال پردازش... {$deletedCount}/{$cancelledTrips->count()}");
                }
            }
        });

        $this->info('✓ حذف با موفقیت انجام شد!');
        $this->table(
            ['نوع داده', 'تعداد'],
            [
                ['سفرهای لغو شده', $deletedCount],
                ['صندلی‌های سفر', $deletedTripSeats],
                ['رزروهای موقت', $deletedBookingHolds],
            ]
        );

        return 0;
    }
}

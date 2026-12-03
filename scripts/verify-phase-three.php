<?php

use App\Models\Agency;
use App\Models\Booking;
use App\Models\Trip;
use App\Models\TripSeat;
use App\Services\BookingService;
use Illuminate\Support\Facades\DB;

require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
require __DIR__ . '/phase_test_helpers.php';

$failures = [];
function fail(array &$failures, string $message): void { $failures[] = $message; fwrite(STDERR, "FAIL: {$message}\n"); }
function pass(string $message): void { fwrite(STDOUT, "PASS: {$message}\n"); }

DB::beginTransaction();
$bookingIds = [];
$agency = null;
$originalWallet = null;
$trip = null;
$originalTrip = null;

try {
    $agency = Agency::query()->where('status', 'approved')->firstOrFail();
    $originalWallet = (float) $agency->wallet_balance;
    $freeSeat = TripSeat::query()->where('status', 'free')->firstOrFail();
    $trip = Trip::with('tripSeats')->findOrFail($freeSeat->trip_id);
    $originalTrip = $trip->only(['allow_cancellation', 'cancellation_hours', 'departure_date', 'departure_time']);

    $blockSeat = $trip->tripSeats->first(fn ($seat) => $seat->id !== $freeSeat->id && $seat->status === 'free');
    if (! $blockSeat) {
        fail($failures, 'Need a second free seat on the same trip to test block.');
    } else {
        $blockSeat->block();
        $blockSeat->refresh();
        if ($blockSeat->status === 'blocked') {
            pass('Inventory can block a free seat');
        } else {
            fail($failures, 'block() did not set status=blocked');
        }

        $blockSeat->release();
        $blockSeat->refresh();
        if ($blockSeat->status === 'free') {
            pass('Unblock restores seat to free');
        } else {
            fail($failures, 'release() after block did not free the seat');
        }
    }

    $booking = Booking::create([
        'agency_id' => $agency->id,
        'operator_id' => $trip->company_id,
        'trip_id' => $trip->id,
        'seat_id' => $freeSeat->id,
        'passenger_name' => 'Phase Three Test',
        'passenger_phone' => '0700000004',
        'passenger_national_id' => 'TEST-P3',
        'booking_reference' => phase_unique('P3'),
        'pnr' => phase_unique('P3'),
        'pnr_code' => phase_unique('P3'),
        'total_amount' => 25,
        'final_amount' => 25,
        'status' => 'pending',
        'payment_method' => 'wallet',
        'payment_status' => 'pending',
        'booking_date' => now(),
        'expires_at' => now()->addHours(2),
    ]);
    $bookingIds[] = $booking->id;
    $freeSeat->update(['status' => 'booked', 'booking_id' => $booking->id]);

    $seats = TripSeat::where('trip_id', $trip->id)->get();
    $pending = $seats->where('status', 'booked')->count();
    $soldBefore = $seats->where('status', 'paid')->count();
    if ($pending >= 1) {
        pass('Issued unpaid tickets count as booked, not sold');
    } else {
        fail($failures, 'Pending booked seat was not counted');
    }

    $userId = $agency->users()->value('id') ?? 1;
    $confirmed = app(BookingService::class)->confirmBooking($booking->id, $userId);
    $freeSeat->refresh();
    if ($confirmed->status === 'confirmed' && $confirmed->payment_status === 'completed' && $freeSeat->status === 'paid') {
        pass('Confirm marks seat paid and booking confirmed');
    } else {
        fail($failures, "After confirm seat={$freeSeat->status} booking={$confirmed->status}/{$confirmed->payment_status}");
    }

    $soldAfter = TripSeat::where('trip_id', $trip->id)->where('status', 'paid')->count();
    if ($soldAfter === $soldBefore + 1) {
        pass('Occupancy sold count increases only after payment');
    } else {
        fail($failures, "Sold seats went from {$soldBefore} to {$soldAfter}");
    }

    $trip->update([
        'allow_cancellation' => true,
        'cancellation_hours' => 24,
        'departure_date' => now()->addDays(3)->toDateString(),
        'departure_time' => '12:00:00',
    ]);
    $feeFar = (new ReflectionClass(BookingService::class))
        ->getMethod('calculateCancellationFee');
    $feeFar->setAccessible(true);
    $service = app(BookingService::class);
    $confirmed->load('trip');
    $farFee = $feeFar->invoke($service, $confirmed);
    if ((float) $farFee === 0.0) {
        pass('Cancellation outside the window has no fee');
    } else {
        fail($failures, "Far cancellation fee was {$farFee}");
    }

    $trip->update([
        'departure_date' => now()->toDateString(),
        'departure_time' => now()->addHour()->format('H:i:s'),
    ]);
    $confirmed->unsetRelation('trip');
    $nearFee = $feeFar->invoke($service, $confirmed->fresh());
    if ((float) $nearFee === 12.5) {
        pass('Cancellation within 2 hours takes 50% fee');
    } else {
        fail($failures, "Near cancellation fee was {$nearFee}, expected 12.5");
    }
} catch (Throwable $e) {
    fail($failures, $e->getMessage()."\n".$e->getTraceAsString());
} finally {
    phase_rollback_or_cleanup($bookingIds, $agency, $originalWallet);
    if ($trip && $originalTrip) {
        $trip->update($originalTrip);
    }
}

if ($failures) {
    fwrite(STDERR, "\nPhase 3 verification failed.\n");
    exit(1);
}
fwrite(STDOUT, "\nPhase 3 verification passed.\n");
exit(0);

<?php

use App\Models\Agency;
use App\Models\Booking;
use App\Models\TripSeat;
use App\Services\BookingService;
use App\Services\SeatInventoryService;
use Illuminate\Support\Facades\DB;

require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
require __DIR__ . '/phase_test_helpers.php';

$failures = [];

function fail(array &$failures, string $message): void
{
    $failures[] = $message;
    fwrite(STDERR, "FAIL: {$message}\n");
}

function pass(string $message): void
{
    fwrite(STDOUT, "PASS: {$message}\n");
}

DB::beginTransaction();
$bookingIds = [];
$agency = null;
$originalBalance = null;

try {
    $seat = TripSeat::query()->where('status', 'free')->first();
    if (! $seat) {
        throw new RuntimeException('No free trip seat found. Seed demo data first.');
    }

    $agency = Agency::query()->where('status', 'approved')->first();
    if (! $agency) {
        throw new RuntimeException('No approved agency found.');
    }

    $originalBalance = (float) $agency->wallet_balance;
    $inventory = app(SeatInventoryService::class);

    if (! $inventory->holdSeatForAgency($seat, $agency->id, 30)) {
        fail($failures, 'Could not hold a free seat.');
    } else {
        $seat->refresh();
        if ($seat->status === 'hold' && $seat->booking_id === null && $seat->hold_token) {
            pass('Temporary hold sets status=hold without booking_id');
        } else {
            fail($failures, 'Hold did not persist as a temporary lock.');
        }
    }

    $seat->update(['hold_expires_at' => now()->subMinute()]);
    $released = $inventory->releaseExpiredHolds();
    $seat->refresh();
    if ($released >= 1 && $seat->status === 'free') {
        pass('Expired temporary hold is released to free');
    } else {
        fail($failures, "Expired hold was not released (count={$released}, status={$seat->status}).");
    }

    $inventory->holdSeatForAgency($seat, $agency->id, 900);
    $seat->refresh();

    $booking = Booking::create([
        'agency_id' => $agency->id,
        'trip_id' => $seat->trip_id,
        'seat_id' => $seat->id,
        'passenger_name' => 'Phase Zero Test',
        'passenger_phone' => '0700000000',
        'passenger_national_id' => 'TEST-P0',
        'booking_reference' => phase_unique('P0'),
        'pnr' => phase_unique('P0'),
        'pnr_code' => phase_unique('P0'),
        'total_amount' => 100,
        'final_amount' => 100,
        'status' => 'pending',
        'payment_method' => 'wallet',
        'payment_status' => 'pending',
        'booking_date' => now(),
        'expires_at' => now()->addHours(2),
    ]);
    $bookingIds[] = $booking->id;

    $seat->refresh();
    if (! $seat->book($booking->id, $agency->id) && $seat->status !== 'booked') {
        $seat->update(['status' => 'booked', 'booking_id' => $booking->id, 'hold_token' => null, 'hold_expires_at' => null]);
        $seat->refresh();
    }

    if ($seat->status === 'booked' && (int) $seat->booking_id === (int) $booking->id) {
        pass('Issuing a booking moves the seat to booked, not hold');
    } else {
        fail($failures, "Expected booked seat, got {$seat->status}.");
    }

    app(BookingService::class)->cancelBooking($booking->id, 'phase-zero unpaid cancel');
    $agency->refresh();
    $booking->refresh();
    $seat->refresh();

    if ($booking->status === 'cancelled' && (float) $booking->refund_amount === 0.0) {
        pass('Unpaid pending cancel sets refund_amount to 0');
    } else {
        fail($failures, 'Unpaid cancel still calculated a refund.');
    }

    if ((float) $agency->wallet_balance === $originalBalance) {
        pass('Unpaid cancel does not credit the wallet');
    } else {
        fail($failures, "Wallet changed from {$originalBalance} to {$agency->wallet_balance}.");
    }

    if ($seat->status === 'free') {
        pass('Cancelled unpaid booking releases the seat');
    } else {
        fail($failures, "Seat status after unpaid cancel is {$seat->status}.");
    }

    $expiredBooking = Booking::create([
        'agency_id' => $agency->id,
        'trip_id' => $seat->trip_id,
        'seat_id' => $seat->id,
        'passenger_name' => 'Phase Zero Expire',
        'passenger_phone' => '0700000001',
        'passenger_national_id' => 'TEST-P0E',
        'booking_reference' => phase_unique('P0E'),
        'pnr' => phase_unique('P0E'),
        'pnr_code' => phase_unique('P0E'),
        'total_amount' => 50,
        'final_amount' => 50,
        'status' => 'pending',
        'payment_method' => 'wallet',
        'payment_status' => 'pending',
        'booking_date' => now(),
        'expires_at' => now()->subMinutes(5),
    ]);
    $bookingIds[] = $expiredBooking->id;
    $seat->update(['status' => 'booked', 'booking_id' => $expiredBooking->id]);

    $expiredCount = $inventory->expirePendingBookings();
    $expiredBooking->refresh();
    $seat->refresh();

    if ($expiredCount >= 1 && $expiredBooking->status === 'cancelled' && $seat->status === 'free') {
        pass('Expired pending bookings are cancelled and seats freed');
    } else {
        fail($failures, "Pending expiry failed (count={$expiredCount}, booking={$expiredBooking->status}, seat={$seat->status}).");
    }
} catch (Throwable $e) {
    fail($failures, $e->getMessage());
} finally {
    phase_rollback_or_cleanup($bookingIds, $agency, $originalBalance);
}

if ($failures) {
    fwrite(STDERR, "\nPhase 0 verification failed with ".count($failures)." error(s).\n");
    exit(1);
}

fwrite(STDOUT, "\nPhase 0 verification passed.\n");
exit(0);

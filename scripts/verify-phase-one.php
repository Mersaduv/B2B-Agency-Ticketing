<?php

use App\Models\Agency;
use App\Models\Booking;
use App\Models\TripSeat;
use App\Services\WalletService;
use Illuminate\Http\Request;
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
$original = null;

try {
    $agency = Agency::query()->where('status', 'approved')->firstOrFail();
    $seat = TripSeat::query()->where('status', 'free')->firstOrFail();
    $original = (float) $agency->wallet_balance;

    $controller = app(\App\Http\Controllers\Agency\BookingController::class);
    $method = new ReflectionMethod($controller, 'ensureWalletCanCover');
    $method->setAccessible(true);
    $tooMuch = $method->invoke($controller, $agency, 'wallet', $original + 10);
    if ($tooMuch && $tooMuch->getStatusCode() === 400) {
        pass('Insufficient wallet is rejected before issue');
    } else {
        fail($failures, 'Wallet cover check did not reject overspend.');
    }

    $ok = $method->invoke($controller, $agency, 'wallet', max(1, $original - 1));
    if ($ok === null) {
        pass('Sufficient wallet is accepted at issue time');
    } else {
        fail($failures, 'Wallet cover check rejected a payable amount.');
    }

    $booking = Booking::create([
        'agency_id' => $agency->id,
        'trip_id' => $seat->trip_id,
        'seat_id' => $seat->id,
        'passenger_name' => 'Phase One Test',
        'passenger_phone' => '0700000002',
        'passenger_national_id' => 'TEST-P1',
        'booking_reference' => phase_unique('P1'),
        'pnr' => phase_unique('P1'),
        'pnr_code' => phase_unique('P1'),
        'total_amount' => 25,
        'final_amount' => 25,
        'status' => 'pending',
        'payment_method' => 'wallet',
        'payment_status' => 'pending',
        'booking_date' => now(),
        'expires_at' => now()->addHours(2),
    ]);
    $bookingIds[] = $booking->id;

    $userId = $agency->users()->value('id') ?? 1;
    $confirmed = app(\App\Services\BookingService::class)->confirmBooking($booking->id, $userId);
    if ($confirmed->wallet_transaction_id && $confirmed->payment_status === 'completed' && $confirmed->status === 'confirmed') {
        pass('Confirm stores wallet_transaction_id and marks payment completed');
    } else {
        fail($failures, 'Confirm did not link wallet transaction.');
    }

    $agency->refresh();
    if ((float) $agency->wallet_balance === $original - 25) {
        pass('Confirm debits wallet by ticket amount');
    } else {
        fail($failures, "Wallet after confirm is {$agency->wallet_balance}, expected ".($original - 25));
    }
} catch (Throwable $e) {
    fail($failures, $e->getMessage());
} finally {
    phase_rollback_or_cleanup($bookingIds, $agency, $original);
}

if ($failures) {
    fwrite(STDERR, "\nPhase 1 verification failed.\n");
    exit(1);
}
fwrite(STDOUT, "\nPhase 1 verification passed.\n");
exit(0);

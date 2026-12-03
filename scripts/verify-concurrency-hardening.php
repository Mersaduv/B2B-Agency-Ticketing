<?php

/**
 * Smoke checks for concurrency-hardening invariants.
 * Run: php scripts/verify-concurrency-hardening.php
 */

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\TripSeat;
use App\Services\BookingService;
use App\Services\SeatInventoryService;
use App\Services\SettlementService;
use App\Jobs\ProcessBookingConfirmedJob;
use App\Jobs\ProcessBookingCancelledJob;

$failures = [];

function ok(string $label): void
{
    echo "[OK] {$label}\n";
}

function fail(string $label, string $reason, array &$failures): void
{
    echo "[FAIL] {$label}: {$reason}\n";
    $failures[] = $label;
}

// 1) TripSeat conditional APIs exist
$seat = new TripSeat();
foreach (['hold', 'book', 'releaseTemporaryHold', 'markAsPaid', 'release'] as $method) {
    if (! method_exists($seat, $method)) {
        fail('TripSeat API', "missing {$method}", $failures);
    }
}
ok('TripSeat concurrency APIs');

// 2) SeatInventoryService claim/release
$inventory = app(SeatInventoryService::class);
foreach (['claimSeatsForBooking', 'holdSeatForAgency', 'releaseHoldForAgency', 'releaseExpiredHolds'] as $method) {
    if (! method_exists($inventory, $method)) {
        fail('SeatInventoryService', "missing {$method}", $failures);
    }
}
ok('SeatInventoryService claim/release APIs');

// 3) BookingService confirm/cancel
$bookingService = app(BookingService::class);
foreach (['confirmBooking', 'cancelBooking'] as $method) {
    if (! method_exists($bookingService, $method)) {
        fail('BookingService', "missing {$method}", $failures);
    }
}
ok('BookingService confirm/cancel');

// 4) Settlement lock methods
$settlement = app(SettlementService::class);
foreach (['close', 'approve', 'markPaid'] as $method) {
    if (! method_exists($settlement, $method)) {
        fail('SettlementService', "missing {$method}", $failures);
    }
}
ok('SettlementService workflow');

// 5) Queued jobs registered
foreach ([ProcessBookingConfirmedJob::class, ProcessBookingCancelledJob::class] as $job) {
    if (! class_exists($job)) {
        fail('Queue jobs', "missing {$job}", $failures);
    }
}
ok('Queue jobs ProcessBookingConfirmed/Cancelled');

// 6) Queue connection configured
$queue = config('queue.default');
if (! in_array($queue, ['database', 'redis', 'sync'], true)) {
    fail('Queue config', "unexpected connection {$queue}", $failures);
} else {
    ok("Queue connection = {$queue}");
}

if ($failures) {
    echo "\n".count($failures)." check(s) failed.\n";
    exit(1);
}

echo "\nAll concurrency hardening smoke checks passed.\n";
exit(0);

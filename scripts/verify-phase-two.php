<?php

use App\Models\Agency;
use App\Models\Booking;
use App\Models\Trip;
use App\Models\TripSeat;
use App\Services\BookingService;
use App\Services\SettlementService;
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
$originalCommission = null;

try {
    $agency = Agency::query()->where('status', 'approved')->firstOrFail();
    $originalWallet = (float) $agency->wallet_balance;
    $seat = TripSeat::query()->where('status', 'free')->firstOrFail();
    $trip = Trip::findOrFail($seat->trip_id);
    $originalCommission = $trip->agent_commission_percent;
    $trip->update(['agent_commission_percent' => 10]);

    $booking = Booking::create([
        'agency_id' => $agency->id,
        'operator_id' => $trip->company_id,
        'trip_id' => $trip->id,
        'seat_id' => $seat->id,
        'passenger_name' => 'Phase Two Test',
        'passenger_phone' => '0700000003',
        'passenger_national_id' => 'TEST-P2',
        'booking_reference' => phase_unique('P2'),
        'pnr' => phase_unique('P2'),
        'pnr_code' => phase_unique('P2'),
        'total_amount' => 25,
        'final_amount' => 25,
        'status' => 'pending',
        'payment_method' => 'wallet',
        'payment_status' => 'pending',
        'booking_date' => now(),
        'expires_at' => now()->addHours(2),
        'fare_breakdown' => ['commission_amount' => 0],
    ]);
    $bookingIds[] = $booking->id;
    $seat->update(['status' => 'booked', 'booking_id' => $booking->id]);

    $userId = $agency->users()->value('id') ?? 1;
    $confirmed = app(BookingService::class)->confirmBooking($booking->id, $userId);
    $agencyCommission = (float) $confirmed->agency_commission;
    $companyCommission = (float) $confirmed->company_commission;

    if (abs($agencyCommission - 2.5) < 0.01 && abs($companyCommission - 22.5) < 0.01) {
        pass('Confirm calculates 10% agency commission from trip');
    } else {
        fail($failures, "Commission was {$agencyCommission}/{$companyCommission}, expected 2.5/22.5");
    }

    $breakdown = $confirmed->fare_breakdown ?? [];
    if (abs((float) ($breakdown['commission_amount'] ?? 0) - 2.5) < 0.01) {
        pass('Fare breakdown stores commission_amount');
    } else {
        fail($failures, 'fare_breakdown.commission_amount missing or wrong');
    }

    $from = now()->toDateString();
    $to = now()->toDateString();
    $preview = app(SettlementService::class)->preview((int) $trip->company_id, $from, $to);
    $oursInPool = Booking::query()
        ->where('id', $confirmed->id)
        ->where('operator_id', $trip->company_id)
        ->whereNull('settlement_run_id')
        ->exists();
    if ($oursInPool && $preview['tickets'] >= 1 && $preview['commission_amount'] >= 2.5) {
        pass('Settlement preview includes the confirmed ticket and its commission');
    } else {
        fail($failures, 'Settlement preview missed the confirmed ticket: '.json_encode($preview));
    }

    if (abs($preview['net_amount'] - ($preview['gross_amount'] - $preview['commission_amount'] - $preview['refund_amount'])) < 0.01) {
        pass('Settlement net equals gross minus commission and refunds');
    } else {
        fail($failures, 'Settlement net formula is wrong: '.json_encode($preview));
    }

    $run = app(SettlementService::class)->close((int) $trip->company_id, $from, $to);
    $confirmed->refresh();
    if ($run->status === 'closed' && (int) $confirmed->settlement_run_id === (int) $run->id && $confirmed->financial_status === 'settled') {
        pass('Closing a period stamps settlement_run_id and financial_status=settled');
    } else {
        fail($failures, "Close did not settle booking (run={$run->id}, booking_run={$confirmed->settlement_run_id}, financial={$confirmed->financial_status})");
    }

    $oursStillOpen = Booking::query()->whereKey($confirmed->id)->whereNull('settlement_run_id')->exists();
    if (! $oursStillOpen) {
        pass('Settled tickets drop out of the next preview');
    } else {
        fail($failures, 'Confirmed ticket was not removed from the unsettled pool');
    }
} catch (Throwable $e) {
    fail($failures, $e->getMessage()."\n".$e->getTraceAsString());
} finally {
    phase_rollback_or_cleanup($bookingIds, $agency, $originalWallet);
    if ($trip && $originalCommission !== null) {
        $trip->update(['agent_commission_percent' => $originalCommission]);
    }
}

if ($failures) {
    fwrite(STDERR, "\nPhase 2 verification failed.\n");
    exit(1);
}
fwrite(STDOUT, "\nPhase 2 verification passed.\n");
exit(0);

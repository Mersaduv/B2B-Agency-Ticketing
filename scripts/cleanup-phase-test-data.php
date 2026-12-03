<?php

use App\Models\Agency;
use App\Models\Booking;
use App\Models\SettlementRun;
use App\Models\TripSeat;
use App\Models\WalletTransaction;
use Illuminate\Support\Facades\DB;

require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$bookings = Booking::query()
    ->where('passenger_name', 'like', 'Phase %')
    ->get();

if ($bookings->isEmpty()) {
    fwrite(STDOUT, "No leftover phase-test bookings.\n");
    exit(0);
}

$ids = $bookings->pluck('id');
$runIds = $bookings->pluck('settlement_run_id')->filter()->unique();
$refunds = [];

foreach ($bookings as $booking) {
    if ($booking->payment_status === 'completed') {
        $refunds[$booking->agency_id] = ($refunds[$booking->agency_id] ?? 0) + (float) $booking->final_amount;
    }
}

DB::transaction(function () use ($bookings, $ids, $runIds, $refunds) {
    TripSeat::query()->whereIn('booking_id', $ids)->update([
        'status' => 'free',
        'booking_id' => null,
        'hold_token' => null,
        'hold_expires_at' => null,
        'held_by_agency_id' => null,
    ]);

    WalletTransaction::query()
        ->whereIn('agency_id', $bookings->pluck('agency_id')->unique())
        ->get()
        ->filter(function ($tx) use ($ids) {
            $bookingId = $tx->metadata['booking_id'] ?? null;

            return $bookingId && $ids->contains((int) $bookingId);
        })
        ->each
        ->delete();

    Booking::query()->whereIn('id', $ids)->delete();

    if ($runIds->isNotEmpty()) {
        $stillUsed = Booking::query()->whereIn('settlement_run_id', $runIds)->exists();
        if (! $stillUsed) {
            SettlementRun::query()->whereIn('id', $runIds)->delete();
        }
    }

    foreach ($refunds as $agencyId => $amount) {
        $agency = Agency::query()->lockForUpdate()->find($agencyId);
        if ($agency) {
            $agency->update(['wallet_balance' => (float) $agency->wallet_balance + $amount]);
        }
    }
});

fwrite(STDOUT, 'Removed '.$bookings->count()." leftover phase-test bookings and restored wallets.\n");
exit(0);

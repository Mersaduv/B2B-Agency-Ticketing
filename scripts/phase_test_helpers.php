<?php

use App\Models\Agency;
use App\Models\Booking;
use App\Models\SettlementRun;
use App\Models\TripSeat;
use App\Models\WalletTransaction;
use Illuminate\Support\Facades\DB;

function phase_unique(string $prefix): string
{
    return $prefix.'-'.strtoupper(substr(md5(uniqid($prefix, true)), 0, 8));
}

function phase_rollback_or_cleanup(array $bookingIds = [], ?Agency $agency = null, ?float $originalWallet = null): void
{
    try {
        if (DB::transactionLevel() > 0) {
            DB::rollBack();
        }
    } catch (Throwable $e) {
        fwrite(STDERR, 'Rollback warning: '.$e->getMessage().PHP_EOL);
    }

    $ids = collect($bookingIds)->filter()->unique()->values();
    if ($ids->isEmpty() || ! Booking::query()->whereIn('id', $ids)->exists()) {
        return;
    }

    $bookings = Booking::query()->whereIn('id', $ids)->get();
    $runIds = $bookings->pluck('settlement_run_id')->filter()->unique();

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

    if ($runIds->isNotEmpty() && ! Booking::query()->whereIn('settlement_run_id', $runIds)->exists()) {
        SettlementRun::query()->whereIn('id', $runIds)->delete();
    }

    if ($agency && $originalWallet !== null) {
        $agency->refresh();
        $agency->update(['wallet_balance' => $originalWallet]);
    }

    fwrite(STDOUT, 'NOTE: cleaned leaked test bookings: '.$ids->implode(',').PHP_EOL);
}

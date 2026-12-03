<?php

namespace Database\Seeders\Coordinated;

use App\Models\Agency;
use App\Models\Booking;
use App\Models\Trip;
use App\Models\WalletTransaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Collection;

class IntegrityVerifier
{
    /** @return list<string> */
    public function verifyDay(string $dateYmd): array
    {
        $errors = [];

        $trips = Trip::query()->whereDate('departure_date', $dateYmd)->get();
        foreach ($trips as $trip) {
            $seatCounts = $trip->tripSeats()
                ->select('status', DB::raw('count(*) as c'))
                ->groupBy('status')
                ->pluck('c', 'status');

            $total = (int) $trip->tripSeats()->count();
            if ($total !== (int) $trip->total_seats) {
                $errors[] = "trip {$trip->trip_code}: seat rows {$total} != total_seats {$trip->total_seats}";
            }

            $occupied = (int) ($seatCounts['paid'] ?? 0) + (int) ($seatCounts['booked'] ?? 0) + (int) ($seatCounts['hold'] ?? 0);
            $blocked = (int) ($seatCounts['blocked'] ?? 0);
            $expectedAvailable = max(0, (int) $trip->total_seats - $occupied - $blocked);
            if ((int) $trip->available_seats !== $expectedAvailable) {
                $errors[] = "trip {$trip->trip_code}: available_seats {$trip->available_seats} != expected {$expectedAvailable}";
            }

            if ((int) $trip->blocked_seats !== $blocked) {
                $errors[] = "trip {$trip->trip_code}: blocked_seats mismatch";
            }

            $paidBookings = Booking::query()
                ->where('trip_id', $trip->id)
                ->whereIn('status', ['confirmed', 'completed'])
                ->where('payment_status', 'completed')
                ->get();

            foreach ($paidBookings as $booking) {
                $seat = $trip->tripSeats()->where('id', $booking->seat_id)->first();
                if (! $seat || $seat->status !== 'paid' || (int) $seat->booking_id !== (int) $booking->id) {
                    $errors[] = "booking {$booking->booking_reference}: seat not paid/linked";
                }
                if (! $booking->wallet_transaction_id) {
                    $errors[] = "booking {$booking->booking_reference}: missing wallet_transaction_id";
                }
            }
        }

        return $errors;
    }

    /** @return list<string> */
    public function verifyWallets(Collection $agencies): array
    {
        $errors = [];

        foreach ($agencies as $agency) {
            /** @var Agency $agency */
            $ledger = WalletTransaction::query()
                ->where('agency_id', $agency->id)
                ->where('status', 'completed')
                ->get();

            $sum = 0.0;
            foreach ($ledger as $tx) {
                $sum += $tx->type === 'credit' ? (float) $tx->amount : -1 * (float) $tx->amount;
            }

            $balance = round((float) $agency->fresh()->wallet_balance, 2);
            $sum = round($sum, 2);
            if (abs($balance - $sum) > 0.01) {
                $errors[] = "agency {$agency->email}: balance {$balance} != ledger {$sum}";
            }

            // balance_after chain sanity on last tx
            $last = $ledger->sortBy('id')->last();
            if ($last && abs((float) $last->balance_after - $balance) > 0.01) {
                $errors[] = "agency {$agency->email}: last balance_after mismatch";
            }
        }

        return $errors;
    }

    /** @return list<string> */
    public function verifyGlobal(): array
    {
        $errors = [];

        $orphanPaidSeats = DB::table('trip_seats')
            ->where('status', 'paid')
            ->whereNull('booking_id')
            ->count();
        if ($orphanPaidSeats > 0) {
            $errors[] = "orphan paid seats: {$orphanPaidSeats}";
        }

        $paidWithoutSeat = Booking::query()
            ->whereIn('status', ['confirmed', 'completed'])
            ->where('payment_status', 'completed')
            ->whereDoesntHave('tripSeat')
            ->count();
        // tripSeat relation may not exist — check seat_id
        $paidMissingSeatRow = Booking::query()
            ->whereIn('status', ['confirmed', 'completed'])
            ->where('payment_status', 'completed')
            ->whereNotNull('seat_id')
            ->whereNotExists(function ($q) {
                $q->select(DB::raw(1))
                    ->from('trip_seats')
                    ->whereColumn('trip_seats.id', 'bookings.seat_id')
                    ->where('trip_seats.status', 'paid');
            })
            ->count();
        if ($paidMissingSeatRow > 0) {
            $errors[] = "paid bookings without paid seat: {$paidMissingSeatRow}";
        }

        return $errors;
    }
}

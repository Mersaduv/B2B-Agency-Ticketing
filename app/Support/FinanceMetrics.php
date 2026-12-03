<?php

namespace App\Support;

use App\Models\Agency;
use App\Models\Booking;
use App\Models\TripSeat;
use App\Models\WalletTransaction;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Single source of truth for booking/wallet/settlement money metrics.
 */
class FinanceMetrics
{
    public static function paidScope(Builder $query): Builder
    {
        $table = $query->getModel()->getTable();

        return $query
            ->where("{$table}.payment_status", 'completed')
            ->whereIn("{$table}.status", ['confirmed', 'completed']);
    }

    public static function refundScope(Builder $query): Builder
    {
        $table = $query->getModel()->getTable();

        return $query
            ->where("{$table}.status", 'cancelled')
            ->whereIn("{$table}.payment_status", ['completed', 'refunded'])
            ->where("{$table}.refund_amount", '>', 0);
    }

    public static function companyBookings(int $companyId): Builder
    {
        // Prefer indexed operator_id. Avoid correlated orWhereHas on hot paths.
        return Booking::query()->where('bookings.operator_id', $companyId);
    }

    /**
     * Build a continuous daily series (zeros filled) from a booking base query.
     *
     * @return list<array{date: string, amount: float, tickets: int, commission: float}>
     */
    public static function dailySeries(Builder $base, string $from, string $to, string $dateColumn = 'booking_date'): array
    {
        $table = $base->getModel()->getTable();
        $qualifiedDate = str_contains($dateColumn, '.') ? $dateColumn : "{$table}.{$dateColumn}";

        $paid = self::paidScope(clone $base)
            ->whereDate($qualifiedDate, '>=', $from)
            ->whereDate($qualifiedDate, '<=', $to);

        $rows = (clone $paid)
            ->selectRaw("DATE({$qualifiedDate}) as d")
            ->selectRaw("COUNT(*) as tickets")
            ->selectRaw("COALESCE(SUM({$table}.final_amount), 0) as amount")
            ->selectRaw("COALESCE(SUM({$table}.agency_commission), 0) as commission")
            ->selectRaw("COALESCE(SUM({$table}.company_commission), 0) as company_share")
            ->groupBy('d')
            ->get()
            ->keyBy(fn ($row) => (string) $row->d);

        $series = [];
        $cursor = \Carbon\Carbon::parse($from)->startOfDay();
        $end = \Carbon\Carbon::parse($to)->startOfDay();

        while ($cursor->lte($end)) {
            $key = $cursor->toDateString();
            $row = $rows->get($key);
            $tickets = (int) ($row->tickets ?? 0);
            $series[] = [
                'date' => $key,
                'amount' => (float) ($row->amount ?? 0),
                'tickets' => $tickets,
                'count' => $tickets,
                'commission' => (float) ($row->commission ?? 0),
                'company_share' => (float) ($row->company_share ?? 0),
            ];
            $cursor->addDay();
        }

        return $series;
    }

    public static function agencyBookings(int $agencyId): Builder
    {
        return Booking::query()->where('bookings.agency_id', $agencyId);
    }

    public static function summarize(Builder $base): array
    {
        $table = $base->getModel()->getTable();
        $paid = self::paidScope(clone $base);
        $refunds = self::refundScope(clone $base);

        $gross = (float) (clone $paid)->sum("{$table}.final_amount");
        $agencyCommission = (float) (clone $paid)->sum("{$table}.agency_commission");
        $companyShare = (float) (clone $paid)->sum("{$table}.company_commission");
        $refundAmount = (float) (clone $refunds)->sum("{$table}.refund_amount");
        $cancellationFees = (float) (clone $refunds)->sum("{$table}.cancellation_fee");

        return [
            'tickets' => (int) (clone $paid)->count(),
            'pending_tickets' => (int) (clone $base)->where("{$table}.status", 'pending')->count(),
            'cancelled_tickets' => (int) (clone $base)->where("{$table}.status", 'cancelled')->count(),
            'gross_revenue' => $gross,
            'agency_commission' => $agencyCommission,
            'company_share' => $companyShare > 0 ? $companyShare : round($gross - $agencyCommission, 2),
            'refund_amount' => $refundAmount,
            'cancellation_fees' => $cancellationFees,
            // Transport economic net for the set: share of live tickets + fees retained on cancels
            'transport_net' => round(
                ($companyShare > 0 ? $companyShare : ($gross - $agencyCommission)) + $cancellationFees,
                2
            ),
            // Settlement-style net (gross - commission - refunds)
            'settlement_net' => round($gross - $agencyCommission - $refundAmount, 2),
        ];
    }

    public static function agencyPerformance(int $companyId, string $from, string $to): array
    {
        return TransportDbRoutines::agencyPerformance($companyId, $from, $to);
    }

    /**
     * Agency-scoped money summary via MySQL procedure (single round-trip).
     */
    public static function summarizeAgency(int $agencyId, ?string $from = null, ?string $to = null): array
    {
        return MetricsDbRoutines::agencyBookingSummary($agencyId, $from, $to);
    }

    /**
     * Platform-wide money summary via MySQL procedure.
     */
    public static function summarizePlatform(?string $from = null, ?string $to = null): array
    {
        return MetricsDbRoutines::platformBookingSummary($from, $to);
    }

    /**
     * Company-scoped money summary via MySQL procedure (single round-trip).
     */
    public static function summarizeCompany(int $companyId, ?string $from = null, ?string $to = null): array
    {
        return TransportDbRoutines::bookingSummary($companyId, $from, $to);
    }

    public static function walletReconciliation(Agency $agency): array
    {
        $batch = self::walletReconciliationBatch([$agency->id], [
            $agency->id => (float) $agency->wallet_balance,
        ]);

        return $batch[$agency->id] ?? self::emptyWalletReconciliation((float) $agency->wallet_balance);
    }

    /**
     * Batch wallet/booking reconciliation metrics keyed by agency_id (GROUP BY).
     *
     * @param  array<int>  $agencyIds
     * @param  array<int, float>  $balances  Optional wallet_balance map; missing ids default to 0
     * @return array<int, array>
     */
    public static function walletReconciliationBatch(array $agencyIds, array $balances = []): array
    {
        $agencyIds = array_values(array_unique(array_map('intval', $agencyIds)));
        if ($agencyIds === []) {
            return [];
        }

        $walletAgg = WalletTransaction::query()
            ->whereIn('agency_id', $agencyIds)
            ->where('status', 'completed')
            ->selectRaw("agency_id,
                SUM(CASE WHEN type = 'credit' THEN amount ELSE 0 END) as credits,
                SUM(CASE WHEN type = 'debit' THEN amount ELSE 0 END) as debits")
            ->groupBy('agency_id')
            ->get()
            ->keyBy('agency_id');

        $ticketDebits = WalletTransaction::query()
            ->whereIn('agency_id', $agencyIds)
            ->where('type', 'debit')
            ->where('status', 'completed')
            ->where(function ($q) {
                $q->whereNotNull('metadata->booking_id')
                    ->orWhere('description', 'like', '%Booking payment%')
                    ->orWhere('description', 'like', '%PNR:%');
            })
            ->selectRaw('agency_id, SUM(amount) as ticket_debits')
            ->groupBy('agency_id')
            ->pluck('ticket_debits', 'agency_id');

        $refundCredits = WalletTransaction::query()
            ->whereIn('agency_id', $agencyIds)
            ->where('type', 'credit')
            ->where('status', 'completed')
            ->where(function ($q) {
                $q->where('description', 'like', 'Refund%')
                    ->orWhere('description', 'like', '%استرداد%')
                    ->orWhere('metadata->refund', true)
                    ->orWhere('metadata->refund', 1)
                    ->orWhere('metadata->refund', 'true');
            })
            ->selectRaw('agency_id, SUM(amount) as refund_credits')
            ->groupBy('agency_id')
            ->pluck('refund_credits', 'agency_id');

        $bookingAgg = Booking::query()
            ->whereIn('agency_id', $agencyIds)
            ->selectRaw("agency_id,
                SUM(CASE WHEN payment_status = 'completed' AND status IN ('confirmed','completed') THEN final_amount ELSE 0 END) as paid_tickets,
                SUM(CASE WHEN payment_status = 'completed' AND status IN ('confirmed','completed') THEN agency_commission ELSE 0 END) as commission_earned,
                SUM(CASE WHEN status = 'cancelled' AND payment_status IN ('completed','refunded') AND refund_amount > 0 THEN refund_amount ELSE 0 END) as refunds,
                SUM(CASE WHEN status = 'pending' THEN final_amount ELSE 0 END) as pending_amount,
                SUM(CASE WHEN wallet_transaction_id IS NOT NULL AND (
                    (payment_status = 'completed' AND status IN ('confirmed','completed'))
                    OR (payment_status = 'refunded' AND status = 'cancelled')
                ) THEN 1 ELSE 0 END) as linked_payments")
            ->groupBy('agency_id')
            ->get()
            ->keyBy('agency_id');

        $holdsAgg = TripSeat::query()
            ->whereIn('held_by_agency_id', $agencyIds)
            ->where('status', 'hold')
            ->whereNull('booking_id')
            ->selectRaw('held_by_agency_id as agency_id, COUNT(*) as open_holds')
            ->groupBy('held_by_agency_id')
            ->get()
            ->keyBy('agency_id');

        $out = [];
        foreach ($agencyIds as $id) {
            $wallet = $walletAgg->get($id);
            $booking = $bookingAgg->get($id);
            $holds = $holdsAgg->get($id);

            $credits = (float) ($wallet->credits ?? 0);
            $debits = (float) ($wallet->debits ?? 0);
            $ledger = round($credits - $debits, 2);
            $balance = (float) ($balances[$id] ?? 0);
            $paidTickets = (float) ($booking->paid_tickets ?? 0);
            $refunds = (float) ($booking->refunds ?? 0);
            $debitBookingSum = (float) ($ticketDebits[$id] ?? 0);
            $creditRefundSum = (float) ($refundCredits[$id] ?? 0);

            $out[$id] = [
                'wallet_balance' => $balance,
                'ledger_balance' => $ledger,
                'wallet_gap' => round($balance - $ledger, 2),
                'credits' => $credits,
                'debits' => $debits,
                'paid_tickets' => $paidTickets,
                'commission_earned' => (float) ($booking->commission_earned ?? 0),
                'refunds' => $refunds,
                'pending_amount' => (float) ($booking->pending_amount ?? 0),
                'open_holds' => (int) ($holds->open_holds ?? 0),
                'linked_payments' => (int) ($booking->linked_payments ?? 0),
                'sales_wallet_match' => [
                    'ticket_debits' => $debitBookingSum,
                    'ticket_gross' => $paidTickets,
                    'debit_gap' => round($debitBookingSum - $paidTickets, 2),
                    'refund_credits' => $creditRefundSum,
                    'refund_gap' => round($creditRefundSum - $refunds, 2),
                ],
            ];
        }

        return $out;
    }

    private static function emptyWalletReconciliation(float $balance = 0): array
    {
        return [
            'wallet_balance' => $balance,
            'ledger_balance' => 0.0,
            'wallet_gap' => round($balance, 2),
            'credits' => 0.0,
            'debits' => 0.0,
            'paid_tickets' => 0.0,
            'commission_earned' => 0.0,
            'refunds' => 0.0,
            'pending_amount' => 0.0,
            'open_holds' => 0,
            'linked_payments' => 0,
            'sales_wallet_match' => [
                'ticket_debits' => 0.0,
                'ticket_gross' => 0.0,
                'debit_gap' => 0.0,
                'refund_credits' => 0.0,
                'refund_gap' => 0.0,
            ],
        ];
    }
}

<?php

namespace App\Support;

use App\Models\Agency;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Thin caller for Transport MySQL FUNCTIONS / PROCEDURES.
 * Keeps panel controllers free of duplicated multi-query money math.
 */
final class TransportDbRoutines
{
    /**
     * @return array{
     *   tickets:int,pending_tickets:int,cancelled_tickets:int,
     *   gross_revenue:float,agency_commission:float,company_share:float,
     *   refund_amount:float,cancellation_fees:float,
     *   transport_net:float,settlement_net:float
     * }
     */
    public static function bookingSummary(int $companyId, ?string $from = null, ?string $to = null): array
    {
        $row = self::callOne('sp_transport_booking_summary', [$companyId, $from, $to]);

        $gross = (float) ($row->gross_revenue ?? 0);
        $agencyCommission = (float) ($row->agency_commission ?? 0);
        $companyShare = (float) ($row->company_share ?? 0);
        $companyShare = $companyShare > 0 ? $companyShare : round($gross - $agencyCommission, 2);
        $refundAmount = (float) ($row->refund_amount ?? 0);
        $cancellationFees = (float) ($row->cancellation_fees ?? 0);

        return [
            'tickets' => (int) ($row->tickets ?? 0),
            'pending_tickets' => (int) ($row->pending_tickets ?? 0),
            'cancelled_tickets' => (int) ($row->cancelled_tickets ?? 0),
            'gross_revenue' => $gross,
            'agency_commission' => $agencyCommission,
            'company_share' => $companyShare,
            'refund_amount' => $refundAmount,
            'cancellation_fees' => $cancellationFees,
            'transport_net' => round($companyShare + $cancellationFees, 2),
            'settlement_net' => round($gross - $agencyCommission - $refundAmount, 2),
        ];
    }

    /**
     * Continuous daily series (zeros filled) using sp_transport_daily_revenue.
     *
     * @return list<array{date:string,amount:float,tickets:int,count:int,commission:float,company_share:float}>
     */
    public static function dailyRevenue(int $companyId, string $from, string $to): array
    {
        $rows = collect(self::callMany('sp_transport_daily_revenue', [$companyId, $from, $to]))
            ->keyBy(fn ($row) => (string) $row->d);

        $series = [];
        $cursor = Carbon::parse($from)->startOfDay();
        $end = Carbon::parse($to)->startOfDay();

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

    /**
     * @return list<array<string,mixed>>
     */
    public static function agencyPerformance(int $companyId, string $from, string $to): array
    {
        $rows = self::callMany('sp_transport_agency_performance', [$companyId, $from, $to]);
        $agencies = Agency::query()
            ->whereIn('id', collect($rows)->pluck('agency_id')->filter()->all())
            ->get(['id', 'name', 'phone', 'email'])
            ->keyBy('id');

        return collect($rows)->map(function ($row) use ($agencies) {
            $agency = $agencies->get($row->agency_id);
            $tickets = (int) $row->tickets;
            $cancelled = (int) $row->cancelled;

            return [
                'id' => $row->agency_id,
                'name' => $agency?->name ?? '—',
                'phone' => $agency?->phone,
                'email' => $agency?->email,
                'tickets' => $tickets,
                'cancelled' => $cancelled,
                'pending' => (int) $row->pending,
                'cancel_rate' => $tickets > 0 ? round(($cancelled / $tickets) * 100, 1) : 0,
                'revenue' => (float) $row->revenue,
                'commission' => (float) $row->commission,
                'refunds' => (float) $row->refunds,
                'cancellation_fees' => (float) $row->cancellation_fees,
            ];
        })->all();
    }

    /**
     * @return array<string,int> status => count
     */
    public static function upcomingSeatStatusCounts(int $companyId, ?string $from = null): array
    {
        $from = $from ?: today()->toDateString();
        $rows = self::callMany('sp_transport_upcoming_seat_status', [$companyId, $from]);

        return collect($rows)->mapWithKeys(
            fn ($row) => [(string) $row->status => (int) $row->c]
        )->all();
    }

    public static function occupancyPct(?int $total, ?int $available): float
    {
        $value = DB::selectOne('SELECT fn_trip_occupancy_pct(?, ?) AS pct', [
            (int) ($total ?? 0),
            (int) ($available ?? 0),
        ]);

        return (float) ($value->pct ?? 0);
    }

    private static function callOne(string $procedure, array $bindings): object
    {
        $placeholders = implode(', ', array_fill(0, count($bindings), '?'));
        $rows = DB::select("CALL {$procedure}({$placeholders})", $bindings);

        return $rows[0] ?? (object) [];
    }

    /**
     * @return list<object>
     */
    private static function callMany(string $procedure, array $bindings): array
    {
        $placeholders = implode(', ', array_fill(0, count($bindings), '?'));

        return DB::select("CALL {$procedure}({$placeholders})", $bindings);
    }
}

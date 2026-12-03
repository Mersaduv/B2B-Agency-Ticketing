<?php

namespace App\Support;

use App\Models\Agency;
use App\Models\Company;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Admin / Agency MySQL PROCEDURE callers (platform + agency scopes).
 * Complements TransportDbRoutines (operator-scoped).
 */
final class MetricsDbRoutines
{
    /**
     * @return array<string, float|int>
     */
    public static function platformBookingSummary(?string $from = null, ?string $to = null): array
    {
        return self::normalizeSummary(self::callOne('sp_platform_booking_summary', [$from, $to]));
    }

    /**
     * @return array<string, float|int>
     */
    public static function agencyBookingSummary(int $agencyId, ?string $from = null, ?string $to = null): array
    {
        return self::normalizeSummary(self::callOne('sp_agency_booking_summary', [$agencyId, $from, $to]));
    }

    /**
     * @return list<array{date:string,amount:float,tickets:int,count:int,commission:float,company_share:float}>
     */
    public static function platformDailyRevenue(string $from, string $to): array
    {
        return self::fillDailySeries(
            self::callMany('sp_platform_daily_revenue', [$from, $to]),
            $from,
            $to
        );
    }

    /**
     * @return list<array{date:string,amount:float,tickets:int,count:int,commission:float,company_share:float}>
     */
    public static function agencyDailyRevenue(int $agencyId, string $from, string $to): array
    {
        return self::fillDailySeries(
            self::callMany('sp_agency_daily_revenue', [$agencyId, $from, $to]),
            $from,
            $to
        );
    }

    /**
     * @return list<array{id:mixed,name:string,city:?string,tickets:int,revenue:float,commission:float}>
     */
    public static function platformTopAgencies(string $from, string $to, int $limit = 8): array
    {
        $rows = self::callMany('sp_platform_top_agencies', [$from, $to, $limit]);
        $agencies = Agency::query()
            ->whereIn('id', collect($rows)->pluck('agency_id')->filter()->all())
            ->get(['id', 'name', 'city'])
            ->keyBy('id');

        return collect($rows)->map(function ($row) use ($agencies) {
            $agency = $agencies->get($row->agency_id);

            return [
                'id' => $row->agency_id,
                'name' => $agency?->name ?? '—',
                'city' => $agency?->city ?? '—',
                'tickets' => (int) $row->tickets,
                'bookings_count' => (int) $row->tickets,
                'revenue' => (float) $row->revenue,
                'commission' => (float) ($row->commission ?? 0),
            ];
        })->all();
    }

    /**
     * @return list<array{id:mixed,name:string,tickets:int,revenue:float}>
     */
    public static function platformTopCompanies(string $from, string $to, int $limit = 8): array
    {
        $rows = self::callMany('sp_platform_top_companies', [$from, $to, $limit]);
        $companies = Company::query()
            ->whereIn('id', collect($rows)->pluck('company_id')->filter()->all())
            ->pluck('name', 'id');

        return collect($rows)->map(fn ($row) => [
            'id' => $row->company_id,
            'name' => $companies->get($row->company_id) ?? '—',
            'tickets' => (int) $row->tickets,
            'revenue' => (float) $row->revenue,
        ])->all();
    }

    /**
     * @return array<string,int>
     */
    public static function platformBookingStatusCounts(?string $from = null, ?string $to = null): array
    {
        return collect(self::callMany('sp_platform_booking_status_counts', [$from, $to]))
            ->mapWithKeys(fn ($row) => [(string) $row->status => (int) $row->c])
            ->all();
    }

    /**
     * @return array<string,int>
     */
    public static function agencyBookingStatusCounts(int $agencyId, ?string $from = null, ?string $to = null): array
    {
        return collect(self::callMany('sp_agency_booking_status_counts', [$agencyId, $from, $to]))
            ->mapWithKeys(fn ($row) => [(string) $row->status => (int) $row->c])
            ->all();
    }

    /**
     * @return list<object>
     */
    public static function unsettledByOperator(): array
    {
        return self::callMany('sp_admin_unsettled_by_operator', []);
    }

    /**
     * @return array<string, float|int>
     */
    private static function normalizeSummary(object $row): array
    {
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
            'confirmed_tickets' => (int) ($row->confirmed_tickets ?? 0),
            'completed_tickets' => (int) ($row->completed_tickets ?? 0),
            'total_bookings' => (int) ($row->total_bookings ?? 0),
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
     * @param  list<object>  $rows
     * @return list<array{date:string,amount:float,tickets:int,count:int,commission:float,company_share:float}>
     */
    private static function fillDailySeries(array $rows, string $from, string $to): array
    {
        $keyed = collect($rows)->keyBy(fn ($row) => (string) $row->d);
        $series = [];
        $cursor = Carbon::parse($from)->startOfDay();
        $end = Carbon::parse($to)->startOfDay();

        while ($cursor->lte($end)) {
            $key = $cursor->toDateString();
            $row = $keyed->get($key);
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

    private static function callOne(string $procedure, array $bindings): object
    {
        $rows = self::callMany($procedure, $bindings);

        return $rows[0] ?? (object) [];
    }

    /**
     * @return list<object>
     */
    private static function callMany(string $procedure, array $bindings): array
    {
        $placeholders = $bindings === []
            ? ''
            : implode(', ', array_fill(0, count($bindings), '?'));

        return DB::select("CALL {$procedure}({$placeholders})", $bindings);
    }
}

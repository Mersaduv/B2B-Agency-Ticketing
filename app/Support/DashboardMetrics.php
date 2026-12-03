<?php

namespace App\Support;

use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

class DashboardMetrics
{
    public static function paid(Builder $query): Builder
    {
        return $query
            ->where('bookings.payment_status', 'completed')
            ->whereIn('bookings.status', ['confirmed', 'completed']);
    }

    public static function dayKeys(int $days = 14): array
    {
        $keys = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $keys[] = today()->subDays($i)->toDateString();
        }

        return $keys;
    }

    public static function fillDaily(array $days, Collection $rows, string $dateColumn = 'day'): array
    {
        $map = $rows->keyBy(function ($row) use ($dateColumn) {
            $value = $row->{$dateColumn} ?? null;
            if ($value instanceof Carbon) {
                return $value->toDateString();
            }

            return $value ? Carbon::parse($value)->toDateString() : null;
        });

        return array_map(function (string $day) use ($map) {
            $row = $map->get($day);

            return [
                'date' => $day,
                'amount' => round((float) ($row->amount ?? 0), 2),
                'count' => (int) ($row->tickets ?? $row->count ?? 0),
            ];
        }, $days);
    }

    public static function pie(array $labelMap, $counts): array
    {
        $items = [];
        foreach ($labelMap as $key => $label) {
            $value = $counts instanceof Collection
                ? $counts->get($key, 0)
                : ($counts[$key] ?? 0);

            $items[] = [
                'key' => (string) $key,
                'name' => $label,
                'value' => (int) $value,
            ];
        }

        return $items;
    }
}

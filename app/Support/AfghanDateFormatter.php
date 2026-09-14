<?php

namespace App\Support;

use Carbon\Carbon;

class AfghanDateFormatter
{
    private const AFGHAN_MONTHS = [
        'حمل', 'ثور', 'جوزا', 'سرطان', 'اسد', 'سنبله',
        'میزان', 'عقرب', 'قوس', 'جدی', 'دلو', 'حوت',
    ];

    public static function formatDate(mixed $date): string
    {
        if (empty($date)) {
            return '—';
        }

        try {
            $carbon = self::parseDate($date);
            if (! $carbon) {
                return is_string($date) ? $date : '—';
            }

            $parts = self::getAfghanDateParts($carbon);
            if (! $parts['year'] || ! $parts['month'] || ! $parts['day']) {
                return '—';
            }

            $monthName = self::AFGHAN_MONTHS[$parts['month'] - 1] ?? '';

            return "{$parts['day']} {$monthName} {$parts['year']}";
        } catch (\Throwable) {
            return is_string($date) ? $date : '—';
        }
    }

    public static function formatDateTime(mixed $date): string
    {
        if (empty($date)) {
            return '—';
        }

        try {
            $carbon = self::parseDateTime($date);
            if (! $carbon) {
                return is_string($date) ? $date : '—';
            }

            $parts = self::getAfghanDateParts($carbon);
            if (! $parts['year'] || ! $parts['month'] || ! $parts['day']) {
                return '—';
            }

            $monthName = self::AFGHAN_MONTHS[$parts['month'] - 1] ?? '';
            $time = $carbon->setTimezone('Asia/Kabul')->format('H:i');

            return "{$parts['day']} {$monthName} {$parts['year']} ساعت {$time}";
        } catch (\Throwable) {
            return is_string($date) ? $date : '—';
        }
    }

    public static function formatTime(mixed $time): string
    {
        if (empty($time)) {
            return '—';
        }

        $timeString = trim((string) $time);

        if (preg_match('/^\d{1,2}:\d{2}(:\d{2})?$/', $timeString)) {
            return substr($timeString, 0, 5);
        }

        try {
            $carbon = Carbon::parse($timeString)->setTimezone('Asia/Kabul');

            return $carbon->format('H:i');
        } catch (\Throwable) {
            return $timeString ?: '—';
        }
    }

    public static function formatCurrency(mixed $amount): string
    {
        if ($amount === null || $amount === '') {
            return '0 افغانی';
        }

        $value = (float) $amount;

        return number_format($value, 0, '.', ',') . ' افغانی';
    }

    private static function parseDate(mixed $date): ?Carbon
    {
        if ($date instanceof Carbon) {
            return $date->copy()->setTimezone('Asia/Kabul')->startOfDay()->addHours(12);
        }

        if (is_string($date) && preg_match('/^\d{4}-\d{2}-\d{2}$/', trim($date))) {
            return Carbon::parse(trim($date) . ' 12:00:00', 'Asia/Kabul');
        }

        try {
            return Carbon::parse($date)->setTimezone('Asia/Kabul');
        } catch (\Throwable) {
            return null;
        }
    }

    private static function parseDateTime(mixed $date): ?Carbon
    {
        if ($date instanceof Carbon) {
            return $date->copy()->setTimezone('Asia/Kabul');
        }

        if (is_string($date)) {
            $trimmed = trim($date);

            if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $trimmed)) {
                return Carbon::parse($trimmed . ' 12:00:00', 'Asia/Kabul');
            }

            if (preg_match('/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/', $trimmed)) {
                $normalized = str_replace(' ', 'T', $trimmed);

                return Carbon::parse($normalized, 'Asia/Kabul');
            }
        }

        try {
            return Carbon::parse($date)->setTimezone('Asia/Kabul');
        } catch (\Throwable) {
            return null;
        }
    }

    /**
     * @return array{year: int, month: int, day: int}
     */
    private static function getAfghanDateParts(Carbon $date): array
    {
        $formatter = new \IntlDateFormatter(
            'fa-AF-u-ca-persian',
            \IntlDateFormatter::NONE,
            \IntlDateFormatter::NONE,
            'Asia/Kabul',
            \IntlDateFormatter::TRADITIONAL,
            'y M d'
        );

        $formatted = $formatter->format($date);
        $formatted = self::convertPersianDigitsToEnglish((string) $formatted);
        $parts = preg_split('/\s+/', trim($formatted)) ?: [];

        return [
            'year' => isset($parts[0]) ? (int) $parts[0] : 0,
            'month' => isset($parts[1]) ? (int) $parts[1] : 0,
            'day' => isset($parts[2]) ? (int) $parts[2] : 0,
        ];
    }

    private static function convertPersianDigitsToEnglish(string $value): string
    {
        $persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
        $englishDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

        return str_replace($persianDigits, $englishDigits, $value);
    }
}

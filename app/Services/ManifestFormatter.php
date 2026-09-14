<?php

namespace App\Services;

use App\Models\Driver;
use App\Models\Trip;
use Carbon\Carbon;

class ManifestFormatter
{
    public static function sanitizePassengerName(?string $name): string
    {
        if (!$name) {
            return '';
        }

        $cleaned = preg_replace([
            '/\s*-\s*مسافر\s*\d+/u',
            '/\s*-\s*Passenger\s*\d+/iu'
        ], '', $name);

        return trim((string) $cleaned);
    }

    public static function formatPassengerSeatType(?string $type): ?string
    {
        if (!$type) {
            return null;
        }

        $normalized = strtolower(trim((string) $type));

        if (in_array($normalized, ['standard', 'normal', 'regular', 'premium'], true)) {
            return null;
        }

        if ($normalized === 'vip') {
            return 'VIP';
        }

        return trim((string) $type);
    }

    public static function buildPassengerEntriesForBooking($booking): array
    {
        $entries = collect();
        $metadata = $booking->booking_metadata ?? [];
        $seatDetails = collect($metadata['seat_details'] ?? [])
            ->filter(fn($detail) => is_array($detail))
            ->values();

        $addEntry = function (?string $name, ?string $type, string $role) use (&$entries) {
            $cleanName = static::sanitizePassengerName($name);
            if ($cleanName === '') {
                return;
            }

            $entries->push([
                'name' => $cleanName,
                'type_label' => static::formatPassengerSeatType($type),
                'role' => $role,
            ]);
        };

        if ($seatDetails->isNotEmpty()) {
            $supervisorDetail = $seatDetails->first(function ($detail) {
                return ($detail['is_supervisor'] ?? false) === true;
            });

            if ($supervisorDetail) {
                $addEntry(
                    $supervisorDetail['passenger_name'] ?? $booking->passenger_name,
                    $supervisorDetail['type'] ?? null,
                    'supervisor'
                );
            } else {
                $firstDetail = $seatDetails->first();
                $addEntry(
                    $booking->passenger_name,
                    $firstDetail['type'] ?? null,
                    'supervisor'
                );
            }

            $seatDetails
                ->filter(function ($detail) {
                    return ($detail['is_supervisor'] ?? false) === false;
                })
                ->each(function ($detail) use ($addEntry) {
                    $addEntry(
                        $detail['passenger_name'] ?? null,
                        $detail['type'] ?? null,
                        'companion'
                    );
                });
        }

        if ($entries->isEmpty()) {
            $addEntry($booking->passenger_name, null, 'supervisor');
        }

        if (
            !empty($metadata['companion_passengers'])
            && is_array($metadata['companion_passengers'])
        ) {
            foreach ($metadata['companion_passengers'] as $companion) {
                $addEntry(
                    $companion['full_name'] ?? $companion['name'] ?? null,
                    $companion['seat_type'] ?? $companion['type'] ?? null,
                    'companion'
                );
            }
        }

        $unique = [];
        $result = [];

        foreach ($entries as $entry) {
            if (empty($entry['name'])) {
                continue;
            }

            $key = strtolower($entry['name'] . '|' . ($entry['type_label'] ?? '') . '|' . $entry['role']);

            if (!isset($unique[$key])) {
                $unique[$key] = true;
                $result[] = [
                    'name' => $entry['name'],
                    'type_label' => $entry['type_label'],
                    'role' => $entry['role'],
                ];
            }
        }

        if (empty($result)) {
            $result[] = [
                'name' => static::sanitizePassengerName($booking->passenger_name) ?: 'نامشخص',
                'type_label' => null,
                'role' => 'supervisor',
            ];
        }

        return $result;
    }

    public static function resolveSeatNumbersForBooking($booking): array
    {
        $seatNumbers = [];

        $metadata = $booking->booking_metadata ?? [];
        $seatDetails = collect($metadata['seat_details'] ?? [])
            ->filter(function ($detail) {
                return $detail && (isset($detail['seat_number']) || isset($detail['seat_no']) || isset($detail['seat_display']) || isset($detail['seat_numbers']));
            })
            ->values();

        if ($seatDetails->isNotEmpty()) {
            $supervisorSeats = $seatDetails
                ->firstWhere(function ($detail) {
                    return ($detail['is_supervisor'] ?? false) === true;
                });

            $companionSeats = $seatDetails
                ->filter(function ($detail) {
                    return ($detail['is_supervisor'] ?? false) === false;
                })
                ->values();

            if ($supervisorSeats) {
                $seatNumbers = array_merge($seatNumbers, static::extractSeatNumbers($supervisorSeats));
            }

            if ($companionSeats->isNotEmpty()) {
                foreach ($companionSeats as $detail) {
                    $seatNumbers = array_merge($seatNumbers, static::extractSeatNumbers($detail));
                }
            } else {
                foreach ($seatDetails as $detail) {
                    $seatNumbers = array_merge($seatNumbers, static::extractSeatNumbers($detail));
                }
            }
        }

        if (
            empty($seatNumbers)
            && !empty($metadata['companion_passengers'])
            && is_array($metadata['companion_passengers'])
        ) {
            foreach ($metadata['companion_passengers'] as $companion) {
                $seatNumbers = array_merge($seatNumbers, static::extractSeatNumbers($companion));
            }
        }

        if (
            empty($seatNumbers)
            && $booking->group_booking_id
            && $booking->group_size > 1
        ) {
            $groupSeatNumbers = \App\Models\Booking::where('group_booking_id', $booking->group_booking_id)
                ->where('trip_id', $booking->trip_id)
                ->with(['tripSeat', 'seat'])
                ->get()
                ->map(function ($gb) {
                    if ($gb->tripSeat) {
                        return $gb->tripSeat->seat_no;
                    } elseif ($gb->seat) {
                        return $gb->seat->seat_number ?? $gb->seat->seat_no;
                    }
                    return null;
                })
                ->filter()
                ->values()
                ->all();

            $seatNumbers = array_merge($seatNumbers, $groupSeatNumbers);
        }

        if (empty($seatNumbers) && !empty($booking->all_seats)) {
            $seatNumbers = is_array($booking->all_seats) ? $booking->all_seats : [$booking->all_seats];
        }

        if (empty($seatNumbers)) {
            $seatNumbers = array_filter([$booking->seat_display]);
        }

        return collect($seatNumbers)
            ->filter()
            ->map(function ($value) {
                return trim((string) $value);
            })
            ->unique()
            ->sort(function ($a, $b) {
                $aNum = (int) $a;
                $bNum = (int) $b;
                $aIsNumeric = (string) $aNum === $a;
                $bIsNumeric = (string) $bNum === $b;

                if ($aIsNumeric && $bIsNumeric) {
                    return $aNum <=> $bNum;
                }

                return strnatcmp($a, $b);
            })
            ->values()
            ->toArray();
    }

    protected static function extractSeatNumbers($source): array
    {
        if (!$source) {
            return [];
        }

        $numbers = [];

        if (is_array($source) || $source instanceof \ArrayAccess) {
            if (!empty($source['seat_number'])) {
                $numbers[] = $source['seat_number'];
            }

            if (!empty($source['seat_no'])) {
                $numbers[] = $source['seat_no'];
            }

            if (!empty($source['seat_display'])) {
                $numbers[] = $source['seat_display'];
            }

            if (!empty($source['seat_numbers']) && is_array($source['seat_numbers'])) {
                $numbers = array_merge($numbers, $source['seat_numbers']);
            }
        }

        if (is_object($source)) {
            if (!empty($source->seat_number)) {
                $numbers[] = $source->seat_number;
            }

            if (!empty($source->seat_no)) {
                $numbers[] = $source->seat_no;
            }

            if (!empty($source->seat_display)) {
                $numbers[] = $source->seat_display;
            }

            if (!empty($source->seat_numbers) && is_array($source->seat_numbers)) {
                $numbers = array_merge($numbers, $source->seat_numbers);
            }
        }

        return array_values(array_unique(array_map(function ($value) {
            return trim((string) $value);
        }, array_filter($numbers))));
    }

    public static function countPassengersForBooking($booking): int
    {
        return count(static::buildPassengerEntriesForBooking($booking));
    }

    public static function buildTripContext(Trip $trip): array
    {
        $trip->load([
            'route.originCity',
            'route.destinationCity',
            'vehicle',
            'company',
            'driver',
            'coDriver',
            'tripSeats',
            'bookings' => function ($query) {
                $query->with(['tripSeat', 'seat', 'agency'])
                    ->whereIn('status', ['pending', 'confirmed', 'completed', 'cancelled'])
                    ->orderBy('created_at', 'asc');
            }
        ]);

        $trip->bookings->transform(function ($booking) {
            if ($booking->tripSeat) {
                $booking->seat_display = $booking->tripSeat->seat_no;
            } elseif ($booking->seat) {
                $booking->seat_display = $booking->seat->seat_number ?? $booking->seat->seat_no ?? 'نامشخص';
            } else {
                $booking->seat_display = 'نامشخص';
            }

            $booking->all_seats = static::resolveSeatNumbersForBooking($booking);

            return $booking;
        });

        $stats = [
            'total' => $trip->bookings->count(),
            'confirmed' => $trip->bookings->where('status', 'confirmed')->count(),
            'pending' => $trip->bookings->where('status', 'pending')->count(),
            'cancelled' => $trip->bookings->where('status', 'cancelled')->count(),
            'revenue' => $trip->bookings
                ->where('status', 'confirmed')
                ->sum(fn($booking) => (float) ($booking->final_amount ?? 0)),
        ];

        $seatSummary = [
            'total_seats' => (int) ($trip->total_seats ?? 0),
            'occupied_seats' => max(0, (int) ($trip->total_seats ?? 0) - (int) ($trip->available_seats ?? 0)),
            'available_seats' => max(0, (int) ($trip->available_seats ?? 0)),
        ];

        $route = $trip->route;
        $originName = optional(optional($route)->originCity)->name ?? optional($route)->origin ?? 'نامشخص';
        $destinationName = optional(optional($route)->destinationCity)->name ?? optional($route)->destination ?? 'نامشخص';
        $vehicle = $trip->vehicle;
        $vehicleTypeName = optional(optional($vehicle)->type)->name
            ?? optional($vehicle)->bus_type
            ?? ($trip->bus_type ?? 'نامشخص');
        $vehicleNumber = $trip->bus_number
            ?? optional($vehicle)->bus_number
            ?? optional($vehicle)->plate_number
            ?? 'نامشخص';
        $driverName = static::resolveDriverName($trip);
        $generatedAt = Carbon::now();

        return [
            'trip' => $trip,
            'bookings' => $trip->bookings,
            'stats' => $stats,
            'seat_summary' => $seatSummary,
            'generated_at' => $generatedAt,
            'meta' => [
                'origin_name' => $originName,
                'destination_name' => $destinationName,
                'vehicle_type_name' => $vehicleTypeName,
                'vehicle_number' => $vehicleNumber,
                'driver_name' => $driverName,
                'generated_at_label' => static::formatPersianDateTime($generatedAt),
                'generated_at_raw' => $generatedAt ? $generatedAt->toISOString() : null,
                'departure_date_label' => static::formatPersianDate($trip->departure_date),
                'departure_date_raw' => $trip->departure_date,
                'departure_time_label' => static::formatPersianTime($trip->departure_date, $trip->departure_time),
                'departure_time_raw' => $trip->departure_time,
            ],
        ];
    }

    /**
     * Resolve driver display name from trip.driver_id, then vehicle.driver_ids JSON.
     */
    private static function resolveDriverName(Trip $trip): string
    {
        $candidates = [];

        if (! empty($trip->driver_name) && is_string($trip->driver_name)) {
            $candidates[] = trim($trip->driver_name);
        }

        if ($trip->driver?->name) {
            $candidates[] = trim((string) $trip->driver->name);
        }

        if ($trip->coDriver?->name) {
            $candidates[] = trim((string) $trip->coDriver->name);
        }

        $driverIds = collect($trip->vehicle?->driver_ids ?? [])
            ->filter()
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values();

        if ($driverIds->isNotEmpty()) {
            $names = Driver::whereIn('id', $driverIds->all())
                ->orderByRaw('FIELD(id, '.$driverIds->implode(',').')')
                ->pluck('name')
                ->filter()
                ->map(fn ($name) => trim((string) $name))
                ->values();

            foreach ($names as $name) {
                $candidates[] = $name;
            }
        }

        $candidates = array_values(array_unique(array_filter($candidates)));

        return $candidates[0] ?? 'نامشخص';
    }

    private static function formatPersianDateTime($dateTime): string
    {
        if (empty($dateTime)) {
            return 'نامشخص';
        }

        try {
            $carbon = Carbon::parse($dateTime)->setTimezone('Asia/Kabul');

            $formatter = new \IntlDateFormatter(
                'fa_AF@calendar=persian',
                \IntlDateFormatter::LONG,
                \IntlDateFormatter::NONE,
                'Asia/Kabul',
                \IntlDateFormatter::TRADITIONAL,
                'd MMMM y'
            );

            $datePart = $formatter->format($carbon);
            $timePart = $carbon->format('H:i');

            return static::convertPersianDigitsToEnglish(trim($datePart . ' ' . $timePart));
        } catch (\Throwable $e) {
            return (string) $dateTime;
        }
    }

    private static function formatPersianDate($date): string
    {
        if (empty($date)) {
            return 'نامشخص';
        }

        try {
            $carbon = Carbon::parse($date)->setTimezone('Asia/Kabul');

            $formatter = new \IntlDateFormatter(
                'fa_AF@calendar=persian',
                \IntlDateFormatter::LONG,
                \IntlDateFormatter::NONE,
                'Asia/Kabul',
                \IntlDateFormatter::TRADITIONAL,
                'd MMMM y'
            );

            $formatted = $formatter->format($carbon);

            return static::convertPersianDigitsToEnglish($formatted);
        } catch (\Throwable $e) {
            return (string) $date;
        }
    }

    private static function formatPersianTime($date, $time): string
    {
        if (empty($time) && empty($date)) {
            return 'نامشخص';
        }

        try {
            $timeString = trim((string) ($time ?? ''));

            if ($timeString !== '' && preg_match('/\d{4}-\d{2}-\d{2}/', $timeString)) {
                $carbon = Carbon::parse($timeString);
            } elseif (!empty($date)) {
                $carbon = Carbon::parse(trim($date . ' ' . ($timeString !== '' ? $timeString : '00:00:00')));
            } elseif ($timeString !== '') {
                $carbon = Carbon::parse($timeString);
            } else {
                return 'نامشخص';
            }

            return $carbon->format('H:i');
        } catch (\Throwable $e) {
            return (string) ($time ?? 'نامشخص');
        }
    }

    private static function convertPersianDigitsToEnglish(string $value): string
    {
        $persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
        $englishDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

        return str_replace($persianDigits, $englishDigits, $value);
    }
}



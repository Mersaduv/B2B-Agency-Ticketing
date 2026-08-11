<!DOCTYPE html>
<html lang="en" dir="ltr" xmlns="http://www.w3.org/1999/xhtml">
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        @charset "UTF-8";
        @page {
            size: A4;
            margin: 6mm;
        }

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'DejaVu Sans', 'Arial', sans-serif;
            direction: ltr;
            background: #fff;
            color: #333;
            font-size: 10px;
            line-height: 1.4;
            text-rendering: optimizeLegibility;
        }

        .wrapper {
            width: 100%;
        }

        h1 {
            font-size: 20px;
            margin: 0;
            text-align: left;
            color: #0f172a;
        }

        .section-title {
            font-size: 13px;
            font-weight: bold;
            margin: 16px 0 8px;
            color: #0f172a;
        }

        table {
            width: 100%;
            border-collapse: collapse;
        }

        th,
        td {
            border: 1px solid #cbd5e1;
            padding: 6px 8px;
            font-size: 10px;
            vertical-align: top;
            line-height: 1.6;
        }

        thead th {
            background: #e2e8f0;
            font-weight: bold;
            text-align: left;
        }

        .info-table th {
            width: 30%;
            text-align: left;
            background: #f8fafc;
            font-weight: bold;
        }

        .info-table td {
            text-align: left;
        }

        .summary-table th {
            text-align: left;
            background: #f1f5f9;
        }

        .summary-table td {
            text-align: left;
            font-weight: bold;
        }

        .passenger-table tbody tr:nth-child(even) {
            background: #f8fafc;
        }

        .badge {
            display: inline-block;
            padding: 2px 6px;
            border-radius: 4px;
            background: #e0f2fe;
            color: #1d4ed8;
            font-weight: bold;
            font-size: 9px;
            margin: 1px;
        }

        .passenger-entry {
            font-size: 10px;
            margin-bottom: 2px;
            line-height: 1.4;
        }

        .passenger-entry.supervisor {
            font-weight: bold;
        }

        .passenger-entry.companion {
            font-weight: normal;
        }

        .passenger-type {
            font-size: 9px;
            color: #64748b;
            margin-right: 4px;
            font-weight: normal;
        }

        .text-right {
            text-align: right;
        }

        .text-center {
            text-align: center;
        }

        .footer {
            margin-top: 18px;
            font-size: 9px;
            text-align: left;
            color: #64748b;
            border-top: 1px solid #cbd5e1;
            padding-top: 6px;
        }

        .no-border td {
            border: none;
        }

        .no-border th {
            border: none;
        }
    </style>
</head>
<body>
    @vite('resources/js/Transport/manifestPrint.js')
    @php
        $meta = $meta ?? [];
        $seatSummary = $seatSummary ?? ['total_seats' => 0, 'occupied_seats' => 0, 'available_seats' => 0];
        $stats = $stats ?? ['total' => 0, 'confirmed' => 0, 'pending' => 0, 'cancelled' => 0, 'revenue' => 0];
    @endphp

    <div class="wrapper"
         data-manifest-meta
         data-generated-at="{{ $meta['generated_at_raw'] ?? '' }}"
         data-departure-date="{{ $meta['departure_date_raw'] ?? '' }}"
         data-departure-time="{{ $meta['departure_time_raw'] ?? '' }}">
        <h1>Trip Manifest</h1>

        <table class="info-table" style="margin-top: 14px;">
            <tr>
                <th>Trip Code</th>
                <td>{{ $trip->trip_code ?? $trip->id }}</td>
                <th>Report Generated At</th>
                <td style="text-align: center;" dir="rtl" data-manifest-field="generated_at">{{ $meta['generated_at_label'] ?? 'Unknown' }}</td>
            </tr>
            <tr>
                <th>Transport Company</th>
                <td>{{ $trip->company->name ?? 'Unknown' }}</td>
                <th>Route</th>
                <td>{{ ($meta['origin_name'] ?? 'Unknown') . ' به ' . ($meta['destination_name'] ?? 'Unknown') }}</td>
            </tr>
            <tr dir="rtl">
                <th>Departure Date</th>
                <td style="text-align: center;" dir="rtl" data-manifest-field="departure_date">{{ $meta['departure_date_label'] ?? 'Unknown' }}</td>
                <th>Departure Time</th>
                <td style="text-align: center;" dir="rtl" data-manifest-field="departure_time">{{ $meta['departure_time_label'] ?? 'Unknown' }}</td>
            </tr>
            <tr>
                <th>Vehicle Type</th>
                <td>{{ $meta['vehicle_type_name'] ?? 'Unknown' }}</td>
                <th>Vehicle Number</th>
                <td>{{ $meta['vehicle_number'] ?? 'Unknown' }}</td>
            </tr>
            <tr>
                <th>Driver Name</th>
                <td>{{ $meta['driver_name'] ?? 'Unknown' }}</td>
                <th>Total Seats</th>
                <td>{{ $seatSummary['total_seats'] ?? 0 }}</td>
            </tr>
        </table>

        <table class="summary-table" style="margin-top: 12px;">
            <thead>
                <tr>
                    <th>Total Bookings</th>
                    <th>Confirmed</th>
                    <th>Pending</th>
                    <th>Cancelled</th>
                    <th>Occupied Seats</th>
                    <th>Available Seats</th>
                    <th>Confirmed Revenue (AFN)</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>{{ $stats['total'] ?? 0 }}</td>
                    <td>{{ $stats['confirmed'] ?? 0 }}</td>
                    <td>{{ $stats['pending'] ?? 0 }}</td>
                    <td>{{ $stats['cancelled'] ?? 0 }}</td>
                    <td>{{ $seatSummary['occupied_seats'] ?? 0 }}</td>
                    <td>{{ $seatSummary['available_seats'] ?? 0 }}</td>
                    <td>{{ number_format((float) ($stats['revenue'] ?? 0)) }}</td>
                </tr>
            </tbody>
        </table>

        <div class="section-title">Passenger List</div>

        @if(($bookings ?? collect())->count() === 0)
            <table>
                <tr class="no-border">
                    <td class="text-center" style="padding: 20px; font-size: 12px;">
                        No passengers have been registered for this trip.
                    </td>
                </tr>
            </table>
        @else
            <table class="passenger-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Passenger Name</th>
                        <th>Contact Number</th>
                        <th>PNR</th>
                        <th>Seat(s)</th>
                        <th>Quantity</th>
                        <th>Agency / Issuer</th>
                        <th>Ticket Status</th>
                        <th>Payment Status</th>
                        <th>Amount (AFN)</th>
                        <th>Notes</th>
                    </tr>
                </thead>
                <tbody>
                    @php
                        $sanitizeName = function ($name) {
                            if (!$name || !is_string($name)) {
                                return '';
                            }
                            $cleaned = preg_replace('/\s-\sمسافر\s\d+/u', '', $name);
                            $cleaned = preg_replace('/\s-\sPassenger\s\d+/iu', '', $cleaned);
                            return trim($cleaned);
                        };

                        $formatSeatTypeLabel = function ($type) {
                            if (!$type) {
                                return '';
                            }
                            $normalized = strtolower((string) $type);
                            if ($normalized === 'vip') {
                                return 'VIP';
                            }
                            if (in_array($normalized, ['standard', 'normal', 'regular', 'premium'], true)) {
                                return '';
                            }
                            return $type;
                        };

                        $valueAccessor = function ($item, $key, $default = null) {
                            if (is_array($item)) {
                                return $item[$key] ?? $default;
                            }
                            if (is_object($item)) {
                                return $item->{$key} ?? $default;
                            }
                            return $default;
                        };
                    @endphp
                    @foreach($bookings as $index => $booking)
                        @php
                            $statusLabels = [
                                'confirmed' => 'Confirmed',
                                'pending' => 'Pending',
                                'cancelled' => 'Cancelled',
                                'completed' => 'Completed',
                            ];
                            $paymentLabels = [
                                'completed' => 'Paid',
                                'pending' => 'Pending',
                                'failed' => 'Failed',
                            ];

                            $allSeatsCollection = collect($booking->all_seats ?? [])
                                ->filter(fn ($seat) => filled($seat));

                            $metadataSeatNumbers = collect(data_get($booking, 'booking_metadata.seat_details', []))
                                ->map(function ($detail) use ($valueAccessor) {
                                    return $valueAccessor($detail, 'seat_number')
                                        ?? $valueAccessor($detail, 'seat_no')
                                        ?? $valueAccessor($detail, 'seat_display');
                                })
                                ->filter(fn ($seat) => filled($seat));

                            $companionSeatNumbers = collect(data_get($booking, 'booking_metadata.companion_passengers', []))
                                ->map(function ($companion) use ($valueAccessor) {
                                    return $valueAccessor($companion, 'seat_number')
                                        ?? $valueAccessor($companion, 'seat_no')
                                        ?? $valueAccessor($companion, 'seat_display');
                                })
                                ->filter(fn ($seat) => filled($seat));

                            if ($allSeatsCollection->isEmpty() && $metadataSeatNumbers->isNotEmpty()) {
                                $allSeatsCollection = $metadataSeatNumbers;
                            } elseif ($metadataSeatNumbers->isNotEmpty()) {
                                $allSeatsCollection = $allSeatsCollection->merge($metadataSeatNumbers);
                            }

                            if ($companionSeatNumbers->isNotEmpty()) {
                                $allSeatsCollection = $allSeatsCollection->merge($companionSeatNumbers);
                            }

                            if ($allSeatsCollection->isEmpty()) {
                                $allSeatsCollection = collect([
                                    data_get($booking, 'trip_seat.seat_no'),
                                    data_get($booking, 'seat.seat_number'),
                                    $booking->seat_display ?? null,
                                    $booking->seat_number ?? null,
                                ])->filter(fn ($seat) => filled($seat));
                            }

                            $seatList = $allSeatsCollection->unique()->values();
                            $seatDisplay = $seatList->isNotEmpty() ? $seatList->implode(',') : 'Unknown';

                            $seatDetails = collect(data_get($booking, 'booking_metadata.seat_details', []));
                            $supervisorDetail = $seatDetails->first(function ($detail) use ($valueAccessor) {
                                return (bool) $valueAccessor($detail, 'is_supervisor');
                            });
                            $companionDetails = $seatDetails
                                ->filter(function ($detail) use ($valueAccessor) {
                                    return $valueAccessor($detail, 'is_supervisor') === false;
                                })
                                ->values();

                            $passengerEntries = [];
                            $supervisorName = $sanitizeName(
                                $valueAccessor($supervisorDetail, 'passenger_name') ?? ($booking->passenger_name ?? '')
                            );
                            $passengerEntries[] = [
                                'name' => $supervisorName !== '' ? $supervisorName : 'Unknown',
                                'type' => $formatSeatTypeLabel(
                                    $valueAccessor($supervisorDetail, 'type')
                                        ?? data_get($booking, 'trip_seat.seat_type')
                                        ?? data_get($booking, 'seat.seat_type')
                                ),
                                'role' => 'supervisor',
                            ];

                            $companionEntries = $companionDetails
                                ->map(function ($detail) use ($valueAccessor, $sanitizeName, $formatSeatTypeLabel) {
                                    $name = $sanitizeName($valueAccessor($detail, 'passenger_name'));
                                    return [
                                        'name' => $name,
                                        'type' => $formatSeatTypeLabel($valueAccessor($detail, 'type')),
                                        'role' => 'companion',
                                    ];
                                })
                                ->filter(fn ($entry) => $entry['name'] !== '');

                            if ($companionEntries->isNotEmpty()) {
                                $passengerEntries = array_merge($passengerEntries, $companionEntries->all());
                            } else {
                                $fallbackCompanions = collect(data_get($booking, 'booking_metadata.companion_passengers', []))
                                    ->map(function ($companion) use ($valueAccessor, $sanitizeName, $formatSeatTypeLabel) {
                                        $name = $sanitizeName($valueAccessor($companion, 'full_name'));
                                        return [
                                            'name' => $name,
                                            'type' => $formatSeatTypeLabel(
                                                $valueAccessor($companion, 'seat_type')
                                                    ?? $valueAccessor($companion, 'type')
                                            ),
                                            'role' => 'companion',
                                        ];
                                    })
                                    ->filter(fn ($entry) => $entry['name'] !== '');

                                if ($fallbackCompanions->isNotEmpty()) {
                                    $passengerEntries = array_merge($passengerEntries, $fallbackCompanions->all());
                                }
                            }

                            $uniquePassengerEntries = [];
                            $uniqueKeys = [];
                            foreach ($passengerEntries as $entry) {
                                $key = $entry['name'] . '|' . ($entry['type'] ?? '') . '|' . ($entry['role'] ?? '');
                                if (!isset($uniqueKeys[$key])) {
                                    $uniqueKeys[$key] = true;
                                    $uniquePassengerEntries[] = $entry;
                                }
                            }
                        @endphp
                        <tr>
                            <td class="text-center">{{ $index + 1 }}</td>
                            <td>
                                @foreach($uniquePassengerEntries as $entry)
                                    @php
                                        $entryRoleClass = $entry['role'] === 'supervisor' ? 'supervisor' : 'companion';
                                    @endphp
                                    <div class="passenger-entry {{ $entryRoleClass }}">
                                        <span>{{ $entry['name'] }}</span>
                                        @if(!empty($entry['type']))
                                            <span class="passenger-type">({{ $entry['type'] }})</span>
                                        @endif
                                    </div>
                                @endforeach
                            </td>
                            <td class="text-center">{{ $booking->passenger_phone ?? '---' }}</td>
                            <td class="text-center" style="font-weight: bold; color: #1d4ed8;">
                                {{ $booking->pnr_code ?? $booking->pnr ?? 'Unknown' }}
                            </td>
                            <td class="text-center" style="font-family: 'DejaVu Sans Mono', 'Courier New', monospace;" dir="ltr">
                                {{ $seatDisplay }}
                            </td>
                            <td class="text-center">{{ $booking->group_size > 1 ? $booking->group_size : 1 }}</td>
                            <td class="text-center">{{ $booking->agency->agency_name ?? $booking->agency->name ?? 'Unknown' }}</td>
                            <td class="text-center">{{ $statusLabels[$booking->status] ?? 'Unknown' }}</td>
                            <td class="text-center">{{ $paymentLabels[$booking->payment_status] ?? 'Unknown' }}</td>
                            <td class="text-center">{{ number_format((float) ($booking->final_amount ?? 0)) }}</td>
                            <td>
                                @if($booking->status === 'cancelled')
                                    {{ $booking->cancellation_reason ?? 'Cancelled by agency/system' }}
                                @else
                                    {{ $booking->notes ?? '' }}
                                @endif
                            </td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @endif

        <div class="footer">
            This report was generated by the Trip Management System. Unauthorized use or reproduction is prohibited.
        </div>
    </div>
</body>
</html>

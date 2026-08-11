<!DOCTYPE html>
<html lang="en" dir="ltr" xmlns="http://www.w3.org/1999/xhtml">
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Travel Ticket - {{ $ticket_number }}</title>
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

        .ticket-container {
            width: 100%;
            max-height: 283mm; /* A4 height minus margins */
            background: #fff;
            border: 2px solid #0066cc;
            border-radius: 5px;
            padding: 8px;
            overflow: hidden;
            page-break-inside: avoid;
        }

        /* Header Section */
        .ticket-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #0066cc;
            padding-bottom: 5px;
            margin-bottom: 6px;
        }

        .ticket-header-left {
            display: flex;
            align-items: flex-end !important;
            flex: 1;
        }

        .agency-logo-container {
            display: inline-block;
            width: 150px;
            border: 1px solid #ddd;
            border-radius: 4px;
            overflow: hidden;
            background: #fff;
            flex-shrink: 0;
        }

        .agency-logo-container img {
            width: 100%;
            height: 100%;
            object-fit: contain;
        }

        .agency-name-header {
            font-size: 12px;
            font-weight: bold;
            color: #0066cc;
            line-height: 1.3;
        }

        .ticket-header-right {
            display: flex;
            align-items: flex-start !important;
            gap: 8px;
            flex: 1;
        }

        .ticket-header h1 {
            color: #0066cc;
            font-size: 16px;
            margin-bottom: 3px;
            font-weight: bold;
        }

        .ticket-number {
            font-size: 11px;
            color: #666;
            font-weight: bold;
        }

        /* Agency Info */
        .agency-info {
            background: #f0f7ff;
            padding: 4px 6px;
            border-radius: 3px;
            margin-bottom: 6px;
            text-align: center;
            border: 1px solid #cce5ff;
            font-size: 9px;
        }

        .agency-info strong {
            color: #0066cc;
            font-size: 10px;
        }

        /* Grid Layout - Improved for consistent width */
        .info-grid {
            width: 100%;
            margin-bottom: 6px;
            border-collapse: collapse;
        }

        .info-grid-row {
            display: table;
            width: 100%;
            table-layout: fixed;
            margin-bottom: 3px;
            border-collapse: collapse;
        }

        .info-grid-cell {
            display: table-cell;
            padding: 5px 8px;
            border: 1px solid #ddd;
            vertical-align: middle;
        }

        .info-label {
            background: #f5f5f5;
            font-weight: bold;
            width: 40%;
            color: #555;
            font-size: 10px;
            white-space: nowrap;
        }

        .info-value {
            background: #fff;
            color: #333;
            font-size: 10px;
            word-wrap: break-word;
            width: 60%;
        }

        /* Section Titles */
        .section-title {
            background: #0066cc;
            color: #fff;
            padding: 6px 8px;
            margin: 5px 0 4px 0;
            font-size: 11px;
            font-weight: bold;
            border-radius: 3px;
        }

        .section-title--column {
            display: none;
        }

        .info-section-heading {
            background: #0066cc;
            color: #fff;
            font-weight: bold;
            font-size: 11px;
            padding: 8px 10px;
            border: 1px solid #004f9f;
            border-bottom: 1px solid #004f9f;
            border-radius: 6px 6px 0 0;
            text-transform: uppercase;
            letter-spacing: 0.3px;
        }

        /* Two Column Layout */
        .two-column {
            width: 100%;
            margin-bottom: 6px;
            border-collapse: collapse;
            border-spacing: 0;
        }

        .two-column td {
            width: 50%;
            vertical-align: top;
            padding: 0;
            border: none;
        }

        .column-card {
            background: #f4f7ff;
            border: 1px solid #d5e2ff;
            border-radius: 6px;
            padding: 12px;
            margin-bottom: 8px;
            box-shadow: 0 1px 2px rgba(15, 56, 136, 0.08);
        }

        .column-card .info-grid {
            border-radius: 4px;
            overflow: hidden;
            margin-bottom: 0;
        }

        .column-card .info-grid tr:first-child td {
            border-radius: 5px 5px 0 0;
        }

        .two-column td:first-child {
            padding-right: 4px;
        }

        .two-column td:last-child {
            padding-left: 4px;
        }

        /* Column wrapper for consistent styling */
        .column-wrapper {
            width: 100%;
            min-height: 100%;
        }

        /* Ensure section titles in columns are aligned */
        .column-wrapper .section-title {
            display: none;
        }

        /* Ensure info-grid in columns is properly sized */
        .column-wrapper .info-grid {
            width: 100%;
            margin-bottom: 0;
        }

        /* Ensure info-grid cells in columns have proper styling */
        .column-wrapper .info-grid-cell {
            padding: 5px 8px;
            font-size: 10px;
        }

        .column-wrapper .info-label {
            font-size: 10px;
        }

        .column-wrapper .info-value {
            font-size: 10px;
        }

        /* Ensure fare-breakdown in columns is properly sized */
        .column-wrapper .fare-breakdown {
            width: 100%;
            padding: 6px;
        }

        .column-wrapper .fare-row {
            font-size: 10px;
            padding: 4px 0;
        }

        .column-wrapper .fare-row:last-child {
            border-bottom: none;
            font-weight: bold;
            font-size: 11px;
            color: #0066cc;
            margin-top: 4px;
            padding-top: 5px;
            border-top: 2px solid #0066cc;
        }

        .companion-row-even {
            background: #ffffff;
        }

        .companion-row-odd {
            background: #f9f9f9;
        }

        /* QR Code Section - Compact */
        .qr-section {
            text-align: center;
            margin: 5px 0;
            padding: 5px;
            background: #f9f9f9;
            border: 2px dashed #0066cc;
            border-radius: 3px;
        }

        .qr-section h3 {
            font-size: 9px;
            margin-bottom: 2px;
            color: #0066cc;
        }

        .qr-placeholder {
            width: 60px;
            height: 60px;
            margin: 2px auto;
            background: #fff;
            border: 1px solid #0066cc;
            display: inline-block;
            font-size: 7px;
            color: #666;
            line-height: 60px;
        }

        /* Fare Breakdown - Compact */
        .fare-breakdown {
            background: #f9f9f9;
            padding: 6px;
            margin: 5px 0;
            border-radius: 3px;
            border: 1px solid #ddd;
        }

        .fare-row {
            display: flex;
            justify-content: space-between;
            padding: 4px 0;
            font-size: 10px;
            border-bottom: 1px dotted #ddd;
        }

        .fare-row:last-child {
            border-bottom: none;
            font-weight: bold;
            font-size: 11px;
            color: #0066cc;
            margin-top: 4px;
            padding-top: 5px;
            border-top: 2px solid #0066cc;
        }

        /* Status Badges */
        .status-badge {
            display: inline-block;
            padding: 3px 8px;
            border-radius: 10px;
            font-weight: bold;
            font-size: 9px;
        }

        .status-confirmed {
            background: #28a745;
            color: #fff;
        }

        .status-pending {
            background: #ffc107;
            color: #000;
        }

        .status-cancelled {
            background: #dc3545;
            color: #fff;
        }

        /* Footer */
        .footer {
            text-align: center;
            margin-top: 5px;
            padding-top: 3px;
            border-top: 1px solid #ddd;
            font-size: 7px;
            color: #666;
        }

        /* Compact Info Boxes */
        .compact-info {
            background: #fff;
            border: 1px solid #e0e0e0;
            border-radius: 3px;
            padding: 3px 5px;
            margin-bottom: 3px;
            font-size: 8px;
        }

        /* Seat Numbers Display */
        .seat-display {
            display: inline-block;
            background: #e3f2fd;
            padding: 1px 4px;
            border-radius: 2px;
            margin: 1px;
            font-weight: bold;
            color: #0066cc;
            font-size: 8px;
        }

        /* Print Optimization */
        @media print {
            body {
                margin: 0;
                padding: 0;
            }
            .ticket-container {
                border: none;
                padding: 6mm;
                max-height: none;
            }
        }

        /* Prevent Page Break */
        .no-break {
            page-break-inside: avoid;
        }

        /* Ensure single page */
        html, body {
            height: 100%;
            overflow: hidden;
        }
    </style>
</head>
<body>
    <div class="ticket-container no-break">
        <!-- Header -->
        <div class="ticket-header">
            <div class="ticket-header-left">
                @if($agency_logo_base64 && $agency)
                    <div class="agency-logo-container">
                        <img src="{{ $agency_logo_base64 }}" alt="Agency Logo" />
                    </div>
                @endif
            </div>
            <div class="ticket-header-right">
                <h1>Travel Ticket</h1>
                <div class="ticket-number">Ticket Number: {{ $ticket_number }}</div>
                @if($booking->booking_reference)
                    <div style="margin-top: 2px; font-size: 9px; color: #666;">
                        Booking Reference: {{ $booking->booking_reference }}
                    </div>
                @endif
            </div>
        </div>

        <!-- Agency Information (Additional details if needed) -->
        @if($agency && !$agency_logo_base64)
        <div class="agency-info">
            <strong>Agency:</strong> {{ $agency->name ?? 'N/A' }}
            <span style="color: #666; margin: 0 5px;">|</span>
            <strong>ID:</strong> #{{ $agency->id ?? 'N/A' }}
        </div>
        @endif

        <!-- Two Column Layout: Passenger & Trip Info -->
        <table class="two-column" cellpadding="0" cellspacing="0" style="width: 100%; margin-bottom: 6px; border-collapse: collapse;">
            <tr>
                <td class="column-wrapper" style="width: 50%; vertical-align: top; padding-right: 4px;">
                    <div class="column-card">
                        <!-- Passenger Information -->
                        <table class="info-grid" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse;">
                        <tr>
                            <td class="info-section-heading" colspan="2">Passenger Information</td>
                        </tr>
                        <tr>
                            <td class="info-label" style="width: 40%; background: #f5f5f5; font-weight: bold; color: #555; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">Passenger Name:</td>
                            <td class="info-value" style="width: 60%; background: #fff; color: #333; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">{{ $booking->passenger_name }}</td>
                        </tr>
                        <tr>
                            <td class="info-label" style="width: 40%; background: #f5f5f5; font-weight: bold; color: #555; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">Phone Number:</td>
                            <td class="info-value" style="width: 60%; background: #fff; color: #333; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">{{ $contact_phone ?? $booking->passenger_phone }}</td>
                        </tr>
                        @if($booking->passenger_national_id)
                        <tr>
                            <td class="info-label" style="width: 40%; background: #f5f5f5; font-weight: bold; color: #555; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">National ID:</td>
                            <td class="info-value" style="width: 60%; background: #fff; color: #333; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">{{ $booking->passenger_national_id }}</td>
                        </tr>
                        @endif
                        @if($booking->passenger_email)
                        <tr>
                            <td class="info-label" style="width: 40%; background: #f5f5f5; font-weight: bold; color: #555; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">Email:</td>
                            <td class="info-value" style="width: 60%; background: #fff; color: #333; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">{{ $booking->passenger_email }}</td>
                        </tr>
                        @endif
                        </table>
                    </div>
                </td>
                <td class="column-wrapper" style="width: 50%; vertical-align: top; padding-left: 4px;">
                    <div class="column-card">
                        <!-- Trip Information -->
                        <table class="info-grid" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse;">
                        <tr>
                            <td class="info-section-heading" colspan="2">Trip Information</td>
                        </tr>
                        <tr>
                            <td class="info-label" style="width: 40%; background: #f5f5f5; font-weight: bold; color: #555; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">Origin:</td>
                            <td class="info-value" style="width: 60%; background: #fff; color: #333; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">{{ $route->originCity->name ?? $route->origin ?? 'N/A' }}</td>
                        </tr>
                        <tr>
                            <td class="info-label" style="width: 40%; background: #f5f5f5; font-weight: bold; color: #555; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">Destination:</td>
                            <td class="info-value" style="width: 60%; background: #fff; color: #333; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">{{ $route->destinationCity->name ?? $route->destination ?? 'N/A' }}</td>
                        </tr>
                        <tr>
                            <td class="info-label" style="width: 40%; background: #f5f5f5; font-weight: bold; color: #555; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">Departure Date:</td>
                            <td class="info-value" style="width: 60%; background: #fff; color: #333; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">{{ $departure_info['date'] ?? '' }}</td>
                        </tr>
                        <tr>
                            <td class="info-label" style="width: 40%; background: #f5f5f5; font-weight: bold; color: #555; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">Departure Time:</td>
                            <td class="info-value" style="width: 60%; background: #fff; color: #333; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">{{ $departure_info['time'] ?? '' }}</td>
                        </tr>
                        @if($arrival_info['time'] ?? null)
                        <tr>
                            <td class="info-label" style="width: 40%; background: #f5f5f5; font-weight: bold; color: #555; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">Arrival Time:</td>
                            <td class="info-value" style="width: 60%; background: #fff; color: #333; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">{{ $arrival_info['time'] }}</td>
                        </tr>
                        @endif
                        </table>
                    </div>
                </td>
            </tr>
        </table>

        <!-- Batch Booking Information (if applicable) -->
        @php
            $pdfSeatDetails = $seat_details ?? ($booking->booking_metadata['seat_details'] ?? []);
            $pdfCompanions = $companion_passengers ?? ($booking->booking_metadata['companion_passengers'] ?? []);

            // Derive companion passengers from seat details if direct metadata missing
            if (empty($pdfCompanions) && !empty($pdfSeatDetails)) {
                $primarySeatId = $booking->booking_metadata['primary_seat_id'] ?? $booking->seat_id ?? null;
                foreach ($pdfSeatDetails as $detail) {
                    $isSupervisor = false;
                    if (array_key_exists('is_supervisor', $detail)) {
                        $isSupervisor = (bool) $detail['is_supervisor'];
                    } elseif (array_key_exists('seat_id', $detail) && $primarySeatId) {
                        $isSupervisor = $detail['seat_id'] == $primarySeatId;
                    }

                    if (!$isSupervisor) {
                        $pdfCompanions[] = [
                            'seat_id' => $detail['seat_id'] ?? null,
                            'seat_number' => $detail['seat_number'] ?? null,
                            'full_name' => $detail['passenger_name'] ?? null,
                            'gender' => $detail['passenger_gender'] ?? null,
                        ];
                    }
                }
            }

            $hasCompanions = !empty($pdfCompanions);
            $formatGender = function ($gender) {
                if (!$gender) {
                    return 'نامشخص';
                }

                $gender = strtolower($gender);
                return $gender === 'male'
                    ? 'مرد'
                    : ($gender === 'female'
                        ? 'زن'
                        : ($gender === 'other' ? 'سایر' : 'نامشخص'));
            };
        @endphp

        @if($hasCompanions)
            <div class="section-title" style="margin-top: 6px;">Companion Passengers</div>
            <table class="info-grid" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse;">
                <tr class="info-grid-row" style="font-weight: bold; background: #f5f5f5;">
                    <td class="info-grid-cell" style="border: 1px solid #ddd; padding: 4px; text-align: center;">Seat</td>
                    <td class="info-grid-cell" style="border: 1px solid #ddd; padding: 4px;">Passenger Name</td>
                    <td class="info-grid-cell" style="border: 1px solid #ddd; padding: 4px; text-align: center;">Gender</td>
                </tr>
                @foreach($pdfCompanions as $index => $companion)
                    @php
                        $isEvenRow = $index % 2 === 0;
                        $rowClass = $isEvenRow ? 'companion-row-even' : 'companion-row-odd';
                    @endphp
                    <tr class="info-grid-row {{ $rowClass }}">
                        <td class="info-grid-cell" style="border: 1px solid #ddd; padding: 4px; text-align: center;">
                            {{ $companion['seat_number'] ?? 'N/A' }}
                        </td>
                        <td class="info-grid-cell" style="border: 1px solid #ddd; padding: 4px;">
                            {{ $companion['full_name'] ?? 'نامشخص' }}
                        </td>
                        <td class="info-grid-cell" style="border: 1px solid #ddd; padding: 4px; text-align: center;">
                            {{ $formatGender($companion['gender'] ?? null) }}
                        </td>
                    </tr>
                @endforeach
            </table>
        @endif

        <!-- Trip Details Row -->
        <div class="section-title">Trip Details</div>
        <table class="info-grid" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse;">
            <tr>
                <td class="info-label" style="width: 40%; background: #f5f5f5; font-weight: bold; color: #555; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">Departure Terminal:</td>
                <td class="info-value" style="width: 60%; background: #fff; color: #333; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">{{ $departure_info['terminal'] ?? 'Main Terminal' }}</td>
            </tr>
            <tr>
                <td class="info-label" style="width: 40%; background: #f5f5f5; font-weight: bold; color: #555; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">Company:</td>
                <td class="info-value" style="width: 60%; background: #fff; color: #333; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">{{ $operator->name ?? $trip->company->name ?? 'N/A' }}</td>
            </tr>
            <tr>
                <td class="info-label" style="width: 40%; background: #f5f5f5; font-weight: bold; color: #555; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">Bus Type:</td>
                <td class="info-value" style="width: 60%; background: #fff; color: #333; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">{{ $trip->bus_type ?? 'Regular' }}</td>
            </tr>
            <tr>
                <td class="info-label" style="width: 40%; background: #f5f5f5; font-weight: bold; color: #555; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">Seat Number:</td>
                <td class="info-value" style="width: 60%; background: #fff; color: #333; font-size: 10px; padding: 5px 8px; border: 1px solid #ddd;">
                    @if(is_array($seatNumbers))
                        @foreach($seatNumbers as $seat)
                            <span class="seat-display">{{ $seat }}</span>
                        @endforeach
                    @else
                        <span class="seat-display">{{ $seatNumbers ?? ($tripSeat->seat_no ?? 'N/A') }}</span>
                    @endif
                </td>
            </tr>
        </table>

        @if($booking->booking_metadata && isset($booking->booking_metadata['is_batch_booking']) && $booking->booking_metadata['is_batch_booking'])
        <div class="compact-info">
            <strong>Group Booking:</strong> {{ $booking->booking_metadata['seat_count'] ?? 1 }} seat(s)
            @if(!empty($pdfSeatDetails))
                - Seats:
                @foreach($pdfSeatDetails as $seat)
                    @if(!empty($seat['seat_number']))
                        <span class="seat-display">{{ $seat['seat_number'] }}</span>
                    @endif
                @endforeach
            @endif
        </div>
        @endif


        <!-- Payment & Status Row -->
        <table class="two-column" cellpadding="0" cellspacing="0" style="width: 100%; margin-bottom: 6px; border-collapse: collapse;">
            <tr>
                <td class="column-wrapper" style="width: 50%; vertical-align: top; padding-right: 4px;">
                    <div class="column-card">
                        <table class="info-grid" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse;">
                        <tr>
                            <td class="info-section-heading" colspan="2">Payment Information</td>
                        </tr>
                        <tr>
                            <td class="info-label">Base Amount:</td>
                            <td class="info-value">{{ number_format($fare_breakdown['base'] ?? $booking->total_amount, 0) }} AFN</td>
                        </tr>
                        @if(($fare_breakdown['discount'] ?? $booking->discount_amount ?? 0) > 0)
                        <tr>
                            <td class="info-label">Discount:</td>
                            <td class="info-value" style="color: #28a745;">-{{ number_format($fare_breakdown['discount'] ?? $booking->discount_amount, 0) }} AFN</td>
                        </tr>
                        @endif
                        @if(($fare_breakdown['tax'] ?? $booking->tax_amount ?? 0) > 0)
                        <tr>
                            <td class="info-label">Tax:</td>
                            <td class="info-value">{{ number_format($fare_breakdown['tax'] ?? $booking->tax_amount, 0) }} AFN</td>
                        </tr>
                        @endif
                        <tr>
                            <td class="info-label" style="color: #0066cc;">Total Amount:</td>
                            <td class="info-value" style="color: #0066cc; font-weight: bold; font-size: 11px;">{{ number_format($booking->final_amount, 0) }} AFN</td>
                        </tr>
                        </table>
                    </div>
                </td>
                <td class="column-wrapper" style="width: 50%; vertical-align: top; padding-left: 4px;">
                    <div class="column-card">
                        <table class="info-grid" cellpadding="0" cellspacing="0" style="width: 100%; border-collapse: collapse;">
                        <tr>
                            <td class="info-section-heading" colspan="2">Status</td>
                        </tr>
                        <tr>
                            <td class="info-label">Payment Status:</td>
                            <td class="info-value">
                                @if($booking->payment_status === 'completed')
                                    <span class="status-badge status-confirmed">Paid</span>
                                @elseif($booking->payment_status === 'pending')
                                    <span class="status-badge status-pending">Pending</span>
                                @else
                                    {{ ucfirst($booking->payment_status) }}
                                @endif
                            </td>
                        </tr>
                        <tr>
                            <td class="info-label">Payment Method:</td>
                            <td class="info-value">
                                @if($booking->payment_method === 'wallet')
                                    Wallet
                                @elseif($booking->payment_method === 'cash')
                                    Cash
                                @elseif($booking->payment_method === 'card')
                                    Card
                                @else
                                    {{ ucfirst($booking->payment_method ?? 'N/A') }}
                                @endif
                            </td>
                        </tr>
                        <tr>
                            <td class="info-label">Ticket Status:</td>
                            <td class="info-value">
                                @if($booking->status === 'confirmed')
                                    <span class="status-badge status-confirmed">Confirmed</span>
                                @elseif($booking->status === 'pending')
                                    <span class="status-badge status-pending">Pending</span>
                                @elseif($booking->status === 'cancelled')
                                    <span class="status-badge status-cancelled">Cancelled</span>
                                @else
                                    {{ ucfirst($booking->status) }}
                                @endif
                            </td>
                        </tr>
                        @if($issued_at)
                        <tr>
                            <td class="info-label">Issued Date:</td>
                            <td class="info-value">{{ $issued_at }}</td>
                        </tr>
                        @endif
                        @if($issued_by || $agency)
                        <tr>
                            <td class="info-label">Issued By:</td>
                            <td class="info-value">
                                @if($agency)
                                    {{ $agency->name ?? 'N/A' }}@if($issued_by) - {{ $issued_by }}@endif
                                @else
                                    {{ $issued_by ?? 'System' }}
                                @endif
                            </td>
                        </tr>
                        @endif
                        </table>
                    </div>
                </td>
            </tr>
        </table>

        <!-- QR Code Section -->
        @if($qr_code)
        <div class="qr-section">
            <h3>QR Code</h3>
            <div class="qr-placeholder">
                QR Code
            </div>
            <p style="margin-top: 2px; font-size: 7px; color: #666;">
                Please show this code when boarding
            </p>
        </div>
        @endif

        <!-- Notes (if any) -->
        @if($notes)
        <div class="compact-info" style="margin-top: 3px;">
            <strong>Notes:</strong> {{ $notes }}
        </div>
        @endif

        <!-- Footer -->
        <div class="footer">
            <p>This ticket has been issued electronically and does not require a signature.</p>
            <p>Generated: {{ $generated_at }}</p>
        </div>
    </div>
</body>
</html>

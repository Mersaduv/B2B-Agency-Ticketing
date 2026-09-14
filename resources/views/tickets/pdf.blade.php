<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
    <title>Travel Ticket - {{ $ticket_number }}</title>
    <style>
        body { font-family: {{ !empty($auto_print) ? 'Tahoma, Arial, sans-serif' : 'dejavusans' }}; font-size: 10px; color: #333333; margin: 0; }
        table { border-collapse: collapse; }
        @if(!empty($auto_print))
        @media screen {
            body { background: #eef2f7; padding: 12px; }
        }
        @media print {
            @page { margin: 6mm; }
            body { background: #ffffff; padding: 0; }
            * {
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
                color-adjust: exact !important;
            }
        }
        @endif
    </style>
</head>
<body>
@php
    $pdfSeatDetails = $seat_details ?? ($booking->booking_metadata['seat_details'] ?? []);
    $pdfCompanions = $companion_passengers ?? ($booking->booking_metadata['companion_passengers'] ?? []);

    if (empty($pdfCompanions) && !empty($pdfSeatDetails)) {
        $primarySeatId = $booking->booking_metadata['primary_seat_id'] ?? $booking->seat_id ?? null;
        foreach ($pdfSeatDetails as $detail) {
            $isSupervisor = array_key_exists('is_supervisor', $detail)
                ? (bool) $detail['is_supervisor']
                : (($detail['seat_id'] ?? null) == $primarySeatId);
            if (! $isSupervisor) {
                $pdfCompanions[] = [
                    'seat_number' => $detail['seat_number'] ?? null,
                    'full_name' => $detail['passenger_name'] ?? null,
                    'gender' => $detail['passenger_gender'] ?? null,
                ];
            }
        }
    }

    $formatGender = function ($gender) {
        $g = strtolower((string) ($gender ?? ''));
        return match ($g) {
            'male' => 'مرد',
            'female' => 'زن',
            'other' => 'سایر',
            default => 'نامشخص',
        };
    };

    $paymentStatusLabel = match ($booking->payment_status ?? '') {
        'completed' => 'Paid',
        'pending' => 'Pending',
        default => ucfirst((string) ($booking->payment_status ?? 'N/A')),
    };
    $ticketStatusLabel = match ($booking->status ?? '') {
        'confirmed' => 'Confirmed',
        'pending' => 'Pending',
        'cancelled' => 'Cancelled',
        default => ucfirst((string) ($booking->status ?? 'N/A')),
    };
    $paymentMethodLabel = match ($booking->payment_method ?? '') {
        'wallet' => 'Wallet',
        'cash' => 'Cash',
        'card' => 'Card',
        default => ucfirst((string) ($booking->payment_method ?: 'N/A')),
    };

    $seatText = is_array($seatNumbers ?? null)
        ? implode(', ', $seatNumbers)
        : (string) ($seatNumbers ?? ($tripSeat->seat_no ?? 'N/A'));

    $groupSeatText = '';
    if (!empty($pdfSeatDetails)) {
        $groupSeatText = collect($pdfSeatDetails)->pluck('seat_number')->filter()->implode(', ');
    }

    $issuedByText = '';
    if ($agency || $issued_by) {
        $issuedByText = $agency
            ? trim(($agency->name ?? 'N/A') . ($issued_by ? ' - ' . $issued_by : ''))
            : (string) ($issued_by ?? 'System');
    }

    $sectionHeaderStyle = 'background-color:#0066CC; color:#FFFFFF; font-size:11px; font-weight:bold; padding:8px 10px;';
    $labelCellStyle = 'background-color:#F5F5F5; font-weight:bold;';
@endphp

{{-- Outer frame --}}
<table width="100%" cellpadding="8" cellspacing="0" border="1" style="border-color:#0066CC;">
<tr><td>

{{-- Title: text left, agency logo right --}}
<table width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr valign="middle">
        <td width="78%" align="left" style="padding:0;">
            <p style="font-size:17px; font-weight:bold; color:#0066CC; margin:0; line-height:1.1;">Travel Ticket</p>
            <p style="font-size:10px; font-weight:bold; color:#666666; margin:1px 0 0 0;">Ticket Number: {{ $ticket_number }}</p>
            @if($booking->booking_reference)
                <p style="font-size:8px; color:#666666; margin:1px 0 0 0;">Booking Reference: {{ $booking->booking_reference }}</p>
            @endif
        </td>
        <td width="22%" align="right" style="padding:0 0 0 6px;">
            @if(!empty($agency_logo_base64) && $agency)
                <img src="{{ $agency_logo_base64 }}" width="90" align="right" style="display:block; margin-left:auto;" />
            @endif
        </td>
    </tr>
</table>

@if($agency && empty($agency_logo_base64))
<table width="100%" cellpadding="5" cellspacing="0" border="1" style="border-color:#CCE5FF; margin-top:6px;">
    <tr>
        <td bgcolor="#F0F7FF" align="center" style="background-color:#F0F7FF; font-size:9px;">
            Agency: {{ $agency->name ?? 'N/A' }} | ID: #{{ $agency->id ?? 'N/A' }}
        </td>
    </tr>
</table>
@endif

<br />

{{-- Passenger Information --}}
<table width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
        <td bgcolor="#0066CC" style="{{ $sectionHeaderStyle }}">Passenger Information</td>
    </tr>
</table>
<table width="100%" cellpadding="6" cellspacing="0" border="1" style="border-color:#DDDDDD;">
    <tr>
        <td width="35%" bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Passenger Name:</td>
        <td width="65%">{{ $booking->passenger_name }}</td>
    </tr>
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Phone Number:</td>
        <td>{{ $contact_phone ?? $booking->passenger_phone }}</td>
    </tr>
    @if($booking->passenger_national_id)
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">National ID:</td>
        <td>{{ $booking->passenger_national_id }}</td>
    </tr>
    @endif
    @if($booking->passenger_email)
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Email:</td>
        <td>{{ $booking->passenger_email }}</td>
    </tr>
    @endif
</table>

<br />

{{-- Trip Information (includes Trip Details) --}}
<table width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
        <td bgcolor="#0066CC" style="{{ $sectionHeaderStyle }}">Trip Information</td>
    </tr>
</table>
<table width="100%" cellpadding="6" cellspacing="0" border="1" style="border-color:#DDDDDD;">
    <tr>
        <td width="35%" bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Origin:</td>
        <td width="65%">{{ $route->originCity->name ?? $route->origin ?? 'N/A' }}</td>
    </tr>
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Destination:</td>
        <td>{{ $route->destinationCity->name ?? $route->destination ?? 'N/A' }}</td>
    </tr>
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Departure Date:</td>
        <td>{{ $departure_info['date'] ?? '' }}</td>
    </tr>
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Departure Time:</td>
        <td>{{ $departure_info['time'] ?? '' }}</td>
    </tr>
    @if(!empty($arrival_info['time']))
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Arrival Time:</td>
        <td>{{ $arrival_info['time'] }}</td>
    </tr>
    @endif
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Departure Terminal:</td>
        <td>{{ $departure_info['terminal'] ?? 'Main Terminal' }}</td>
    </tr>
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Company:</td>
        <td>{{ $operator->name ?? $trip->company->name ?? 'N/A' }}</td>
    </tr>
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Bus Type:</td>
        <td>{{ $trip->bus_type ?? 'Regular' }}</td>
    </tr>
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Seat Number:</td>
        <td>{{ $seatText }}</td>
    </tr>
    @if($booking->booking_metadata && !empty($booking->booking_metadata['is_batch_booking']))
    <tr>
        <td colspan="2" style="font-size:8px;">
            Group Booking: {{ $booking->booking_metadata['seat_count'] ?? 1 }} seat(s)
            @if($groupSeatText !== '')
                - Seats: {{ $groupSeatText }}
            @endif
        </td>
    </tr>
    @endif
</table>

@if(!empty($pdfCompanions))
<br />
<table width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
        <td bgcolor="#0066CC" style="{{ $sectionHeaderStyle }}">Companion Passengers</td>
    </tr>
</table>
<table width="100%" cellpadding="6" cellspacing="0" border="1" style="border-color:#DDDDDD;">
    <tr>
        <td width="20%" bgcolor="#F5F5F5" align="center" style="{{ $labelCellStyle }}">Seat</td>
        <td width="55%" bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Passenger Name</td>
        <td width="25%" bgcolor="#F5F5F5" align="center" style="{{ $labelCellStyle }}">Gender</td>
    </tr>
    @foreach($pdfCompanions as $companion)
    <tr>
        <td align="center">{{ $companion['seat_number'] ?? 'N/A' }}</td>
        <td>{{ $companion['full_name'] ?? 'نامشخص' }}</td>
        <td align="center">{{ $formatGender($companion['gender'] ?? null) }}</td>
    </tr>
    @endforeach
</table>
@endif

<br />

{{-- Payment Information --}}
<table width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
        <td bgcolor="#0066CC" style="{{ $sectionHeaderStyle }}">Payment Information</td>
    </tr>
</table>
@php
    $paymentSummary = $payment_summary ?? [];
    $paymentCurrency = $paymentSummary['currency'] ?? 'AFN';
    $seatPriceRows = $paymentSummary['seat_prices'] ?? [];

    if (empty($seatPriceRows) && !empty($pdfSeatDetails)) {
        foreach ($pdfSeatDetails as $detail) {
            $seat = (string) ($detail['seat_number'] ?? $detail['seat_no'] ?? '');
            if ($seat === '') {
                continue;
            }
            $seatPriceRows[] = [
                'seat' => $seat,
                'price' => (float) ($detail['price'] ?? 0),
            ];
        }
    }

    $seatColCount = max(1, count($seatPriceRows));
    $seatColWidth = round(100 / $seatColCount, 2);
    $totalColspan = $seatColCount > 1 ? $seatColCount - 1 : 1;
@endphp
<table width="100%" cellpadding="6" cellspacing="0" border="1" style="border-color:#DDDDDD;">
    @if(!empty($seatPriceRows))
    <tr>
        @foreach($seatPriceRows as $seatRow)
        <td width="{{ $seatColWidth }}%" bgcolor="#F5F5F5" align="center" style="{{ $labelCellStyle }}">Seat {{ $seatRow['seat'] }}</td>
        @endforeach
    </tr>
    <tr>
        @foreach($seatPriceRows as $seatRow)
        <td align="center">{{ number_format((float) $seatRow['price'], 0) }} {{ $paymentCurrency }}</td>
        @endforeach
    </tr>
    @endif
    @if(($paymentSummary['discount'] ?? 0) > 0)
    <tr>
        @if($seatColCount > 1)
        <td colspan="{{ $totalColspan }}" bgcolor="#F5F5F5" align="right" style="{{ $labelCellStyle }}">Discount:</td>
        <td align="center">-{{ number_format((float) $paymentSummary['discount'], 0) }} {{ $paymentCurrency }}</td>
        @else
        <td width="50%" bgcolor="#F5F5F5" align="right" style="{{ $labelCellStyle }}">Discount:</td>
        <td width="50%" align="center">-{{ number_format((float) $paymentSummary['discount'], 0) }} {{ $paymentCurrency }}</td>
        @endif
    </tr>
    @endif
    @if(($paymentSummary['tax'] ?? 0) > 0)
    <tr>
        @if($seatColCount > 1)
        <td colspan="{{ $totalColspan }}" bgcolor="#F5F5F5" align="right" style="{{ $labelCellStyle }}">Tax:</td>
        <td align="center">{{ number_format((float) $paymentSummary['tax'], 0) }} {{ $paymentCurrency }}</td>
        @else
        <td width="50%" bgcolor="#F5F5F5" align="right" style="{{ $labelCellStyle }}">Tax:</td>
        <td width="50%" align="center">{{ number_format((float) $paymentSummary['tax'], 0) }} {{ $paymentCurrency }}</td>
        @endif
    </tr>
    @endif
    <tr>
        @if($seatColCount > 1)
        <td colspan="{{ $totalColspan }}" bgcolor="#F5F5F5" align="right" style="background-color:#F5F5F5; font-weight:bold; color:#0066CC;">{{ $paymentSummary['total_label'] ?? 'Total Amount' }}:</td>
        <td align="center" style="font-weight:bold; color:#0066CC;">{{ number_format((float) ($paymentSummary['total'] ?? $booking->final_amount), 0) }} {{ $paymentCurrency }}</td>
        @else
        <td width="50%" bgcolor="#F5F5F5" align="right" style="background-color:#F5F5F5; font-weight:bold; color:#0066CC;">{{ $paymentSummary['total_label'] ?? 'Total Amount' }}:</td>
        <td width="50%" align="center" style="font-weight:bold; color:#0066CC;">{{ number_format((float) ($paymentSummary['total'] ?? $booking->final_amount), 0) }} {{ $paymentCurrency }}</td>
        @endif
    </tr>
</table>

<br />

{{-- Status --}}
<table width="100%" cellpadding="0" cellspacing="0" border="0">
    <tr>
        <td bgcolor="#0066CC" style="{{ $sectionHeaderStyle }}">Status</td>
    </tr>
</table>
<table width="100%" cellpadding="6" cellspacing="0" border="1" style="border-color:#DDDDDD;">
    <tr>
        <td width="35%" bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Payment Status:</td>
        <td width="65%">{{ $paymentStatusLabel }}</td>
    </tr>
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Payment Method:</td>
        <td>{{ $paymentMethodLabel }}</td>
    </tr>
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Ticket Status:</td>
        <td>{{ $ticketStatusLabel }}</td>
    </tr>
    @if($issued_at)
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Issued Date:</td>
        <td>{{ $issued_at }}</td>
    </tr>
    @endif
    @if($issuedByText !== '')
    <tr>
        <td bgcolor="#F5F5F5" style="{{ $labelCellStyle }}">Issued By:</td>
        <td>{{ $issuedByText }}</td>
    </tr>
    @endif
</table>

@if($notes)
<table width="100%" cellpadding="5" cellspacing="0" border="1" style="border-color:#E0E0E0; margin-top:6px;">
    <tr>
        <td style="font-size:8px;">Notes: {{ $notes }}</td>
    </tr>
</table>
@endif

<table width="100%" cellpadding="4" cellspacing="0" border="0" style="margin-top:8px;">
    <tr>
        <td align="center" style="font-size:7px; color:#666666; padding:6px 4px; border-top:1px solid #DDDDDD; line-height:1.4;">
            This ticket has been issued electronically and does not require a signature.<br />
            Generated: {{ $generated_at }}
        </td>
    </tr>
</table>

</td></tr>
</table>

@if(!empty($auto_print))
<script>
    window.addEventListener('load', function () {
        window.focus();
        window.print();
    });
</script>
@endif
</body>
</html>

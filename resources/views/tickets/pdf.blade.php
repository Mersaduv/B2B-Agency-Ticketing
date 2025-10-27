<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>بلیط سفر - {{ $ticket_number }}</title>
    <style>
        body {
            font-family: 'DejaVu Sans', Arial, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f8f9fa;
            direction: rtl;
        }

        .ticket {
            background: white;
            border-radius: 10px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            padding: 30px;
            margin: 0 auto;
            max-width: 800px;
        }

        .header {
            text-align: center;
            border-bottom: 3px solid #2563eb;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }

        .header h1 {
            color: #2563eb;
            font-size: 28px;
            margin: 0;
            font-weight: bold;
        }

        .header p {
            color: #6b7280;
            font-size: 16px;
            margin: 10px 0 0 0;
        }

        .ticket-info {
            display: flex;
            justify-content: space-between;
            margin-bottom: 30px;
            flex-wrap: wrap;
        }

        .info-section {
            flex: 1;
            min-width: 200px;
            margin: 10px;
        }

        .info-section h3 {
            color: #374151;
            font-size: 18px;
            margin: 0 0 15px 0;
            border-bottom: 2px solid #e5e7eb;
            padding-bottom: 8px;
        }

        .info-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
            padding: 5px 0;
        }

        .info-label {
            color: #6b7280;
            font-weight: 500;
        }

        .info-value {
            color: #111827;
            font-weight: 600;
        }

        .passengers {
            margin-top: 30px;
        }

        .passenger-card {
            background: #f9fafb;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 15px;
        }

        .passenger-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
        }

        .seat-number {
            background: #2563eb;
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            font-weight: bold;
            font-size: 16px;
        }

        .passenger-details {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
        }

        .qr-section {
            text-align: center;
            margin-top: 30px;
            padding: 20px;
            background: #f9fafb;
            border-radius: 8px;
        }

        .qr-code {
            width: 150px;
            height: 150px;
            margin: 0 auto 15px auto;
            border: 2px solid #e5e7eb;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: white;
        }

        .qr-text {
            color: #6b7280;
            font-size: 14px;
            margin-top: 10px;
        }

        .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            text-align: center;
            color: #6b7280;
            font-size: 14px;
        }

        .status-badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: bold;
            text-transform: uppercase;
        }

        .status-issued {
            background: #dcfce7;
            color: #166534;
        }

        .status-pending {
            background: #fef3c7;
            color: #92400e;
        }

        .price-highlight {
            color: #059669;
            font-weight: bold;
            font-size: 18px;
        }

        .route-info {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 20px;
        }

        .route-info h2 {
            margin: 0 0 10px 0;
            font-size: 24px;
        }

        .route-info p {
            margin: 5px 0;
            opacity: 0.9;
        }
    </style>
</head>
<body>
    <div class="ticket">
        <!-- Header -->
        <div class="header">
            <h1>بلیط سفر</h1>
            <p>شماره بلیط: {{ $ticket_number }}</p>
            <p>تاریخ صدور: {{ $generated_at }}</p>
        </div>

        <!-- Route Information -->
        <div class="route-info">
            <h2>{{ $route->origin_city->name ?? $route->origin }} → {{ $route->destination_city->name ?? $route->destination }}</h2>
            <p>شرکت: {{ $agency->name }}</p>
            <p>نوع وسیله: {{ $trip->vehicle_type->name ?? 'اتوبوس' }}</p>
        </div>

        <!-- Ticket Information -->
        <div class="ticket-info">
            <div class="info-section">
                <h3>اطلاعات سفر</h3>
                <div class="info-row">
                    <span class="info-label">تاریخ حرکت:</span>
                    <span class="info-value">{{ $departure_info['date'] }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">ساعت حرکت:</span>
                    <span class="info-value">{{ $departure_info['time'] }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">ترمینال:</span>
                    <span class="info-value">{{ $departure_info['terminal'] }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">تاریخ رسیدن:</span>
                    <span class="info-value">{{ $arrival_info['date'] }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">ساعت رسیدن:</span>
                    <span class="info-value">{{ $arrival_info['time'] }}</span>
                </div>
            </div>

            <div class="info-section">
                <h3>اطلاعات بلیط</h3>
                <div class="info-row">
                    <span class="info-label">شماره PNR:</span>
                    <span class="info-value">{{ $ticket_number }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">وضعیت:</span>
                    <span class="status-badge status-{{ $booking->status }}">{{ $booking->status }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">روش پرداخت:</span>
                    <span class="info-value">{{ $booking->payment_method === 'wallet' ? 'کیف پول' : 'نقدی' }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">مبلغ کل:</span>
                    <span class="info-value price-highlight">{{ number_format($booking->total_amount) }} افغانی</span>
                </div>
                <div class="info-row">
                    <span class="info-label">تاریخ انقضا:</span>
                    <span class="info-value">{{ $booking->expires_at?->format('Y-m-d H:i') ?? 'نامحدود' }}</span>
                </div>
            </div>
        </div>

        <!-- Passengers -->
        <div class="passengers">
            <h3>اطلاعات مسافران</h3>
            @foreach($passengers as $passenger)
            <div class="passenger-card">
                <div class="passenger-header">
                    <h4>{{ $passenger->passenger_name }}</h4>
                    <span class="seat-number">صندلی {{ $passenger->seat_no }}</span>
                </div>
                <div class="passenger-details">
                    <div class="info-row">
                        <span class="info-label">نام:</span>
                        <span class="info-value">{{ $passenger->passenger_name }}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">جنسیت:</span>
                        <span class="info-value">{{ $passenger->gender_label }}</span>
                    </div>
                    <div class="info-row">
                        <span class="info-label">نوع مسافر:</span>
                        <span class="info-value">{{ $passenger->passenger_type_label }}</span>
                    </div>
                    @if($passenger->phone)
                    <div class="info-row">
                        <span class="info-label">تلفن:</span>
                        <span class="info-value">{{ $passenger->phone }}</span>
                    </div>
                    @endif
                    @if($passenger->id_document)
                    <div class="info-row">
                        <span class="info-label">شماره شناسنامه:</span>
                        <span class="info-value">{{ $passenger->id_document }}</span>
                    </div>
                    @endif
                    <div class="info-row">
                        <span class="info-label">کرایه:</span>
                        <span class="info-value price-highlight">{{ number_format($passenger->fare_amount) }} افغانی</span>
                    </div>
                </div>
            </div>
            @endforeach
        </div>

        <!-- QR Code -->
        <div class="qr-section">
            <div class="qr-code">
                <!-- QR Code will be generated here -->
                <div style="font-size: 12px; color: #6b7280;">
                    QR Code<br>
                    {{ $ticket_number }}
                </div>
            </div>
            <div class="qr-text">
                برای تأیید بلیط، این کد را اسکن کنید
            </div>
        </div>

        <!-- Footer -->
        <div class="footer">
            <p>این بلیط معتبر است و باید در زمان سفر همراه مسافر باشد</p>
            <p>برای اطلاعات بیشتر با {{ $agency->name }} تماس بگیرید</p>
            <p>تولید شده در {{ $generated_at }}</p>
        </div>
    </div>
</body>
</html>

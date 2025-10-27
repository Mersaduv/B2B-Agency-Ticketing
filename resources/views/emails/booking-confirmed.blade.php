<!DOCTYPE html>
<html>
<head>
    <title>Booking Confirmed</title>
    <meta charset="utf-8">
</head>
<body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px;">
    <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <h2 style="color: #28a745; text-align: center;">بلیت شما تأیید شد</h2>

        <p>سلام {{ $user->name }},</p>

        <p>بلیت شما با موفقیت تأیید شد.</p>

        <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="margin-top: 0;">جزئیات بلیت:</h3>
            <p><strong>شماره بلیت:</strong> {{ $booking->booking_reference }}</p>
            <p><strong>PNR:</strong> {{ $booking->pnr_code ?? $booking->pnr ?? 'نامشخص' }}</p>
            <p><strong>نام مسافر:</strong> {{ $booking->passenger_name }}</p>
            <p><strong>مبلغ:</strong> {{ number_format($booking->final_amount) }} افغانی</p>
            <p><strong>وضعیت:</strong> تأیید شده</p>
        </div>

        <p>با تشکر،<br>تیم پشتیبانی</p>
    </div>
</body>
</html>

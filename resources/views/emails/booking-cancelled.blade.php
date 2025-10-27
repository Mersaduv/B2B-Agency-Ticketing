<!DOCTYPE html>
<html>
<head>
    <title>Booking Cancelled</title>
    <meta charset="utf-8">
</head>
<body style="font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 20px;">
    <div style="max-width: 600px; margin: 0 auto; background-color: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
        <h2 style="color: #dc3545; text-align: center;">بلیت شما لغو شد</h2>

        <p>سلام {{ $user->name }},</p>

        <p>بلیت شما لغو شد.</p>

        <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3 style="margin-top: 0;">جزئیات بلیت:</h3>
            <p><strong>شماره بلیت:</strong> {{ $booking->booking_reference }}</p>
            <p><strong>PNR:</strong> {{ $booking->pnr_code ?? $booking->pnr ?? 'نامشخص' }}</p>
            <p><strong>نام مسافر:</strong> {{ $booking->passenger_name }}</p>
            <p><strong>مبلغ:</strong> {{ number_format($booking->final_amount) }} افغانی</p>
            <p><strong>وضعیت:</strong> لغو شده</p>
            @if($booking->cancellation_reason)
            <p><strong>دلیل لغو:</strong> {{ $booking->cancellation_reason }}</p>
            @endif
        </div>

        @if($booking->refund_amount > 0)
        <div style="background-color: #d4edda; padding: 15px; border-radius: 5px; margin: 20px 0; border: 1px solid #c3e6cb;">
            <p style="margin: 0; color: #155724;"><strong>مبلغ بازپرداخت:</strong> {{ number_format($booking->refund_amount) }} افغانی</p>
        </div>
        @endif

        <p>با تشکر،<br>تیم پشتیبانی</p>
    </div>
</body>
</html>

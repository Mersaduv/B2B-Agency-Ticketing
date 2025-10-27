<!DOCTYPE html>
<html dir="rtl" lang="fa">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>درخواست کریدیت رد شد</title>
    <style>
        body {
            font-family: 'Tahoma', Arial, sans-serif;
            direction: rtl;
            text-align: right;
            background-color: #f8f9fa;
            margin: 0;
            padding: 20px;
        }
        .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #dc3545 0%, #c82333 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }
        .content {
            padding: 30px;
        }
        .info-box {
            background-color: #f8d7da;
            border: 1px solid #f5c6cb;
            border-radius: 6px;
            padding: 20px;
            margin: 20px 0;
        }
        .amount {
            font-size: 24px;
            font-weight: bold;
            color: #dc3545;
        }
        .footer {
            background-color: #f8f9fa;
            padding: 20px;
            text-align: center;
            color: #6c757d;
            font-size: 14px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>❌ درخواست کریدیت رد شد</h1>
            <p>درخواست کریدیت شما رد شد</p>
        </div>

        <div class="content">
            <p>سلام {{ $user->name }}،</p>

            <p>متأسفانه درخواست کریدیت کیف پول آژانس شما رد شد.</p>

            <div class="info-box">
                <h3>جزئیات درخواست:</h3>
                <p><strong>شماره درخواست:</strong> #{{ $topupRequest->id }}</p>
                <p><strong>مبلغ:</strong> <span class="amount">{{ number_format($topupRequest->amount, 0) }} افغانی</span></p>
                <p><strong>تاریخ رد:</strong> {{ $topupRequest->processed_at->format('Y/m/d H:i') }}</p>
                <p><strong>رد کننده:</strong> {{ $rejector->name }}</p>
                <p><strong>دلیل رد:</strong> {{ $reason }}</p>
            </div>

            <p>در صورت نیاز می‌توانید درخواست جدیدی با اطلاعات صحیح ارسال کنید.</p>

            <p>با تشکر،<br>تیم پشتیبانی</p>
        </div>

        <div class="footer">
            <p>این ایمیل به صورت خودکار ارسال شده است. لطفاً پاسخ ندهید.</p>
        </div>
    </div>
</body>
</html>

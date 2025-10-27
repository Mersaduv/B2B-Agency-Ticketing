<!DOCTYPE html>
<html dir="rtl" lang="fa">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>درخواست کریدیت جدید</title>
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
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
        }
        .content {
            padding: 30px;
        }
        .info-box {
            background-color: #f8f9fa;
            border: 1px solid #e9ecef;
            border-radius: 6px;
            padding: 20px;
            margin: 20px 0;
        }
        .amount {
            font-size: 24px;
            font-weight: bold;
            color: #28a745;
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
            <h1>درخواست کریدیت جدید</h1>
            <p>درخواست کریدیت کیف پول شما ثبت شد</p>
        </div>

        <div class="content">
            <p>سلام {{ $user->name }}،</p>

            <p>درخواست کریدیت کیف پول آژانس شما با موفقیت ثبت شد و در انتظار بررسی است.</p>

            <div class="info-box">
                <h3>جزئیات درخواست:</h3>
                <p><strong>شماره درخواست:</strong> #{{ $topupRequest->id }}</p>
                <p><strong>مبلغ:</strong> <span class="amount">{{ number_format($topupRequest->amount, 0) }} افغانی</span></p>
                <p><strong>اولویت:</strong>
                    @if($topupRequest->priority === 'urgent')
                        فوری
                    @elseif($topupRequest->priority === 'high')
                        بالا
                    @elseif($topupRequest->priority === 'normal')
                        عادی
                    @else
                        پایین
                    @endif
                </p>
                <p><strong>تاریخ ثبت:</strong> {{ $topupRequest->created_at->format('Y/m/d H:i') }}</p>
                @if($topupRequest->notes)
                    <p><strong>یادداشت:</strong> {{ $topupRequest->notes }}</p>
                @endif
            </div>

            <p>درخواست شما در حال بررسی است و به زودی نتیجه آن به شما اطلاع داده خواهد شد.</p>

            <p>با تشکر،<br>تیم پشتیبانی</p>
        </div>

        <div class="footer">
            <p>این ایمیل به صورت خودکار ارسال شده است. لطفاً پاسخ ندهید.</p>
        </div>
    </div>
</body>
</html>

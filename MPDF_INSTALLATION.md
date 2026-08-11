# راهنمای نصب Mpdf

## تغییرات انجام شده

کتابخانه `barryvdh/laravel-dompdf` با `mpdf/mpdf` جایگزین شد که پشتیبانی بهتری از فارسی و RTL دارد.

## مراحل نصب

1. **حذف کتابخانه قدیمی:**
```bash
composer remove barryvdh/laravel-dompdf
```

2. **نصب کتابخانه جدید:**
```bash
composer require mpdf/mpdf
```

3. **ایجاد پوشه temp برای Mpdf:**
```bash
mkdir -p storage/app/temp
```

یا در Windows:
```cmd
mkdir storage\app\temp
```

4. **اجرای دستورات Laravel:**
```bash
php artisan config:clear
php artisan cache:clear
php artisan view:clear
```

## تغییرات در کد

- فایل `app/Http/Controllers/Agency/BookingController.php` به‌روزرسانی شد
- فایل `app/Jobs/GenerateTicketPdf.php` به‌روزرسانی شد
- فایل `composer.json` به‌روزرسانی شد

## مزایای Mpdf

- ✅ پشتیبانی عالی از فارسی و RTL
- ✅ اتصال صحیح کاراکترهای فارسی
- ✅ بدون نیاز به تنظیمات اضافی
- ✅ استفاده گسترده در پروژه‌های فارسی
- ✅ سرعت بهتر در تولید PDF

## تست

بعد از نصب، یک بلیط PDF تولید کنید و مطمئن شوید که:
- متن‌های فارسی به درستی نمایش داده می‌شوند
- کاراکترها به هم متصل هستند
- چیدمان RTL درست است


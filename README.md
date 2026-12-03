![Laravel Logo](https://raw.githubusercontent.com/laravel/art/master/logo-lockup/5%20SVG/2%20CMYK/1%20Full%20Color/laravel-logolockup-cmyk-red.svg)

![Build Status](https://github.com/laravel/framework/workflows/tests/badge.svg)![Total Downloads](https://img.shields.io/packagist/dt/laravel/framework)![Latest Stable Version](https://img.shields.io/packagist/v/laravel/framework)![License](https://img.shields.io/packagist/l/laravel/framework)

## About Laravel

Laravel is a web application framework with expressive, elegant syntax. We believe development must be an enjoyable and creative experience to be truly fulfilling. Laravel takes the pain out of development by easing common tasks used in many web projects, such as:

- [Simple, fast routing engine](https://laravel.com/docs/routing).
- [Powerful dependency injection container](https://laravel.com/docs/container).
- Multiple back-ends for [session](https://laravel.com/docs/session) and [cache](https://laravel.com/docs/cache) storage.
- Expressive, intuitive [database ORM](https://laravel.com/docs/eloquent).
- Database agnostic [schema migrations](https://laravel.com/docs/migrations).
- [Robust background job processing](https://laravel.com/docs/queues).
- [Real-time event broadcasting](https://laravel.com/docs/broadcasting).

Laravel is accessible, powerful, and provides tools required for large, robust applications.

## Learning Laravel

Laravel has the most extensive and thorough [documentation](https://laravel.com/docs) and video tutorial library of all modern web application frameworks, making it a breeze to get started with the framework.

You may also try the [Laravel Bootcamp](https://bootcamp.laravel.com), where you will be guided through building a modern Laravel application from scratch.

If you don't feel like reading, [Laracasts](https://laracasts.com) can help. Laracasts contains thousands of video tutorials on a range of topics including Laravel, modern PHP, unit testing, and JavaScript. Boost your skills by digging into our comprehensive video library.

## Laravel Sponsors

We would like to extend our thanks to the following sponsors for funding Laravel development. If you are interested in becoming a sponsor, please visit the [Laravel Partners program](https://partners.laravel.com).

### Premium Partners

- **[Vehikl](https://vehikl.com)**
- **[Tighten Co.](https://tighten.co)**
- **[Kirschbaum Development Group](https://kirschbaumdevelopment.com)**
- **[64 Robots](https://64robots.com)**
- **[Curotec](https://www.curotec.com/services/technologies/laravel)**
- **[DevSquad](https://devsquad.com/hire-laravel-developers)**
- **[Redberry](https://redberry.international/laravel-development)**
- **[Active Logic](https://activelogic.com)**

## Contributing

Thank you for considering contributing to the Laravel framework! The contribution guide can be found in the [Laravel documentation](https://laravel.com/docs/contributions).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

If you discover a security vulnerability within Laravel, please send an e-mail to Taylor Otwell via [taylor@laravel.com](mailto:taylor@laravel.com). All security vulnerabilities will be promptly addressed.

## License

The Laravel framework is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).

php artisan config:clear ; php artisan cache:clear ; php artisan route:clear 

## مستندات پروژه

- **[راهنمای کامل معرفی پروژه (انسانی + تخصصی + نمودار)](docs/PROJECT_GUIDE.md)**
- [بررسی کامل سه پنل + فازبندی تکمیل](docs/PROJECT_AUDIT.md)
- [بررسی سلامت بعد از FK](docs/FK_OPS_HEALTH_CHECK.md)
- [گزارش پوشش عملیات سیستم](docs/SYSTEM_OPERATION_REPORT.md)
- [شهرها و مسیرها](docs/CITIES_AND_ROUTES.md)

## حساب‌های تست

پس از `php artisan migrate:fresh --seed`:

| پنل             | ایمیل                                                   | رمز      |
| --------------- | ------------------------------------------------------- | -------- |
| ++***Admin***++ | [superadmin@example.com](mailto:superadmin@example.com) | password |
| Agency          | [agency@test.com](mailto:agency@test.com)               | password |
| Transport       | [transport@test.com](mailto:transport@test.com)         | password |

داده‌های دمو هماهنگ (`CoordinatedDemoSeeder`): شهرهای افغانستان، ناوگان/مسیر/ترمینال واقعی، **۱۴ روز گذشته + امروز + ۱۴ روز آینده** با بلیت/کیف‌پول/تسویه/مانیفست هم‌تراز بین سه پنل (بدون PerfCity). هر روز هنگام seed اعتبارسنجی می‌شود.

### صف Laravel (الزامی برای نوتیف/PDF)

```bash
php artisan queue:work --tries=3
```

`QUEUE_CONNECTION=database` — جاب‌های تأیید/لغو بلیت و کش PDF در پس‌زمینه اجرا می‌شوند. بدون worker، جاب‌ها در جدول `jobs` می‌مانند.

### تست سریع صدور بلیت (آژانس)

1. ورود با `agency@test.com` / `password`
2. صدور بلیت → جستجو مثلاً مبدا **کابل** مقصد **هرات** (یا مزار شریف / قندهار / جلال‌آباد)
3. تاریخ امروز یا هر روز تا ۳۰ روز آینده را انتخاب کنید
4. صندلی انتخاب و بلیت صادر کنید (موجودی کیف پول کافی است)


# شهرها و مسیرها — مستند Sync داده

## نمای کلی

سیستم مسیرهای حمل‌ونقل از **شناسه شهر (city ID)** استفاده می‌کند، نه نام رشته‌ای.

```
provinces (ولایت‌ها)
    └── cities (شهرها) ← province_id + province (legacy string)
            └── routes.origin_city_id / routes.destination_city_id
```

## منبع داده شهرها

| فایل | نقش |
|------|-----|
| `database/data/afghanistan_cities.php` | منبع اصلی — لیست شهرهای افغانستان |
| `database/seeders/ProvinceSeeder.php` | ۳۴ ولایت — sync با `updateOrCreate` روی `code` |
| `database/seeders/CitySeeder.php` | شهرها — sync با `updateOrCreate` روی `code` |

### فیلدهای جدول `cities`

| ستون | توضیح |
|------|--------|
| `id` | PK — در `routes.origin_city_id` / `destination_city_id` ذخیره می‌شود |
| `code` | کد یکتا (مثلاً `KBL`, `HRT`, `HRT-GRY`) — کلید sync |
| `name` | نام فارسی/دری |
| `name_en` | نام انگلیسی |
| `province_id` | FK → `provinces.id` |
| `province` | نام ولایت (رشته — سازگاری با کد قدیمی) |
| `latitude`, `longitude` | مختصات |
| `is_active` | نمایش در autocomplete |

### فیلدهای جدول `routes`

| ستون | توضیح |
|------|--------|
| `origin_city_id` | FK → cities.id (شهر مبدا) |
| `destination_city_id` | FK → cities.id (شهر مقصد) |
| `company_id` | FK → companies.id |
| `distance_km` | فاصله کیلومتر |
| `estimated_duration_min` | مدت سفر (دقیقه) — UI ساعت را تبدیل می‌کند |

## Sync داده

### اجرای seed

```bash
php artisan db:seed --class=ProvinceSeeder --force
php artisan db:seed --class=CitySeeder --force
php artisan db:seed --class=TransportFleetSeeder --force
```

`CitySeeder` برای هر رکورد در `afghanistan_cities.php`:
1. ولایت را با `province_code` پیدا می‌کند
2. `City::updateOrCreate(['code' => ...])` — idempotent و قابل تکرار
3. `province_id` و `province` (string) را set می‌کند

### Seed ناوگان (TransportFleetSeeder)

وابسته به `transport@test.com`:

- **۵ راننده** — active/inactive، گواهینامه نزدیک انقضا، سناریوهای مختلف
- **۴ اتوبوس** — VIP/Regular/Semi-VIP، active/maintenance/inactive
- **۸ مسیر** — کابل-هرات، کابل-مزار، ... با `origin_city_id` / `destination_city_id`

## API شهرها

| Endpoint | کاربرد |
|----------|--------|
| `GET /api/cities` | همه شهرهای فعال |
| `GET /api/cities/search?q=هرات` | جستجو |

پاسخ هر شهر:

```json
{
  "id": 2,
  "name": "هرات",
  "name_en": "Herat",
  "province": "هرات",
  "province_id": 2,
  "display_label": "هرات"
}
```

## نمایش برچسب شهر (رفع باگ «هرات - هرات»)

کلاس `App\Support\CityDisplay`:

- اگر `name === province` (مرکز ولایت) → فقط **نام شهر** (مثلاً «هرات»)
- در غیر این صورت → **«نام شهر (ولایت)»** (مثلاً «غوریان (هرات)»)

## فرم مسیر (Frontend)

- کامپوننت: `resources/js/Components/CityAutocomplete.jsx`
- مقدار ارسالی: `origin_city_id` / `destination_city_id` (عدد — ID شهر)
- جستجو روی: `name`, `name_en`, `province`, `display_label`

## افزودن شهر جدید

1. رکورد جدید در `database/data/afghanistan_cities.php`
2. `php artisan db:seed --class=CitySeeder --force`
3. شهر در autocomplete ظاهر می‌شود (نیازی به deploy frontend نیست)

## دیاگرام جریان ذخیره مسیر

```
[فرم Create/Edit]
    origin_city_id: 1 (کابل)
    destination_city_id: 2 (هرات)
         ↓ POST/PUT
[RouteController::store/update]
    validation: exists:cities,id
         ↓
[routes table]
    origin_city_id = 1
    destination_city_id = 2
         ↓
[Route Model]
    originCity() → City id=1
    destinationCity() → City id=2
    route_name → "کابل ← هرات"
```

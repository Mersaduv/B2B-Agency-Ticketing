# رفع باگ تنظیمات صندلی‌ها در سیستم بلیط‌دهی

## مشکل
هنگامی که شرکت ترانسپورتی در Modal "مدیریت صندلی‌ها" قیمت و وضعیت هر صندلی را تنظیم می‌کرد، این تنظیمات فقط در state نگه داشته می‌شدند و هنگام ایجاد سفر به دیتابیس ذخیره نمی‌شدند. در نتیجه، در فرم صدور بلیط آژانس، قیمت‌ها و وضعیت‌های تنظیم شده نمایش داده نمی‌شد.

## راه‌حل

### 1. تغییرات Frontend (Create.jsx)

**ارسال تنظیمات صندلی‌ها به backend:**
```javascript
// در handleSubmit
const submitData = {
    ...formData,
    status: 'published',
    available_seats: formData.total_seats,
    seat_config: formData.seatConfig || {} // ✅ اضافه شد
};
```

### 2. تغییرات Backend (TripController.php)

**الف. اضافه کردن Validation:**
```php
'seat_config' => 'nullable|array',
'seat_config.*' => 'nullable|array',
'seat_config.*.price' => 'nullable|numeric|min:0',
'seat_config.*.type' => 'nullable|string|in:standard,vip,premium,accessible',
'seat_config.*.status' => 'nullable|string|in:free,blocked',
```

**ب. اعمال تنظیمات در createSeatsForTrip:**
```php
private function createSeatsForTrip(Trip $trip, int $totalSeats, float $basePrice, array $seatConfig = []): void
{
    // ...
    
    // Check if this seat has custom configuration
    $customConfig = $seatConfig[$seatNumber] ?? $seatConfig[(string)$seatNumber] ?? null;
    
    // Use custom settings if available
    $finalSeatType = $customConfig['type'] ?? $seatType;
    $finalStatus = $customConfig['status'] ?? 'free';
    $finalPrice = isset($customConfig['price']) ? (float)$customConfig['price'] : ($basePrice + ...);
    
    TripSeat::create([
        'trip_id' => $trip->id,
        'seat_no' => $seatNumber,
        'status' => $finalStatus, // ✅ استفاده از وضعیت تنظیم شده
        'seat_metadata' => [
            'type' => $finalSeatType, // ✅ استفاده از نوع تنظیم شده
            'price' => $finalPrice,   // ✅ استفاده از قیمت تنظیم شده
            // ...
        ]
    ]);
}
```

**ج. به‌روزرسانی updateSeatMap:**
```php
'seats.*.status' => 'required|in:free,hold,paid,booked,blocked', // ✅ اضافه شدن 'paid'
```

### 3. API getSeats (BookingController.php)

این API قبلاً درست کار می‌کرد:
```php
'price' => $metadata['price'] ?? $trip->base_price ?? 0, // ✅ قیمت از seat_metadata
'status' => $tripSeat->status, // ✅ وضعیت از status
```

## جریان کار

### مرحله 1: تنظیم صندلی‌ها در Modal
```
کاربر روی "مدیریت صندلی‌ها" کلیک می‌کند
    ↓
Modal باز می‌شود با SeatMap
    ↓
کاربر روی صندلی کلیک می‌کند
    ↓
قیمت، نوع و وضعیت را تنظیم می‌کند
    ↓
تغییرات در formData.seatConfig ذخیره می‌شوند
```

### مرحله 2: ایجاد سفر
```
کاربر فرم را submit می‌کند
    ↓
seatConfig همراه با بقیه داده‌ها ارسال می‌شود
    ↓
Backend تنظیمات را می‌خواند
    ↓
هنگام ایجاد trip_seats، تنظیمات اعمال می‌شوند
    ↓
قیمت در seat_metadata->price ذخیره می‌شود
    ↓
وضعیت در status ذخیره می‌شود
```

### مرحله 3: نمایش در فرم آژانس
```
آژانس سفر را جستجو می‌کند
    ↓
API /agency/bookings/trips/{trip}/seats صدا زده می‌شود
    ↓
قیمت از seat_metadata->price خوانده می‌شود
    ↓
در SeatMap نمایش داده می‌شود
    ↓
هنگام انتخاب صندلی، قیمت در selectedSeats حفظ می‌شود
```

## فایل‌های تغییر یافته

1. ✅ `resources/js/Pages/Transport/Trips/Create.jsx`
   - اضافه شدن `seat_config` به submitData

2. ✅ `app/Http/Controllers/Transport/TripController.php`
   - اضافه شدن validation برای seat_config
   - اصلاح createSeatsForTrip برای اعمال تنظیمات
   - اضافه شدن 'paid' به validation updateSeatMap

3. ✅ `resources/js/Pages/Transport/Trips/SeatMap.jsx`
   - ایجاد صفحه مستقل برای مدیریت صندلی‌ها (اختیاری)

## تست

برای تست کارکرد:
1. ایجاد یک سفر جدید
2. در Step 2، روی "مدیریت صندلی‌ها" کلیک کنید
3. چند صندلی را با قیمت‌های مختلف و وضعیت‌های مختلف تنظیم کنید
4. سفر را ایجاد کنید
5. در پنل آژانس، همان سفر را جستجو کنید
6. بررسی کنید که قیمت‌ها و وضعیت‌های تنظیم شده نمایش داده می‌شوند

## نتیجه

✅ تنظیمات صندلی‌ها (قیمت، نوع، وضعیت) در دیتابیس ذخیره می‌شوند
✅ در فرم صدور بلیط آژانس، قیمت‌ها و وضعیت‌ها به درستی نمایش داده می‌شوند
✅ هر صندلی می‌تواند قیمت و وضعیت خاص خود را داشته باشد


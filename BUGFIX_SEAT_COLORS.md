# باگ رنگ‌های صندلی‌ها - رفع شده ✅

## مشکل

همه صندلی‌ها زرد (رزرو شده) نمایش داده می‌شدند، هم آن‌هایی که پرداخت شده بودند و هم آن‌هایی که پرداخت نشده بودند.

## علت

1. **در پایگاه داده**: تمام صندلی‌ها وضعیت `booked` داشتند، نه `hold` یا `paid`
2. **در کد SeatMap**: ترتیب بررسی وضعیت‌ها اشتباه بود (اول `hold` بعد `paid`)

## تغییرات اعمال شده

### 1. به‌روزرسانی داده‌های پایگاه داده

```sql
-- تبدیل صندلی‌های pending به hold
UPDATE trip_seats ts 
JOIN bookings b ON ts.booking_id = b.id 
SET ts.status = 'hold' 
WHERE b.status = 'pending' AND ts.status = 'booked';

-- تبدیل صندلی‌های confirmed به paid
UPDATE trip_seats ts 
JOIN bookings b ON ts.booking_id = b.id 
SET ts.status = 'paid' 
WHERE b.status = 'confirmed' AND ts.status = 'booked';

-- آزاد کردن صندلی‌های لغو شده
UPDATE trip_seats ts 
JOIN bookings b ON ts.booking_id = b.id 
SET ts.status = 'free', ts.booking_id = NULL 
WHERE b.status = 'cancelled' AND ts.status = 'booked';
```

**نتیجه:**
- ✅ 11 صندلی با booking های `pending` → `hold`
- ✅ 11 صندلی با booking های `confirmed` → `paid`

### 2. اصلاح کد SeatMap.jsx

**قبل:**
```jsx
if (seat.status === 'hold' || seat.status === 'reserved') return '...'; // زرد
if (seat.status === 'paid') return '...'; // آبی
if (seat.status === 'booked') return '...'; // زرد (اشتباه!)
```

**بعد:**
```jsx
// IMPORTANT: Check paid FIRST
if (seat.status === 'paid') return 'bg-blue-400 text-blue-900 border-blue-500'; // آبی
if (seat.status === 'booked') return 'bg-blue-400 text-blue-900 border-blue-500'; // آبی (legacy)
if (seat.status === 'hold' || seat.status === 'reserved') return 'bg-yellow-400 text-yellow-900 border-yellow-500'; // زرد
```

### 3. به‌روزرسانی Trip model

`updateSeatAvailability()` حالا بر اساس وضعیت‌های TripSeat کار می‌کند:

```php
public function updateSeatAvailability(): void
{
    $paidSeats = $this->tripSeats()->where('status', 'paid')->count();
    $holdSeats = $this->tripSeats()->where('status', 'hold')->count();
    $bookedSeats = $this->tripSeats()->where('status', 'booked')->count(); // legacy
    
    $occupiedSeats = $paidSeats + $bookedSeats;
    $reservedSeats = $holdSeats;

    $this->update([
        'available_seats' => $this->total_seats - $occupiedSeats - $reservedSeats,
        'reserved_seats' => $reservedSeats,
    ]);
}
```

### 4. ایجاد Command برای به‌روزرسانی

```php
php artisan trip:update-seat-availability
```

این دستور تعداد صندلی‌های موجود و رزرو شده را برای همه سفرها به‌روز می‌کند.

## رنگ‌بندی نهایی

| وضعیت | رنگ | معنی |
|-------|-----|------|
| `free` | 🟢 سبز روشن | صندلی آزاد |
| `hold` | 🟡 زرد پررنگ | بلیط ایجاد شده اما پرداخت نشده |
| `paid` | 🔵 آبی پررنگ | بلیط تأیید و پرداخت شده |
| `booked` | 🔵 آبی پررنگ | (Legacy) بلیط تأیید شده |

## نتیجه

✅ مشکل برطرف شد
✅ صندلی‌های پرداخت شده: آبی پررنگ
✅ صندلی‌های رزرو شده: زرد پررنگ
✅ صندلی‌های آزاد: سبز روشن

## فایل‌های تغییر یافته

1. ✅ `resources/js/Components/SeatMap.jsx` - اصلاح ترتیب و رنگ‌ها
2. ✅ `app/Models/Trip.php` - به‌روزرسانی updateSeatAvailability
3. ✅ `app/Console/Commands/UpdateTripSeatAvailability.php` - command جدید

## دستورات اجرا شده

```bash
# تبدیل وضعیت‌ها در پایگاه داده
mysql> UPDATE trip_seats ...

# به‌روزرسانی تعداد صندلی‌ها
php artisan trip:update-seat-availability
```


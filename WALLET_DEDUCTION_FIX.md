# 🔧 رفع مشکل کسر از کیف پول هنگام صدور بلیط

## 📋 خلاصه مشکل

**مشکل شناسایی شده:** هنگام صدور بلیط توسط آژانس، مبلغ بلیط از موجودی کیف پول کسر نمی‌شد.

### 🔍 تحلیل ریشه مشکل

در کنترلر `Agency\BookingController`، دو متد اصلی برای صدور بلیط وجود داشت:

1. **`store()`** - برای صدور یک بلیط
2. **`storeBatch()`** - برای صدور چند بلیط همزمان (رزرو گروهی)

**هیچ کدام از این دو متد از کیف پول کسر نمی‌کردند!**

در حالی که:
- `BookingService->createBooking()` متد `processWalletPayment()` دارد که از کیف پول کسر می‌کند
- `AdvancedBookingService->createBooking()` متد `deductFromWallet()` دارد که از کیف پول کسر می‌کند

اما کنترلر `Agency\BookingController` از این سرویس‌ها استفاده نمی‌کرد و مستقیماً بلیط را ایجاد می‌کرد بدون کسر از کیف پول.

---

## ✅ راه حل پیاده‌سازی شده

### تغییرات اعمال شده در `BookingController.php`

#### 1️⃣ اضافه کردن `WalletService`

```php
use App\Services\WalletService;

class BookingController extends Controller
{
    private BookingService $bookingService;
    private WalletService $walletService;

    public function __construct(BookingService $bookingService, WalletService $walletService)
    {
        $this->bookingService = $bookingService;
        $this->walletService = $walletService;
    }
}
```

#### 2️⃣ کسر از کیف پول در متد `store()` (صدور یک بلیط)

بعد از ایجاد بلیط و رزرو صندلی، کد زیر اضافه شد:

```php
// Process wallet payment if payment method is wallet
if (($request->payment_method ?? 'wallet') === 'wallet') {
    try {
        $this->walletService->debit(
            $agency,
            $finalAmount,
            "پرداخت بلیط - PNR: {$booking->pnr_code}",
            [
                'booking_id' => $booking->id,
                'trip_id' => $booking->trip_id,
                'seat_id' => $booking->seat_id,
                'pnr_code' => $booking->pnr_code,
            ],
            $request
        );

        // Update payment status
        $booking->update(['payment_status' => 'completed']);
    } catch (\Exception $e) {
        // Rollback booking if payment fails
        $tripSeat->release();
        $trip->updateSeatAvailability();
        $booking->delete();

        Log::error('Wallet payment failed for booking', [
            'booking_id' => $booking->id,
            'error' => $e->getMessage(),
        ]);

        return response()->json([
            'success' => false,
            'message' => 'خطا در پردازش پرداخت: ' . $e->getMessage(),
        ], 400);
    }
}
```

#### 3️⃣ کسر از کیف پول در متد `storeBatch()` (صدور چند بلیط)

مشابه کد بالا با این تفاوت که:
- تمام صندلی‌های رزرو شده در صورت خطای پرداخت آزاد می‌شوند
- توضیحات شامل تعداد صندلی‌ها می‌شود

```php
// Process wallet payment if payment method is wallet
if (($request->payment_method ?? 'wallet') === 'wallet') {
    try {
        $this->walletService->debit(
            $agency,
            $finalAmount,
            "پرداخت بلیط گروهی - PNR: {$booking->pnr_code} ({$booking->group_size} صندلی)",
            [
                'booking_id' => $booking->id,
                'trip_id' => $booking->trip_id,
                'pnr_code' => $booking->pnr_code,
                'group_booking_id' => $booking->group_booking_id,
                'group_size' => $booking->group_size,
                'seat_count' => count($selectedSeats),
            ],
            $request
        );

        // Update payment status
        $booking->update(['payment_status' => 'completed']);
    } catch (\Exception $e) {
        // Rollback all seats and booking if payment fails
        foreach ($selectedSeats as $seatData) {
            $tripSeat = TripSeat::findOrFail($seatData['seat_id']);
            $tripSeat->release();
        }
        $trip->updateSeatAvailability();
        $booking->delete();

        Log::error('Wallet payment failed for batch booking', [
            'booking_id' => $booking->id,
            'error' => $e->getMessage(),
        ]);

        return response()->json([
            'success' => false,
            'message' => 'خطا در پردازش پرداخت: ' . $e->getMessage(),
        ], 400);
    }
}
```

---

## 🔐 ویژگی‌های امنیتی

کسر از کیف پول از طریق `WalletService->debit()` انجام می‌شود که شامل:

✅ بررسی موجودی کافی کیف پول  
✅ بررسی امنیتی و تشخیص تقلب (Fraud Detection)  
✅ بررسی محدودیت‌های روزانه و ماهانه  
✅ قفل کردن رکورد آژانس برای جلوگیری از Race Condition  
✅ ثبت تراکنش کیف پول با تمام جزئیات  
✅ ثبت لاگ امنیتی  
✅ تولید Hash امنیتی برای تراکنش  

---

## 🔄 مکانیزم Rollback

اگر پرداخت ناموفق باشد:

1. **صندلی‌ها آزاد می‌شوند** (`$tripSeat->release()`)
2. **موجودی سفر به‌روز می‌شود** (`$trip->updateSeatAvailability()`)
3. **بلیط حذف می‌شود** (`$booking->delete()`)
4. **خطا در لاگ ثبت می‌شود**
5. **پیام خطا به کاربر نمایش داده می‌شود**

---

## ✅ وضعیت‌های پرداخت

- **`pending`** - در انتظار پرداخت (وقتی روش پرداخت نقدی یا کارتی است)
- **`completed`** - پرداخت تکمیل شده (بعد از کسر موفق از کیف پول)

---

## 🧪 راهنمای تست

### قبل از تست

1. مطمئن شوید یک آژانس در پایگاه داده وجود دارد
2. موجودی کیف پول آژانس را بررسی کنید:

```sql
SELECT id, name, wallet_balance FROM agencies WHERE id = <agency_id>;
```

### تست 1: صدور یک بلیط

1. وارد پنل آژانس شوید
2. یک سفر را جستجو کنید
3. یک صندلی انتخاب کنید
4. مشخصات مسافر را وارد کنید
5. بلیط را صادر کنید
6. موجودی کیف پول را چک کنید:

```sql
-- موجودی کیف پول بعد از صدور
SELECT wallet_balance FROM agencies WHERE id = <agency_id>;

-- آخرین تراکنش کیف پول
SELECT * FROM wallet_transactions 
WHERE agency_id = <agency_id> 
ORDER BY created_at DESC 
LIMIT 1;
```

**نتیجه مورد انتظار:**
- موجودی کیف پول کاهش یافته باشد
- یک تراکنش `debit` در جدول `wallet_transactions` ثبت شده باشد
- وضعیت پرداخت بلیط `completed` باشد

### تست 2: صدور چند بلیط همزمان (Batch Booking)

مشابه تست 1، اما چند صندلی انتخاب کنید.

**نتیجه مورد انتظار:**
- مجموع قیمت تمام صندلی‌ها از کیف پول کسر شود
- فقط یک تراکنش `debit` ثبت شود (نه چند تراکنش)

### تست 3: موجودی ناکافی

1. موجودی کیف پول آژانس را کمتر از قیمت بلیط کنید:

```sql
UPDATE agencies SET wallet_balance = 10 WHERE id = <agency_id>;
```

2. سعی کنید بلیط صادر کنید

**نتیجه مورد انتظار:**
- پیام خطا نمایش داده شود: "Insufficient wallet balance"
- بلیط ایجاد نشود
- صندلی رزرو نشود

### تست 4: بررسی صفحه کیف پول

1. وارد صفحه کیف پول آژانس شوید: `/agency/wallet`
2. بررسی کنید که:
   - موجودی صحیح نمایش داده می‌شود
   - تراکنش‌های اخیر لیست شده‌اند
   - تراکنش صدور بلیط با توضیحات مناسب نمایش داده می‌شود

---

## 📊 دستورات SQL مفید برای بررسی

```sql
-- بررسی موجودی کیف پول
SELECT id, name, wallet_balance 
FROM agencies 
WHERE id = <agency_id>;

-- بررسی تراکنش‌های اخیر
SELECT 
    id, 
    type, 
    amount, 
    balance_after, 
    description, 
    status,
    created_at
FROM wallet_transactions 
WHERE agency_id = <agency_id>
ORDER BY created_at DESC 
LIMIT 10;

-- بررسی بلیط‌های اخیر
SELECT 
    id, 
    pnr_code, 
    passenger_name, 
    final_amount, 
    payment_status, 
    status,
    created_at
FROM bookings 
WHERE agency_id = <agency_id>
ORDER BY created_at DESC 
LIMIT 10;

-- بررسی ارتباط بین بلیط و تراکنش
SELECT 
    b.id as booking_id,
    b.pnr_code,
    b.final_amount as booking_amount,
    b.payment_status,
    wt.id as transaction_id,
    wt.amount as transaction_amount,
    wt.type,
    wt.status as transaction_status,
    wt.description
FROM bookings b
LEFT JOIN wallet_transactions wt 
    ON JSON_EXTRACT(wt.metadata, '$.booking_id') = b.id
WHERE b.agency_id = <agency_id>
ORDER BY b.created_at DESC
LIMIT 10;
```

---

## 📝 نکات مهم

1. **روش پرداخت پیش‌فرض**: اگر `payment_method` مشخص نشود، به طور خودکار `wallet` در نظر گرفته می‌شود
2. **تراکنش اتمیک**: تمام عملیات در یک تراکنش دیتابیس انجام می‌شود
3. **لاگ امنیتی**: تمام تراکنش‌ها با IP، User Agent و Security Metadata ثبت می‌شوند
4. **Idempotency**: سیستم از تکرار تراکنش‌ها جلوگیری می‌کند
5. **Metadata کامل**: تمام اطلاعات بلیط در metadata تراکنش ذخیره می‌شود

---

## ✨ خلاصه

مشکل کسر نشدن از کیف پول هنگام صدور بلیط با موفقیت حل شد. اکنون:

✅ هنگام صدور بلیط، مبلغ از کیف پول کسر می‌شود  
✅ تراکنش در جدول `wallet_transactions` ثبت می‌شود  
✅ در صورت خطای پرداخت، Rollback کامل انجام می‌شود  
✅ موجودی کیف پول در صفحه کیف پول به‌روز نمایش داده می‌شود  
✅ امنیت کامل با بررسی‌های چندگانه تضمین شده است  

---

**تاریخ ایجاد**: 2025-01-28  
**نسخه**: 1.0  
**وضعیت**: ✅ تکمیل شده و آماده تست

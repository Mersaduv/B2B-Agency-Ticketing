# 🐛 رفع باگ‌های کسر از کیف پول

## 📋 باگ‌های گزارش شده

### باگ #1: متن نادرست تراکنش
**مشکل:** وقتی بلیط با یک صندلی ایجاد می‌شد، در تراکنش‌ها "پرداخت بلیط گروهی" نمایش داده می‌شد.

**علت:** منطق تشخیص بلیط گروهی وجود نداشت.

### باگ #2: کسر زودهنگام از کیف پول ⚠️
**مشکل:** بلافاصله بعد از ایجاد بلیط، مبلغ از کیف پول کسر می‌شد، حتی اگر بلیط تایید نشده بود.

**علت:** کد کسر از کیف پول در متدهای `store()` و `storeBatch()` قرار داشت به جای `confirmBooking()`.

---

## ✅ راه حل پیاده‌سازی شده

### 1️⃣ رفع باگ متن تراکنش

در `BookingService::confirmBooking()` منطق زیر اضافه شد:

```php
// Determine if this is a group booking
$isGroupBooking = $booking->group_size > 1 || $booking->booking_type === 'group';

// Create appropriate description
if ($isGroupBooking) {
    $description = "پرداخت بلیط گروهی - PNR: {$booking->pnr_code} ({$booking->group_size} صندلی)";
} else {
    $description = "پرداخت بلیط - PNR: {$booking->pnr_code}";
}
```

**نتیجه:**
- اگر `group_size > 1` یا `booking_type === 'group'` → "پرداخت بلیط گروهی - PNR: XXX (N صندلی)"
- در غیر این صورت → "پرداخت بلیط - PNR: XXX"

---

### 2️⃣ رفع باگ کسر زودهنگام از کیف پول

#### تغییرات در `BookingController.php`

**قبل از اصلاح:**
```php
// در store() و storeBatch()
$tripSeat->book($booking->id);
$trip->updateSeatAvailability();

// ❌ کسر بلافاصله انجام می‌شد
$this->walletService->debit($agency, $finalAmount, ...);
```

**بعد از اصلاح:**
```php
// در store() و storeBatch()
$tripSeat->book($booking->id);
$trip->updateSeatAvailability();

// ✅ فقط یادداشت
// Note: Payment will be processed when booking is confirmed
```

#### تغییرات در `BookingService.php`

**قبل از اصلاح:**
```php
public function createBooking(...) {
    // ...
    $this->processWalletPayment($booking, $agency); // ❌ کسر در زمان ایجاد
    return $booking;
}

public function confirmBooking(...) {
    $booking->confirm();
    $booking->update(['payment_status' => 'completed']); // ❌ فقط وضعیت تغییر می‌کرد
    return $booking;
}
```

**بعد از اصلاح:**
```php
public function createBooking(...) {
    // ...
    // Note: Payment will be processed when booking is confirmed
    return $booking;
}

public function confirmBooking(...) {
    // ✅ کسر از کیف پول در زمان تایید
    if ($booking->payment_method === 'wallet') {
        $this->walletService->debit(
            $booking->agency,
            $booking->final_amount,
            $description,
            [...]
        );
        $booking->update(['payment_status' => 'completed']);
    }
    
    $booking->confirm();
    return $booking;
}
```

---

## 🔄 جریان جدید ایجاد و تایید بلیط

### مرحله 1: ایجاد بلیط (Pending)

```
User → Create Booking
  ↓
BookingController::store() یا storeBatch()
  ↓
- ایجاد رکورد Booking (status: pending)
- رزرو صندلی
- ایجاد PNR و QR Code
  ↓
❌ پرداخت انجام نمی‌شود
✅ کیف پول دست نخورده باقی می‌ماند
```

**وضعیت بلیط:** `pending`  
**وضعیت پرداخت:** `pending`  
**کیف پول:** تغییری نکرده

---

### مرحله 2: تایید بلیط (Confirmed)

```
User → Confirm Booking
  ↓
BookingController::confirm()
  ↓
BookingService::confirmBooking()
  ↓
DB::transaction {
  1. بررسی روش پرداخت
  2. اگر wallet:
     - تشخیص نوع بلیط (عادی/گروهی)
     - کسر از کیف پول با walletService->debit()
     - به‌روزرسانی payment_status به 'completed'
  3. تایید بلیط (status: confirmed)
  4. ثبت confirmed_by
  5. ارسال اعلان تایید
}
```

**وضعیت بلیط:** `confirmed`  
**وضعیت پرداخت:** `completed`  
**کیف پول:** ✅ مبلغ کسر شده

---

## 🛡️ مدیریت خطا

### اگر کیف پول موجودی کافی نداشته باشد:

```php
try {
    $this->walletService->debit(...);
} catch (Exception $e) {
    // خطا ثبت می‌شود
    Log::error('Wallet payment failed during booking confirmation');
    
    // Exception پرتاب می‌شود
    throw new Exception('خطا در پردازش پرداخت: ' . $e->getMessage());
}
```

**نتیجه:**
- تراکنش دیتابیس Rollback می‌شود
- بلیط تایید نمی‌شود
- وضعیت همچنان `pending` می‌ماند
- پیام خطا به کاربر نمایش داده می‌شود

---

## 🧪 راهنمای تست

### تست 1: ایجاد بلیط با یک صندلی

1. موجودی اولیه کیف پول را یادداشت کنید
2. یک بلیط ایجاد کنید
3. **بررسی کنید:**
   - ✅ بلیط ایجاد شده (status: pending)
   - ✅ موجودی کیف پول تغییر نکرده
   - ✅ تراکنشی در کیف پول ثبت نشده

4. بلیط را تایید کنید
5. **بررسی کنید:**
   - ✅ بلیط تایید شده (status: confirmed)
   - ✅ موجودی کیف پول کاهش یافته
   - ✅ یک تراکنش debit با متن "پرداخت بلیط - PNR: XXX" ثبت شده

### تست 2: ایجاد بلیط گروهی (چند صندلی)

1. موجودی اولیه کیف پول را یادداشت کنید
2. چند صندلی را همزمان رزرو کنید
3. **بررسی کنید:**
   - ✅ بلیط ایجاد شده (status: pending, group_size > 1)
   - ✅ موجودی کیف پول تغییر نکرده

4. بلیط را تایید کنید
5. **بررسی کنید:**
   - ✅ بلیط تایید شده
   - ✅ موجودی کیف پول به اندازه مجموع قیمت کاهش یافته
   - ✅ یک تراکنش debit با متن "پرداخت بلیط گروهی - PNR: XXX (N صندلی)" ثبت شده

### تست 3: تایید بلیط با موجودی ناکافی

1. موجودی کیف پول را کمتر از قیمت بلیط کنید:
   ```sql
   UPDATE agencies SET wallet_balance = 10 WHERE id = YOUR_AGENCY_ID;
   ```

2. یک بلیط ایجاد کنید (pending)
3. سعی کنید بلیط را تایید کنید
4. **بررسی کنید:**
   - ✅ خطا نمایش داده می‌شود: "Insufficient wallet balance"
   - ✅ بلیط همچنان pending است
   - ✅ موجودی کیف پول تغییر نکرده

---

## 📊 دستورات SQL برای تست

### بررسی وضعیت بلیط قبل از تایید
```sql
SELECT 
    id,
    pnr_code,
    status,
    payment_status,
    final_amount,
    group_size,
    booking_type
FROM bookings 
WHERE id = YOUR_BOOKING_ID;
```

**انتظار:** `status = 'pending'`, `payment_status = 'pending'`

### بررسی کیف پول قبل از تایید
```sql
SELECT wallet_balance FROM agencies WHERE id = YOUR_AGENCY_ID;
```

**انتظار:** موجودی تغییر نکرده

### بررسی تراکنش‌ها قبل از تایید
```sql
SELECT COUNT(*) as transaction_count
FROM wallet_transactions 
WHERE agency_id = YOUR_AGENCY_ID
AND JSON_EXTRACT(metadata, '$.booking_id') = YOUR_BOOKING_ID;
```

**انتظار:** `transaction_count = 0`

### بررسی وضعیت بلیط بعد از تایید
```sql
SELECT 
    id,
    pnr_code,
    status,
    payment_status,
    confirmed_at,
    confirmed_by
FROM bookings 
WHERE id = YOUR_BOOKING_ID;
```

**انتظار:** `status = 'confirmed'`, `payment_status = 'completed'`, `confirmed_at` و `confirmed_by` مقداردهی شده

### بررسی کیف پول بعد از تایید
```sql
SELECT wallet_balance FROM agencies WHERE id = YOUR_AGENCY_ID;
```

**انتظار:** موجودی کاهش یافته

### بررسی تراکنش بعد از تایید
```sql
SELECT 
    id,
    type,
    amount,
    description,
    balance_after,
    status,
    metadata
FROM wallet_transactions 
WHERE agency_id = YOUR_AGENCY_ID
AND JSON_EXTRACT(metadata, '$.booking_id') = YOUR_BOOKING_ID;
```

**انتظار:**
- `type = 'debit'`
- `amount` برابر با `final_amount` بلیط
- `description` مطابق با نوع بلیط (عادی یا گروهی)
- `status = 'completed'`

---

## 📝 خلاصه تغییرات

### فایل‌های تغییر یافته:

1. **`app/Http/Controllers/Agency/BookingController.php`**
   - ✅ حذف کد کسر از کیف پول از `store()`
   - ✅ حذف کد کسر از کیف پول از `storeBatch()`
   - ✅ اضافه شدن کامنت توضیحی

2. **`app/Services/BookingService.php`**
   - ✅ حذف کد کسر از کیف پول از `createBooking()`
   - ✅ اضافه شدن کد کسر از کیف پول به `confirmBooking()`
   - ✅ اضافه شدن منطق تشخیص بلیط گروهی
   - ✅ اضافه شدن مدیریت خطا برای پرداخت ناموفق

---

## ⚠️ نکات مهم

1. **تراکنش اتمیک:** تمام عملیات تایید و پرداخت در یک `DB::transaction` انجام می‌شود
2. **Rollback خودکار:** اگر پرداخت ناموفق باشد، بلیط تایید نمی‌شود
3. **لاگ امنیتی:** تمام خطاهای پرداخت در لاگ ثبت می‌شوند
4. **متادیتای کامل:** تمام اطلاعات بلیط در metadata تراکنش ذخیره می‌شود
5. **سازگاری با روش‌های پرداخت دیگر:** فقط برای `payment_method = 'wallet'` اعمال می‌شود

---

## 🎯 نتیجه

✅ **باگ #1 حل شد:** متن تراکنش به درستی نمایش داده می‌شود (عادی یا گروهی)  
✅ **باگ #2 حل شد:** کسر از کیف پول فقط هنگام تایید بلیط انجام می‌شود  
✅ **امنیت:** مدیریت خطا و تراکنش اتمیک پیاده‌سازی شده  
✅ **شفافیت:** جریان کاری واضح و قابل پیگیری  

---

**تاریخ رفع باگ:** 2025-01-28  
**نسخه:** 2.0  
**وضعیت:** ✅ تکمیل شده و آماده تست

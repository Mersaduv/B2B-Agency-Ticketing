# بررسی سلامت عملیات پس از FK (۳ دسامبر ۲۰۲۶)

## حکم نهایی

`healthy: true` روی پروب زندهٔ نهایی (همه rollback).  
جریان فروش/کیف‌پول/لغو بلیت/hold صندلی/شارژ/حذف سفر FK-safe کار می‌کند. حذف‌های خطرناک یا گارد شده‌اند یا از `TripCascadeDeleter` استفاده می‌کنند.

## پروب نهایی (`_fk_final_ops_verify`)

| تست | انتظار | نتیجه |
|-----|--------|--------|
| TripCascadeDeleter با بلیت | OK | OK |
| TripCascadeDeleter بدون بلیت | OK | OK |
| Wallet credit/debit | OK | OK |
| Seat hold/release | OK | OK |
| Booking cancel | OK | OK |
| Topup create | OK | OK |
| Insert booking معتبر + delete | OK | OK |
| Insert seat یتیم | FK_BLOCKED | FK_BLOCKED |
| حذف route در حال استفاده | FK_BLOCKED | FK_BLOCKED |

`unexpected_failures: []`

## رفع‌های این دور (عمیق)

1. **`TripCascadeDeleter`** — ترتیب حذف FK-safe (scan_logs → manifests → holds → bookings → seats → trip)  
2. **`TripController::destroy`** — حذف `FOREIGN_KEY_CHECKS=0`؛ استفاده از CascadeDeleter  
3. **دستورات cleanup** (Duplicate/Extra/Future/Generated) + `ScheduleService::cleanupTemporaryTrips` → CascadeDeleter  
4. **`TripController::update` total_seats** — گارد روی *هر* booking (نه فقط seat status)  
5. **`FixTotalSeatsForRecurringTrips`** — skip اگر هر بلیتی باشد  
6. **Staff/Profile/User/Agency/Route/Vehicle** — گارد یا catch برای RESTRICT  
7. **`TopupService`** — `payment_method` وقتی `$request` null است دیگر null نمی‌شود (`?? 'cash'`)  
8. Jobهای `afterCommit` (دور قبل) — سازگار با Laravel 12  

## نکته

`Booking::seat()` هنوز به جدول legacy `seats` می‌رود؛ FK واقعی روی `trip_seats` است — در کد از `tripSeat()` استفاده کنید.

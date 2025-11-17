-- ============================================
-- اسکریپت حذف سفرهای لغو شده و داده‌های مرتبط
-- Script to delete cancelled trips and related data
-- ============================================

USE agency_ticketing;

-- نمایش اطلاعات قبل از حذف
-- Show information before deletion
SELECT '=== Before Deletion ===' as Status;
SELECT COUNT(*) as cancelled_trips_count FROM trips WHERE status = 'cancelled';
SELECT COUNT(*) as trip_seats_count FROM trip_seats ts
INNER JOIN trips t ON ts.trip_id = t.id
WHERE t.status = 'cancelled';
SELECT COUNT(*) as booking_holds_count FROM booking_holds bh
INNER JOIN trips t ON bh.trip_id = t.id
WHERE t.status = 'cancelled';

-- شروع تراکنش
-- Start transaction
START TRANSACTION;

-- حذف داده‌های مرتبط با سفرهای لغو شده
-- Delete related data for cancelled trips

-- حذف booking_holds مربوط به سفرهای لغو شده
-- Delete booking_holds for cancelled trips
DELETE bh FROM booking_holds bh
INNER JOIN trips t ON bh.trip_id = t.id
WHERE t.status = 'cancelled';

-- حذف trip_seats مربوط به سفرهای لغو شده
-- Delete trip_seats for cancelled trips
DELETE ts FROM trip_seats ts
INNER JOIN trips t ON ts.trip_id = t.id
WHERE t.status = 'cancelled';

-- حذف سفرهای لغو شده
-- Delete cancelled trips
DELETE FROM trips WHERE status = 'cancelled';

-- حذف داده‌های orphaned (داده‌هایی که سفر مربوطه وجود ندارد)
-- Delete orphaned data (data without parent trip)

-- حذف trip_seats orphaned
-- Delete orphaned trip_seats
DELETE FROM trip_seats
WHERE trip_id NOT IN (SELECT id FROM trips);

-- حذف booking_holds orphaned
-- Delete orphaned booking_holds
DELETE FROM booking_holds
WHERE trip_id NOT IN (SELECT id FROM trips);

-- پاک کردن exception_dates از trip_schedules
-- این تاریخ‌ها باعث می‌شوند سفرهای همیشگی در صفحه لغو شده‌ها نمایش داده شوند
-- Remove exception_dates from trip_schedules
-- These dates cause recurring trips to appear in cancelled trips page
UPDATE trip_schedules
SET custom_schedule = JSON_REMOVE(custom_schedule, '$.exception_dates')
WHERE JSON_EXTRACT(custom_schedule, '$.exception_dates') IS NOT NULL;

-- پاک کردن custom_schedule اگر خالی شده
-- Clean up empty custom_schedule
UPDATE trip_schedules
SET custom_schedule = NULL
WHERE custom_schedule = '{}' OR JSON_LENGTH(custom_schedule) = 0;

-- نمایش اطلاعات پس از حذف
-- Show information after deletion
SELECT '=== After Deletion ===' as Status;
SELECT COUNT(*) as cancelled_trips_count FROM trips WHERE status = 'cancelled';
SELECT COUNT(*) as orphaned_trip_seats FROM trip_seats ts
LEFT JOIN trips t ON ts.trip_id = t.id
WHERE t.id IS NULL;
SELECT COUNT(*) as orphaned_booking_holds FROM booking_holds bh
LEFT JOIN trips t ON bh.trip_id = t.id
WHERE t.id IS NULL;
SELECT COUNT(*) as schedules_with_exceptions FROM trip_schedules
WHERE JSON_EXTRACT(custom_schedule, '$.exception_dates') IS NOT NULL;

-- اگر نتیجه مناسب بود، COMMIT کنید، در غیر این صورت ROLLBACK
-- If results are satisfactory, COMMIT, otherwise ROLLBACK
-- COMMIT;
-- ROLLBACK;

-- ============================================
-- برای اجرای فوری بدون تایید:
-- For immediate execution without confirmation:
--
-- حذف کنید خطوط COMMIT و ROLLBACK را و یکی از آنها را uncomment کنید
-- Remove the COMMIT and ROLLBACK lines and uncomment one of them
-- ============================================

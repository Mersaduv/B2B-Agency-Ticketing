-- Script to delete orphaned records (records referencing non-existent trips)
-- Database: agency_ticketing

USE agency_ticketing;

-- Disable foreign key checks temporarily
SET FOREIGN_KEY_CHECKS = 0;

-- Start transaction
START TRANSACTION;

-- Delete orphaned bookings (bookings with trip_id that doesn't exist)
DELETE FROM bookings
WHERE trip_id NOT IN (SELECT id FROM trips)
   OR trip_id IS NULL;

SELECT CONCAT('Deleted ', ROW_COUNT(), ' orphaned bookings') as result;

-- Delete orphaned trip_seats
DELETE FROM trip_seats
WHERE trip_id NOT IN (SELECT id FROM trips)
   OR trip_id IS NULL;

SELECT CONCAT('Deleted ', ROW_COUNT(), ' orphaned trip_seats') as result;

-- Delete orphaned seats
DELETE FROM seats
WHERE trip_id NOT IN (SELECT id FROM trips)
   OR trip_id IS NULL;

SELECT CONCAT('Deleted ', ROW_COUNT(), ' orphaned seats') as result;

-- Delete orphaned booking_holds
DELETE FROM booking_holds
WHERE trip_id NOT IN (SELECT id FROM trips)
   OR trip_id IS NULL;

SELECT CONCAT('Deleted ', ROW_COUNT(), ' orphaned booking_holds') as result;

-- Delete orphaned manifests
DELETE FROM manifests
WHERE trip_id NOT IN (SELECT id FROM trips)
   OR trip_id IS NULL;

SELECT CONCAT('Deleted ', ROW_COUNT(), ' orphaned manifests') as result;

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;

-- Commit transaction
COMMIT;

-- Final verification
SELECT
    (SELECT COUNT(*) FROM bookings) as remaining_bookings,
    (SELECT COUNT(*) FROM trip_seats) as remaining_trip_seats,
    (SELECT COUNT(*) FROM seats) as remaining_seats,
    (SELECT COUNT(*) FROM booking_holds) as remaining_booking_holds,
    (SELECT COUNT(*) FROM manifests) as remaining_manifests,
    (SELECT COUNT(*) FROM trips) as remaining_trips;

SELECT 'All orphaned records have been cleaned up!' as status;


-- Script to delete all future trips and their dependencies
-- Database: agency_ticketing
-- Future trips: trips where TIMESTAMP(departure_date, departure_time) > NOW()

USE agency_ticketing;

-- Disable foreign key checks temporarily to avoid constraint issues
SET FOREIGN_KEY_CHECKS = 0;

-- Start transaction
START TRANSACTION;

-- Show current time for reference
SELECT NOW() as current_datetime, CURDATE() as today_date, CURTIME() as now_time;

-- Create temporary table to store future trip IDs
-- Using TIMESTAMP function to combine date and time for accurate comparison
CREATE TEMPORARY TABLE temp_future_trips AS
SELECT id
FROM trips
WHERE TIMESTAMP(departure_date, departure_time) > NOW();

-- Show count and IDs of trips to be deleted
SELECT
    COUNT(*) as future_trips_count,
    GROUP_CONCAT(id ORDER BY id) as trip_ids
FROM temp_future_trips;

-- Show details of trips to be deleted
SELECT
    t.id,
    t.trip_code,
    t.departure_date,
    t.departure_time,
    TIMESTAMP(t.departure_date, t.departure_time) as departure_datetime,
    NOW() as current_datetime
FROM trips t
INNER JOIN temp_future_trips tf ON t.id = tf.id
ORDER BY t.departure_date, t.departure_time;

-- Delete bookings related to future trips
DELETE b FROM bookings b
INNER JOIN temp_future_trips t ON b.trip_id = t.id;

-- Show deleted bookings count
SELECT CONCAT('Deleted ', ROW_COUNT(), ' bookings') as result;

-- Delete trip_seats related to future trips
DELETE ts FROM trip_seats ts
INNER JOIN temp_future_trips t ON ts.trip_id = t.id;

-- Show deleted trip_seats count
SELECT CONCAT('Deleted ', ROW_COUNT(), ' trip_seats') as result;

-- Delete seats related to future trips
DELETE s FROM seats s
INNER JOIN temp_future_trips t ON s.trip_id = t.id;

-- Show deleted seats count
SELECT CONCAT('Deleted ', ROW_COUNT(), ' seats') as result;

-- Delete booking_holds related to future trips
DELETE bh FROM booking_holds bh
INNER JOIN temp_future_trips t ON bh.trip_id = t.id;

-- Show deleted booking_holds count
SELECT CONCAT('Deleted ', ROW_COUNT(), ' booking_holds') as result;

-- Delete manifests related to future trips
DELETE m FROM manifests m
INNER JOIN temp_future_trips t ON m.trip_id = t.id;

-- Show deleted manifests count
SELECT CONCAT('Deleted ', ROW_COUNT(), ' manifests') as result;

-- Finally, delete the future trips themselves
DELETE tr FROM trips tr
INNER JOIN temp_future_trips t ON tr.id = t.id;

-- Show deleted trips count
SELECT CONCAT('Deleted ', ROW_COUNT(), ' trips') as result;

-- Drop temporary table
DROP TEMPORARY TABLE temp_future_trips;

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;

-- Commit transaction
COMMIT;

-- Final summary
SELECT 'All future trips and their dependencies have been deleted successfully!' as status;

-- Verify: Show remaining trips count
SELECT COUNT(*) as remaining_trips_count FROM trips;

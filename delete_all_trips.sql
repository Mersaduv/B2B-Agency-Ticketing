-- Script to delete ALL trips and their dependencies
-- Database: agency_ticketing
-- This script will delete ALL trips (both past and future) and their related data

USE agency_ticketing;

-- Disable foreign key checks temporarily to avoid constraint issues
SET FOREIGN_KEY_CHECKS = 0;

-- Start transaction
START TRANSACTION;

-- Show current time and total trips count for reference
SELECT NOW() as current_datetime, CURDATE() as today_date, CURTIME() as now_time;
SELECT COUNT(*) as total_trips_before_deletion FROM trips;

-- Create temporary table with ALL trip IDs
CREATE TEMPORARY TABLE temp_all_trips AS
SELECT id FROM trips;

-- Show count and IDs of trips to be deleted
SELECT
    COUNT(*) as trips_to_delete_count,
    GROUP_CONCAT(id ORDER BY id) as trip_ids
FROM temp_all_trips;

-- Delete bookings related to ALL trips
DELETE b FROM bookings b
INNER JOIN temp_all_trips t ON b.trip_id = t.id;

-- Show deleted bookings count
SELECT CONCAT('Deleted ', ROW_COUNT(), ' bookings') as result;

-- Delete trip_seats related to ALL trips
DELETE ts FROM trip_seats ts
INNER JOIN temp_all_trips t ON ts.trip_id = t.id;

-- Show deleted trip_seats count
SELECT CONCAT('Deleted ', ROW_COUNT(), ' trip_seats') as result;

-- Delete seats related to ALL trips
DELETE s FROM seats s
INNER JOIN temp_all_trips t ON s.trip_id = t.id;

-- Show deleted seats count
SELECT CONCAT('Deleted ', ROW_COUNT(), ' seats') as result;

-- Delete booking_holds related to ALL trips
DELETE bh FROM booking_holds bh
INNER JOIN temp_all_trips t ON bh.trip_id = t.id;

-- Show deleted booking_holds count
SELECT CONCAT('Deleted ', ROW_COUNT(), ' booking_holds') as result;

-- Delete manifests related to ALL trips
DELETE m FROM manifests m
INNER JOIN temp_all_trips t ON m.trip_id = t.id;

-- Show deleted manifests count
SELECT CONCAT('Deleted ', ROW_COUNT(), ' manifests') as result;

-- Finally, delete ALL trips themselves
DELETE tr FROM trips tr
INNER JOIN temp_all_trips t ON tr.id = t.id;

-- Show deleted trips count
SELECT CONCAT('Deleted ', ROW_COUNT(), ' trips') as result;

-- Drop temporary table
DROP TEMPORARY TABLE temp_all_trips;

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;

-- Commit transaction
COMMIT;

-- Final summary
SELECT 'All trips (past and future) and their dependencies have been deleted successfully!' as status;

-- Verify: Show remaining trips count (should be 0)
SELECT COUNT(*) as remaining_trips_count FROM trips;


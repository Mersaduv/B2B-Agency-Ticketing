-- Script to delete all trip_schedules to prevent automatic trip generation
-- Database: agency_ticketing

USE agency_ticketing;

-- Disable foreign key checks temporarily
SET FOREIGN_KEY_CHECKS = 0;

-- Start transaction
START TRANSACTION;

-- Show count of schedules before deletion
SELECT COUNT(*) as schedules_count_before FROM trip_schedules;

-- Show details of schedules to be deleted
SELECT
    id,
    route_id,
    departure_time,
    days_of_week,
    recurrence_type,
    is_active,
    valid_from,
    valid_until
FROM trip_schedules;

-- Delete all trip_schedules
DELETE FROM trip_schedules;

-- Show deleted count
SELECT CONCAT('Deleted ', ROW_COUNT(), ' trip schedules') as result;

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;

-- Commit transaction
COMMIT;

-- Final verification
SELECT COUNT(*) as remaining_schedules FROM trip_schedules;

SELECT 'All trip schedules have been deleted. Automatic trip generation is now disabled!' as status;


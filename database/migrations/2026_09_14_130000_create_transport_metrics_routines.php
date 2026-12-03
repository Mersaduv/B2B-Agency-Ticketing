<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Transport panel metrics: MySQL FUNCTIONS + PROCEDURES for layered GET reports.
 * Used by dashboards / finance / CRM / occupancy-style aggregates.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared('DROP FUNCTION IF EXISTS fn_is_paid_booking');
        DB::unprepared('DROP FUNCTION IF EXISTS fn_trip_occupancy_pct');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_transport_booking_summary');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_transport_daily_revenue');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_transport_agency_performance');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_transport_upcoming_seat_status');

        DB::unprepared(<<<'SQL'
CREATE FUNCTION fn_is_paid_booking(p_status VARCHAR(32), p_payment_status VARCHAR(32))
RETURNS TINYINT
DETERMINISTIC
NO SQL
BEGIN
    RETURN IF(
        p_payment_status = 'completed'
        AND p_status IN ('confirmed', 'completed'),
        1,
        0
    );
END
SQL);

        DB::unprepared(<<<'SQL'
CREATE FUNCTION fn_trip_occupancy_pct(p_total INT, p_available INT)
RETURNS DECIMAL(8,2)
DETERMINISTIC
NO SQL
BEGIN
    IF IFNULL(p_total, 0) <= 0 THEN
        RETURN 0;
    END IF;
    RETURN ROUND(((p_total - IFNULL(p_available, 0)) / p_total) * 100, 2);
END
SQL);

        DB::unprepared(<<<'SQL'
CREATE PROCEDURE sp_transport_booking_summary(
    IN p_company_id BIGINT UNSIGNED,
    IN p_from DATE,
    IN p_to DATE
)
BEGIN
    SELECT
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN 1 ELSE 0 END), 0) AS tickets,
        COALESCE(SUM(CASE WHEN b.status = 'pending' THEN 1 ELSE 0 END), 0) AS pending_tickets,
        COALESCE(SUM(CASE WHEN b.status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled_tickets,
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN b.final_amount ELSE 0 END), 0) AS gross_revenue,
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN b.agency_commission ELSE 0 END), 0) AS agency_commission,
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN b.company_commission ELSE 0 END), 0) AS company_share,
        COALESCE(SUM(CASE
            WHEN b.status = 'cancelled' AND b.payment_status IN ('completed', 'refunded') AND b.refund_amount > 0
            THEN b.refund_amount ELSE 0 END), 0) AS refund_amount,
        COALESCE(SUM(CASE
            WHEN b.status = 'cancelled' AND b.payment_status IN ('completed', 'refunded') AND b.refund_amount > 0
            THEN b.cancellation_fee ELSE 0 END), 0) AS cancellation_fees
    FROM bookings b
    WHERE b.operator_id = p_company_id
      AND (p_from IS NULL OR b.booking_date >= p_from)
      AND (p_to IS NULL OR b.booking_date <= p_to);
END
SQL);

        DB::unprepared(<<<'SQL'
CREATE PROCEDURE sp_transport_daily_revenue(
    IN p_company_id BIGINT UNSIGNED,
    IN p_from DATE,
    IN p_to DATE
)
BEGIN
    SELECT
        DATE(b.booking_date) AS d,
        COUNT(*) AS tickets,
        COALESCE(SUM(b.final_amount), 0) AS amount,
        COALESCE(SUM(b.agency_commission), 0) AS commission,
        COALESCE(SUM(b.company_commission), 0) AS company_share
    FROM bookings b
    WHERE b.operator_id = p_company_id
      AND fn_is_paid_booking(b.status, b.payment_status) = 1
      AND b.booking_date >= p_from
      AND b.booking_date <= p_to
    GROUP BY DATE(b.booking_date)
    ORDER BY d ASC;
END
SQL);

        DB::unprepared(<<<'SQL'
CREATE PROCEDURE sp_transport_agency_performance(
    IN p_company_id BIGINT UNSIGNED,
    IN p_from DATE,
    IN p_to DATE
)
BEGIN
    SELECT
        b.agency_id,
        COUNT(*) AS tickets,
        SUM(CASE WHEN b.status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled,
        SUM(CASE WHEN b.status = 'pending' THEN 1 ELSE 0 END) AS pending,
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN b.final_amount ELSE 0 END), 0) AS revenue,
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN b.agency_commission ELSE 0 END), 0) AS commission,
        COALESCE(SUM(CASE
            WHEN b.status = 'cancelled' AND b.payment_status IN ('completed', 'refunded')
            THEN COALESCE(b.refund_amount, 0) ELSE 0 END), 0) AS refunds,
        COALESCE(SUM(CASE
            WHEN b.status = 'cancelled' AND b.payment_status IN ('completed', 'refunded')
            THEN COALESCE(b.cancellation_fee, 0) ELSE 0 END), 0) AS cancellation_fees
    FROM bookings b
    WHERE b.operator_id = p_company_id
      AND b.booking_date >= p_from
      AND b.booking_date <= p_to
    GROUP BY b.agency_id
    ORDER BY revenue DESC;
END
SQL);

        DB::unprepared(<<<'SQL'
CREATE PROCEDURE sp_transport_upcoming_seat_status(
    IN p_company_id BIGINT UNSIGNED,
    IN p_from DATE
)
BEGIN
    SELECT
        ts.status,
        COUNT(*) AS c
    FROM trip_seats ts
    INNER JOIN trips t ON t.id = ts.trip_id
    WHERE t.company_id = p_company_id
      AND t.status <> 'cancelled'
      AND t.departure_date >= p_from
    GROUP BY ts.status;
END
SQL);
    }

    public function down(): void
    {
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_transport_upcoming_seat_status');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_transport_agency_performance');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_transport_daily_revenue');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_transport_booking_summary');
        DB::unprepared('DROP FUNCTION IF EXISTS fn_trip_occupancy_pct');
        DB::unprepared('DROP FUNCTION IF EXISTS fn_is_paid_booking');
    }
};

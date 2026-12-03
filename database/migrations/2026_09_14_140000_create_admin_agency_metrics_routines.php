<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Admin + Agency panel metrics: platform/agency scoped PROCEDURES.
 * Depends on fn_is_paid_booking from transport metrics migration.
 */
return new class extends Migration
{
    public function up(): void
    {
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_platform_booking_summary');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_agency_booking_summary');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_platform_daily_revenue');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_agency_daily_revenue');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_platform_top_agencies');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_platform_top_companies');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_platform_booking_status_counts');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_agency_booking_status_counts');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_admin_unsettled_by_operator');

        DB::unprepared(<<<'SQL'
CREATE PROCEDURE sp_platform_booking_summary(
    IN p_from DATE,
    IN p_to DATE
)
BEGIN
    SELECT
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN 1 ELSE 0 END), 0) AS tickets,
        COALESCE(SUM(CASE WHEN b.status = 'pending' THEN 1 ELSE 0 END), 0) AS pending_tickets,
        COALESCE(SUM(CASE WHEN b.status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled_tickets,
        COALESCE(SUM(CASE WHEN b.status = 'confirmed' THEN 1 ELSE 0 END), 0) AS confirmed_tickets,
        COALESCE(SUM(CASE WHEN b.status = 'completed' THEN 1 ELSE 0 END), 0) AS completed_tickets,
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN b.final_amount ELSE 0 END), 0) AS gross_revenue,
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN b.agency_commission ELSE 0 END), 0) AS agency_commission,
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN b.company_commission ELSE 0 END), 0) AS company_share,
        COALESCE(SUM(CASE
            WHEN b.status = 'cancelled' AND b.payment_status IN ('completed', 'refunded') AND b.refund_amount > 0
            THEN b.refund_amount ELSE 0 END), 0) AS refund_amount,
        COALESCE(SUM(CASE
            WHEN b.status = 'cancelled' AND b.payment_status IN ('completed', 'refunded') AND b.refund_amount > 0
            THEN b.cancellation_fee ELSE 0 END), 0) AS cancellation_fees,
        COUNT(*) AS total_bookings
    FROM bookings b
    WHERE (p_from IS NULL OR b.booking_date >= p_from)
      AND (p_to IS NULL OR b.booking_date <= p_to);
END
SQL);

        DB::unprepared(<<<'SQL'
CREATE PROCEDURE sp_agency_booking_summary(
    IN p_agency_id BIGINT UNSIGNED,
    IN p_from DATE,
    IN p_to DATE
)
BEGIN
    SELECT
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN 1 ELSE 0 END), 0) AS tickets,
        COALESCE(SUM(CASE WHEN b.status = 'pending' THEN 1 ELSE 0 END), 0) AS pending_tickets,
        COALESCE(SUM(CASE WHEN b.status = 'cancelled' THEN 1 ELSE 0 END), 0) AS cancelled_tickets,
        COALESCE(SUM(CASE WHEN b.status = 'confirmed' THEN 1 ELSE 0 END), 0) AS confirmed_tickets,
        COALESCE(SUM(CASE WHEN b.status = 'completed' THEN 1 ELSE 0 END), 0) AS completed_tickets,
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN b.final_amount ELSE 0 END), 0) AS gross_revenue,
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN b.agency_commission ELSE 0 END), 0) AS agency_commission,
        COALESCE(SUM(CASE WHEN fn_is_paid_booking(b.status, b.payment_status) = 1 THEN b.company_commission ELSE 0 END), 0) AS company_share,
        COALESCE(SUM(CASE
            WHEN b.status = 'cancelled' AND b.payment_status IN ('completed', 'refunded') AND b.refund_amount > 0
            THEN b.refund_amount ELSE 0 END), 0) AS refund_amount,
        COALESCE(SUM(CASE
            WHEN b.status = 'cancelled' AND b.payment_status IN ('completed', 'refunded') AND b.refund_amount > 0
            THEN b.cancellation_fee ELSE 0 END), 0) AS cancellation_fees,
        COUNT(*) AS total_bookings
    FROM bookings b
    WHERE b.agency_id = p_agency_id
      AND (p_from IS NULL OR b.booking_date >= p_from)
      AND (p_to IS NULL OR b.booking_date <= p_to);
END
SQL);

        DB::unprepared(<<<'SQL'
CREATE PROCEDURE sp_platform_daily_revenue(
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
    WHERE fn_is_paid_booking(b.status, b.payment_status) = 1
      AND b.booking_date >= p_from
      AND b.booking_date <= p_to
    GROUP BY DATE(b.booking_date)
    ORDER BY d ASC;
END
SQL);

        DB::unprepared(<<<'SQL'
CREATE PROCEDURE sp_agency_daily_revenue(
    IN p_agency_id BIGINT UNSIGNED,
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
    WHERE b.agency_id = p_agency_id
      AND fn_is_paid_booking(b.status, b.payment_status) = 1
      AND b.booking_date >= p_from
      AND b.booking_date <= p_to
    GROUP BY DATE(b.booking_date)
    ORDER BY d ASC;
END
SQL);

        DB::unprepared(<<<'SQL'
CREATE PROCEDURE sp_platform_top_agencies(
    IN p_from DATE,
    IN p_to DATE,
    IN p_limit INT
)
BEGIN
    SELECT
        b.agency_id,
        COUNT(*) AS tickets,
        COALESCE(SUM(b.final_amount), 0) AS revenue,
        COALESCE(SUM(b.agency_commission), 0) AS commission
    FROM bookings b
    WHERE fn_is_paid_booking(b.status, b.payment_status) = 1
      AND b.booking_date >= p_from
      AND b.booking_date <= p_to
    GROUP BY b.agency_id
    ORDER BY revenue DESC
    LIMIT p_limit;
END
SQL);

        DB::unprepared(<<<'SQL'
CREATE PROCEDURE sp_platform_top_companies(
    IN p_from DATE,
    IN p_to DATE,
    IN p_limit INT
)
BEGIN
    SELECT
        COALESCE(b.operator_id, t.company_id) AS company_id,
        COUNT(*) AS tickets,
        COALESCE(SUM(b.final_amount), 0) AS revenue
    FROM bookings b
    LEFT JOIN trips t ON t.id = b.trip_id
    WHERE fn_is_paid_booking(b.status, b.payment_status) = 1
      AND b.booking_date >= p_from
      AND b.booking_date <= p_to
      AND COALESCE(b.operator_id, t.company_id) IS NOT NULL
    GROUP BY COALESCE(b.operator_id, t.company_id)
    ORDER BY revenue DESC
    LIMIT p_limit;
END
SQL);

        DB::unprepared(<<<'SQL'
CREATE PROCEDURE sp_platform_booking_status_counts(
    IN p_from DATE,
    IN p_to DATE
)
BEGIN
    SELECT b.status, COUNT(*) AS c
    FROM bookings b
    WHERE (p_from IS NULL OR b.booking_date >= p_from)
      AND (p_to IS NULL OR b.booking_date <= p_to)
    GROUP BY b.status;
END
SQL);

        DB::unprepared(<<<'SQL'
CREATE PROCEDURE sp_agency_booking_status_counts(
    IN p_agency_id BIGINT UNSIGNED,
    IN p_from DATE,
    IN p_to DATE
)
BEGIN
    SELECT b.status, COUNT(*) AS c
    FROM bookings b
    WHERE b.agency_id = p_agency_id
      AND (p_from IS NULL OR b.booking_date >= p_from)
      AND (p_to IS NULL OR b.booking_date <= p_to)
    GROUP BY b.status;
END
SQL);

        DB::unprepared(<<<'SQL'
CREATE PROCEDURE sp_admin_unsettled_by_operator()
BEGIN
    SELECT
        b.operator_id,
        COUNT(*) AS tickets,
        COALESCE(SUM(b.final_amount), 0) AS amount,
        COALESCE(SUM(b.agency_commission), 0) AS commission
    FROM bookings b
    WHERE b.settlement_run_id IS NULL
      AND b.payment_status = 'completed'
      AND b.status IN ('confirmed', 'completed')
      AND b.operator_id IS NOT NULL
    GROUP BY b.operator_id
    ORDER BY amount DESC;
END
SQL);
    }

    public function down(): void
    {
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_admin_unsettled_by_operator');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_agency_booking_status_counts');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_platform_booking_status_counts');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_platform_top_companies');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_platform_top_agencies');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_agency_daily_revenue');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_platform_daily_revenue');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_agency_booking_summary');
        DB::unprepared('DROP PROCEDURE IF EXISTS sp_platform_booking_summary');
    }
};

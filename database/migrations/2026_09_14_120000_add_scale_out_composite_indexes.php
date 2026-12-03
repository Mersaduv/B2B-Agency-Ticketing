<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Scale-out indexes for multi-company / multi-agency growth.
 * Hot paths: tenant filter + date/status, seat inventory joins, holds.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            $table->index(['company_id', 'status', 'departure_date'], 'trips_company_status_departure_idx');
            $table->index(['company_id', 'route_id', 'departure_date'], 'trips_company_route_departure_idx');
            $table->index(['vehicle_id', 'departure_date'], 'trips_vehicle_departure_idx');
            $table->index(['driver_id', 'departure_date'], 'trips_driver_departure_idx');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->index(['operator_id', 'status', 'booking_date'], 'bookings_operator_status_date_idx');
            $table->index(['agency_id', 'status', 'booking_date'], 'bookings_agency_status_date_idx');
            $table->index(['operator_id', 'payment_status', 'status'], 'bookings_operator_pay_status_idx');
            $table->index(['trip_id', 'status'], 'bookings_trip_status_idx');
        });

        Schema::table('trip_seats', function (Blueprint $table) {
            $table->index(['status', 'hold_expires_at'], 'trip_seats_status_hold_expires_idx');
            $table->index(['held_by_agency_id', 'status'], 'trip_seats_agency_status_idx');
        });

        Schema::table('routes', function (Blueprint $table) {
            $table->index(['company_id', 'is_active'], 'routes_company_active_idx');
        });
    }

    public function down(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            $table->dropIndex('trips_company_status_departure_idx');
            $table->dropIndex('trips_company_route_departure_idx');
            $table->dropIndex('trips_vehicle_departure_idx');
            $table->dropIndex('trips_driver_departure_idx');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_operator_status_date_idx');
            $table->dropIndex('bookings_agency_status_date_idx');
            $table->dropIndex('bookings_operator_pay_status_idx');
            $table->dropIndex('bookings_trip_status_idx');
        });

        Schema::table('trip_seats', function (Blueprint $table) {
            $table->dropIndex('trip_seats_status_hold_expires_idx');
            $table->dropIndex('trip_seats_agency_status_idx');
        });

        Schema::table('routes', function (Blueprint $table) {
            $table->dropIndex('routes_company_active_idx');
        });
    }
};

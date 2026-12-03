<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            $table->index(['company_id', 'departure_date'], 'trips_company_departure_idx');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->index(['agency_id', 'booking_date'], 'bookings_agency_booking_date_idx');
            $table->index(['operator_id', 'booking_date'], 'bookings_operator_booking_date_idx');
        });
    }

    public function down(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            $table->dropIndex('trips_company_departure_idx');
        });

        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex('bookings_agency_booking_date_idx');
            $table->dropIndex('bookings_operator_booking_date_idx');
        });
    }
};

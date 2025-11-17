<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            // Add schedule_id to link trips to their recurring schedule
            if (!Schema::hasColumn('trips', 'schedule_id')) {
                $table->foreignId('schedule_id')->nullable()->after('co_driver_id')
                    ->constrained('trip_schedules')
                    ->onDelete('set null');
            }

            // Add vehicle_type_id for better schedule vehicle matching
            if (!Schema::hasColumn('trips', 'vehicle_type_id')) {
                $table->foreignId('vehicle_type_id')->nullable()->after('schedule_id')
                    ->constrained('vehicle_types')
                    ->onDelete('set null');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            if (Schema::hasColumn('trips', 'vehicle_type_id')) {
                $table->dropForeign(['vehicle_type_id']);
                $table->dropColumn('vehicle_type_id');
            }

            if (Schema::hasColumn('trips', 'schedule_id')) {
                $table->dropForeign(['schedule_id']);
                $table->dropColumn('schedule_id');
            }
        });
    }
};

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
            // Add vehicle reference (check if column doesn't exist)
            if (!Schema::hasColumn('trips', 'vehicle_id')) {
                $table->unsignedBigInteger('vehicle_id')->nullable()->after('company_id');
            }

            // Add trip details
            if (!Schema::hasColumn('trips', 'trip_code')) {
                $table->string('trip_code', 20)->nullable()->after('id');
            }
            if (!Schema::hasColumn('trips', 'description')) {
                $table->text('description')->nullable()->after('trip_code');
            }
            if (!Schema::hasColumn('trips', 'trip_type')) {
                $table->string('trip_type', 20)->default('regular')->after('description'); // regular, express, luxury
            }
            if (!Schema::hasColumn('trips', 'amenities')) {
                $table->json('amenities')->nullable()->after('trip_type');
            }

            // Add pricing
            if (!Schema::hasColumn('trips', 'base_price')) {
                $table->decimal('base_price', 10, 2)->after('price');
            }
            if (!Schema::hasColumn('trips', 'child_price')) {
                $table->decimal('child_price', 10, 2)->nullable()->after('base_price');
            }
            if (!Schema::hasColumn('trips', 'senior_price')) {
                $table->decimal('senior_price', 10, 2)->nullable()->after('child_price');
            }
            if (!Schema::hasColumn('trips', 'student_price')) {
                $table->decimal('student_price', 10, 2)->nullable()->after('senior_price');
            }
            if (!Schema::hasColumn('trips', 'pricing_rules')) {
                $table->json('pricing_rules')->nullable()->after('student_price');
            }

            // Add capacity and availability
            if (!Schema::hasColumn('trips', 'reserved_seats')) {
                $table->integer('reserved_seats')->default(0)->after('available_seats');
            }
            if (!Schema::hasColumn('trips', 'blocked_seats')) {
                $table->integer('blocked_seats')->default(0)->after('reserved_seats');
            }
            if (!Schema::hasColumn('trips', 'seat_map')) {
                $table->json('seat_map')->nullable()->after('blocked_seats');
            }

            // Add timing details
            if (!Schema::hasColumn('trips', 'boarding_time_minutes')) {
                $table->integer('boarding_time_minutes')->default(15)->after('arrival_time');
            }
            if (!Schema::hasColumn('trips', 'check_in_time_minutes')) {
                $table->integer('check_in_time_minutes')->default(30)->after('boarding_time_minutes');
            }
            if (!Schema::hasColumn('trips', 'booking_starts_at')) {
                $table->timestamp('booking_starts_at')->nullable()->after('check_in_time_minutes');
            }
            if (!Schema::hasColumn('trips', 'booking_ends_at')) {
                $table->timestamp('booking_ends_at')->nullable()->after('booking_starts_at');
            }

            // Add status and flags
            if (!Schema::hasColumn('trips', 'status')) {
                $table->string('status', 20)->default('scheduled')->after('is_active'); // scheduled, boarding, departed, arrived, cancelled
            }
            if (!Schema::hasColumn('trips', 'is_online_booking')) {
                $table->boolean('is_online_booking')->default(true)->after('status');
            }
            if (!Schema::hasColumn('trips', 'is_agency_booking')) {
                $table->boolean('is_agency_booking')->default(true)->after('is_online_booking');
            }
            if (!Schema::hasColumn('trips', 'allow_cancellation')) {
                $table->boolean('allow_cancellation')->default(true)->after('is_agency_booking');
            }
            if (!Schema::hasColumn('trips', 'cancellation_hours')) {
                $table->integer('cancellation_hours')->default(2)->after('allow_cancellation');
            }

            // Add metadata
            if (!Schema::hasColumn('trips', 'trip_metadata')) {
                $table->json('trip_metadata')->nullable()->after('cancellation_hours');
            }
            if (!Schema::hasColumn('trips', 'created_by')) {
                $table->string('created_by')->nullable()->after('trip_metadata');
            }
            if (!Schema::hasColumn('trips', 'updated_by')) {
                $table->string('updated_by')->nullable()->after('created_by');
            }

            // Add missing fields for create trip form
            if (!Schema::hasColumn('trips', 'driver_id')) {
                $table->foreignId('driver_id')->nullable()->after('vehicle_id');
            }
            if (!Schema::hasColumn('trips', 'co_driver_id')) {
                $table->foreignId('co_driver_id')->nullable()->after('driver_id');
            }
            if (!Schema::hasColumn('trips', 'trip_title')) {
                $table->string('trip_title')->nullable()->after('trip_type');
            }
            if (!Schema::hasColumn('trips', 'notes_internal')) {
                $table->text('notes_internal')->nullable()->after('trip_title');
            }
            if (!Schema::hasColumn('trips', 'notes_public')) {
                $table->text('notes_public')->nullable()->after('notes_internal');
            }
            if (!Schema::hasColumn('trips', 'refund_rules')) {
                $table->text('refund_rules')->nullable()->after('notes_public');
            }
            if (!Schema::hasColumn('trips', 'departure_terminal_id')) {
                $table->foreignId('departure_terminal_id')->nullable()->after('arrival_time');
            }
            if (!Schema::hasColumn('trips', 'arrival_terminal_id')) {
                $table->foreignId('arrival_terminal_id')->nullable()->after('departure_terminal_id');
            }
            if (!Schema::hasColumn('trips', 'tax_percentage')) {
                $table->decimal('tax_percentage', 5, 2)->nullable()->after('student_price');
            }
            if (!Schema::hasColumn('trips', 'agent_commission_percent')) {
                $table->decimal('agent_commission_percent', 5, 2)->nullable()->after('tax_percentage');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            $table->dropColumn([
                'vehicle_id', 'trip_code', 'description', 'trip_type', 'amenities',
                'base_price', 'child_price', 'senior_price', 'student_price', 'pricing_rules',
                'reserved_seats', 'blocked_seats', 'seat_map',
                'boarding_time_minutes', 'check_in_time_minutes', 'booking_starts_at', 'booking_ends_at',
                'status', 'is_online_booking', 'is_agency_booking', 'allow_cancellation', 'cancellation_hours',
                'trip_metadata', 'created_by', 'updated_by'
            ]);
        });
    }
};

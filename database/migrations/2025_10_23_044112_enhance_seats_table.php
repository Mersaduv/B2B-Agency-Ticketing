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
        Schema::table('seats', function (Blueprint $table) {
            // Add seat details
            $table->string('seat_type', 20)->default('standard')->after('seat_number'); // standard, premium, luxury, accessible
            $table->string('seat_position', 20)->nullable()->after('seat_type'); // window, aisle, middle
            $table->integer('row_number')->nullable()->after('seat_position');
            $table->integer('column_number')->nullable()->after('row_number');
            $table->boolean('is_accessible')->default(false)->after('column_number');
            $table->boolean('has_power_outlet')->default(false)->after('is_accessible');
            $table->boolean('has_wifi')->default(false)->after('has_power_outlet');
            $table->json('amenities')->nullable()->after('has_wifi');

            // Add pricing
            $table->decimal('base_price', 10, 2)->nullable()->after('price');
            $table->decimal('premium_price', 10, 2)->nullable()->after('base_price');
            $table->json('pricing_rules')->nullable()->after('premium_price');

            // Add availability
            $table->timestamp('reserved_until')->nullable()->after('status');
            $table->string('reserved_by')->nullable()->after('reserved_until');
            $table->json('booking_restrictions')->nullable()->after('reserved_by');

            // Add metadata
            $table->json('seat_metadata')->nullable()->after('booking_restrictions');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('seats', function (Blueprint $table) {
            $table->dropColumn([
                'seat_type', 'seat_position', 'row_number', 'column_number',
                'is_accessible', 'has_power_outlet', 'has_wifi', 'amenities',
                'base_price', 'premium_price', 'pricing_rules',
                'reserved_until', 'reserved_by', 'booking_restrictions', 'seat_metadata'
            ]);
        });
    }
};

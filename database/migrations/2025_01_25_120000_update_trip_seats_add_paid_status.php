<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Update trip_seats table
        DB::statement("ALTER TABLE trip_seats MODIFY COLUMN status ENUM('free', 'hold', 'booked', 'paid', 'blocked') DEFAULT 'free'");

        // Update seats table
        DB::statement("ALTER TABLE seats MODIFY COLUMN status ENUM('available', 'reserved', 'paid') DEFAULT 'available'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Revert trip_seats table
        DB::statement("ALTER TABLE trip_seats MODIFY COLUMN status ENUM('free', 'hold', 'booked', 'blocked') DEFAULT 'free'");

        // Revert seats table
        DB::statement("ALTER TABLE seats MODIFY COLUMN status ENUM('available', 'occupied', 'reserved') DEFAULT 'available'");
    }
};


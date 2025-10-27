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
        Schema::table('bookings', function (Blueprint $table) {
            // Increase pnr_code length from 10 to 20 characters to accommodate new format: KBL-251030-0001
            $table->string('pnr_code', 20)->change();

            // Also increase pnr field if it exists
            if (Schema::hasColumn('bookings', 'pnr')) {
                $table->string('pnr', 20)->change();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            // Revert back to original length
            $table->string('pnr_code', 10)->change();

            if (Schema::hasColumn('bookings', 'pnr')) {
                $table->string('pnr', 10)->change();
            }
        });
    }
};

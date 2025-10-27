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
            // Change qr_code from varchar(255) to TEXT to accommodate larger QR data with Persian text
            $table->text('qr_code')->nullable()->change();

            // Also ensure qr_code_data is TEXT if it exists
            if (Schema::hasColumn('bookings', 'qr_code_data')) {
                $table->text('qr_code_data')->nullable()->change();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            // Revert back to original varchar(255) length
            $table->string('qr_code', 255)->nullable()->change();

            if (Schema::hasColumn('bookings', 'qr_code_data')) {
                $table->text('qr_code_data')->nullable()->change();
            }
        });
    }
};

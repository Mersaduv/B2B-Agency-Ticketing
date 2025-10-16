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
        // Modify the enum to include 'transport'
        DB::statement("ALTER TABLE roles MODIFY COLUMN scope ENUM('admin', 'agency', 'transport', 'system') DEFAULT 'system'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Revert back to original enum values
        DB::statement("ALTER TABLE roles MODIFY COLUMN scope ENUM('admin', 'agency', 'system') DEFAULT 'system'");
    }
};

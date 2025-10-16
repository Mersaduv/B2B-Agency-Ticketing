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
        // First, make display_name unique
        Schema::table('roles', function (Blueprint $table) {
            $table->unique('display_name');
        });

        // Then remove the name column
        Schema::table('roles', function (Blueprint $table) {
            $table->dropColumn('name');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Add back the name column
        Schema::table('roles', function (Blueprint $table) {
            $table->string('name')->unique()->after('id');
        });

        // Remove unique constraint from display_name
        Schema::table('roles', function (Blueprint $table) {
            $table->dropUnique(['display_name']);
        });
    }
};

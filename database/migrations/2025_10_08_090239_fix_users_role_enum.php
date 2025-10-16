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
        // First, add a temporary column
        Schema::table('users', function (Blueprint $table) {
            $table->string('role_temp')->nullable()->after('role');
        });

        // Copy data to temporary column
        DB::table('users')->update(['role_temp' => DB::raw('role')]);

        // Update the temporary column with new values
        DB::table('users')->where('role_temp', 'agency')->update(['role_temp' => 'agency_agent']);

        // Drop the old role column
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('role');
        });

        // Add the new role column
        Schema::table('users', function (Blueprint $table) {
            $table->enum('role', ['admin', 'agency_agent', 'agency_counter'])->default('agency_agent')->after('agency_id');
        });

        // Copy data back from temporary column
        DB::table('users')->update(['role' => DB::raw('role_temp')]);

        // Drop the temporary column
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('role_temp');
        });

        // Add status column for user account status
        Schema::table('users', function (Blueprint $table) {
            $table->enum('status', ['active', 'inactive', 'suspended'])->default('active')->after('role');
        });

        // Add last_login_at timestamp
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('last_login_at')->nullable()->after('status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['status', 'last_login_at']);
            $table->string('role')->default('agency')->change();
        });
    }
};

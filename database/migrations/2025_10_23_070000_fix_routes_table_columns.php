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
        Schema::table('routes', function (Blueprint $table) {
            // اضافه کردن ستون‌های مفقود
            if (!Schema::hasColumn('routes', 'estimated_duration_min')) {
                $table->integer('estimated_duration_min')->nullable()->after('distance_km');
            }

            if (!Schema::hasColumn('routes', 'via_points')) {
                $table->json('via_points')->nullable()->after('estimated_duration_min');
            }

            if (!Schema::hasColumn('routes', 'created_by')) {
                $table->foreignId('created_by')->nullable()->constrained('users')->onDelete('set null')->after('via_points');
            }

            // اضافه کردن unique constraint اگر وجود ندارد
            // $table->unique(['origin_city_id', 'destination_city_id'], 'routes_origin_destination_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('routes', function (Blueprint $table) {
            $table->dropColumn(['estimated_duration_min', 'via_points', 'created_by']);
            $table->dropUnique('routes_origin_destination_unique');
        });
    }
};

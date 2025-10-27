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
            // حذف ستون‌های قدیمی (فقط اگر وجود داشته باشند)
            if (Schema::hasColumn('routes', 'origin')) {
                $table->dropColumn('origin');
            }
            if (Schema::hasColumn('routes', 'destination')) {
                $table->dropColumn('destination');
            }
            if (Schema::hasColumn('routes', 'slug')) {
                $table->dropColumn('slug');
            }

            // اضافه کردن ستون‌های جدید (فقط اگر وجود نداشته باشند)
            if (!Schema::hasColumn('routes', 'origin_city_id')) {
                $table->foreignId('origin_city_id')->constrained('cities')->onDelete('cascade');
            }
            if (!Schema::hasColumn('routes', 'destination_city_id')) {
                $table->foreignId('destination_city_id')->constrained('cities')->onDelete('cascade');
            }
            if (!Schema::hasColumn('routes', 'distance_km')) {
                $table->decimal('distance_km', 8, 2)->nullable();
            }
            if (!Schema::hasColumn('routes', 'estimated_duration_min')) {
                $table->integer('estimated_duration_min')->nullable();
            }
            if (!Schema::hasColumn('routes', 'via_points')) {
                $table->json('via_points')->nullable(); // مسیرهای عبوری
            }
            if (!Schema::hasColumn('routes', 'created_by')) {
                $table->foreignId('created_by')->constrained('users')->onDelete('cascade');
            }

            // اضافه کردن unique constraint (فقط اگر وجود نداشته باشد)
            try {
                $table->unique(['origin_city_id', 'destination_city_id'], 'routes_origin_destination_unique');
            } catch (\Exception $e) {
                // اگر index قبلاً وجود دارد، خطا را نادیده بگیر
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('routes', function (Blueprint $table) {
            $table->dropUnique('routes_origin_destination_unique');
            $table->dropForeign(['origin_city_id']);
            $table->dropForeign(['destination_city_id']);
            $table->dropForeign(['created_by']);
            $table->dropColumn(['origin_city_id', 'destination_city_id', 'distance_km', 'estimated_duration_min', 'via_points', 'created_by']);

            // بازگردانی ستون‌های قدیمی
            $table->string('origin');
            $table->string('destination');
            $table->string('slug');
        });
    }
};

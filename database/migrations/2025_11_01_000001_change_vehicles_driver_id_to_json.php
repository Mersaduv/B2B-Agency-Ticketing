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
        Schema::table('vehicles', function (Blueprint $table) {
            // حذف فیلد قدیمی driver_id
            $table->dropForeign(['driver_id']);
            $table->dropColumn('driver_id');

            // افزودن فیلد جدید driver_ids با نوع JSON
            $table->json('driver_ids')->nullable()->after('status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('vehicles', function (Blueprint $table) {
            // حذف فیلد جدید driver_ids
            $table->dropColumn('driver_ids');

            // بازگرداندن فیلد قدیمی driver_id
            $table->foreignId('driver_id')->nullable()->after('status')->constrained('drivers')->onDelete('set null');
        });
    }
};

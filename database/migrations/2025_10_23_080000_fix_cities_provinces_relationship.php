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
        Schema::table('cities', function (Blueprint $table) {
            // اضافه کردن foreign key برای province
            $table->foreignId('province_id')->nullable()->constrained('provinces')->onDelete('set null')->after('id');

            // اضافه کردن index برای جستجوی بهتر
            $table->index(['province_id', 'is_active']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('cities', function (Blueprint $table) {
            $table->dropForeign(['province_id']);
            $table->dropIndex(['province_id', 'is_active']);
            $table->dropColumn('province_id');
        });
    }
};

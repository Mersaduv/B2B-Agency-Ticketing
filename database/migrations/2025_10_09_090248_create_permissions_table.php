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
        Schema::create('permissions', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique(); // e.g., 'users.create', 'bookings.view', 'reports.export'
            $table->string('display_name'); // e.g., 'ایجاد کاربر', 'مشاهده بلیت‌ها', 'خروجی گزارش'
            $table->text('description')->nullable();
            $table->string('group')->nullable(); // e.g., 'users', 'bookings', 'reports', 'agencies'
            $table->string('guard_name')->default('web');
            $table->boolean('is_active')->default(true);
            $table->integer('sort_order')->default(0);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('permissions');
    }
};

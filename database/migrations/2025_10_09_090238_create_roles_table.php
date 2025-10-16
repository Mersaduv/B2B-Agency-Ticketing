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
        Schema::create('roles', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique(); // e.g., 'admin', 'agency_manager', 'agency_agent', 'agency_counter'
            $table->string('display_name'); // e.g., 'مدیر سیستم', 'مدیر آژانس', 'کارمند آژانس', 'صندوق‌دار'
            $table->text('description')->nullable();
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
        Schema::dropIfExists('roles');
    }
};

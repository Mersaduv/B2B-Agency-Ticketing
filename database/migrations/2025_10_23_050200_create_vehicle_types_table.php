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
        Schema::create('vehicle_types', function (Blueprint $table) {
            $table->id();
            $table->string('name'); // VIP, Mini Bus, Regular Bus
            $table->string('name_en')->nullable();
            $table->text('description')->nullable();
            $table->integer('min_capacity')->default(1);
            $table->integer('max_capacity')->default(50);
            $table->json('amenities')->nullable(); // امکانات وسیله
            $table->decimal('base_price_multiplier', 5, 2)->default(1.00); // ضریب قیمت
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('vehicle_types');
    }
};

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
        Schema::create('trip_seats', function (Blueprint $table) {
            $table->id();
            $table->foreignId('trip_id')->constrained()->onDelete('cascade');
            $table->string('seat_no');
            $table->enum('status', ['free', 'hold', 'booked', 'blocked'])->default('free');
            $table->string('hold_token')->nullable();
            $table->timestamp('hold_expires_at')->nullable();
            $table->foreignId('booking_id')->nullable()->constrained()->onDelete('set null');
            $table->foreignId('held_by_agency_id')->nullable()->constrained('agencies')->onDelete('set null');
            $table->json('seat_metadata')->nullable(); // seat type, amenities, etc
            $table->timestamps();

            $table->unique(['trip_id', 'seat_no']);
            $table->index(['trip_id', 'status']);
            $table->index(['hold_token']);
            $table->index(['hold_expires_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('trip_seats');
    }
};

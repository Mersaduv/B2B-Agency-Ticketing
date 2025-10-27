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
        Schema::create('booking_passengers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('booking_id')->constrained()->onDelete('cascade');
            $table->string('seat_no');
            $table->string('passenger_name');
            $table->string('passenger_name_en')->nullable();
            $table->enum('gender', ['male', 'female', 'other'])->default('male');
            $table->string('phone')->nullable();
            $table->string('id_document')->nullable();
            $table->string('id_document_type')->nullable(); // passport, national_id, etc
            $table->date('date_of_birth')->nullable();
            $table->enum('passenger_type', ['adult', 'child', 'senior', 'student'])->default('adult');
            $table->decimal('fare_amount', 10, 2);
            $table->json('special_requirements')->nullable(); // wheelchair, meal preferences, etc
            $table->timestamps();

            $table->index(['booking_id', 'seat_no']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('booking_passengers');
    }
};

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
        Schema::create('trip_schedules', function (Blueprint $table) {
            $table->id();
            $table->foreignId('operator_id')->constrained('companies')->onDelete('cascade');
            $table->foreignId('route_id')->constrained()->onDelete('cascade');
            $table->foreignId('vehicle_type_id')->constrained()->onDelete('cascade');
            $table->foreignId('departure_terminal_id')->constrained('terminals')->onDelete('cascade');
            $table->foreignId('arrival_terminal_id')->constrained('terminals')->onDelete('cascade');
            $table->time('departure_time');
            $table->time('arrival_estimated_time')->nullable();
            $table->json('days_of_week'); // [1,2,3,4,5,6,7] برای روزهای فعال
            $table->enum('recurrence_type', ['daily', 'weekly', 'custom'])->default('daily');
            $table->json('custom_schedule')->nullable(); // برای برنامه‌های خاص
            $table->decimal('base_price', 10, 2);
            $table->decimal('commission_percent', 5, 2)->default(0.00);
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamp('valid_from')->nullable();
            $table->timestamp('valid_until')->nullable();
            $table->timestamps();

            $table->index(['operator_id', 'route_id', 'is_active']);
            $table->index(['departure_time']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('trip_schedules');
    }
};

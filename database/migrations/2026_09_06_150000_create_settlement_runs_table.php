<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('settlement_runs')) {
            Schema::create('settlement_runs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
                $table->date('period_from');
                $table->date('period_to');
                $table->unsignedInteger('tickets')->default(0);
                $table->decimal('gross_amount', 12, 2)->default(0);
                $table->decimal('commission_amount', 12, 2)->default(0);
                $table->decimal('refund_amount', 12, 2)->default(0);
                $table->decimal('net_amount', 12, 2)->default(0);
                $table->string('status', 20)->default('draft');
                $table->timestamp('closed_at')->nullable();
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        if (Schema::hasTable('bookings') && Schema::hasColumn('bookings', 'settlement_run_id')) {
            Schema::table('bookings', function (Blueprint $table) {
                // Ensure FK exists only after settlement_runs is present.
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('settlement_runs');
    }
};

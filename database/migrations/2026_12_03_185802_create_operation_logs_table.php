<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('operation_logs', function (Blueprint $table) {
            $table->id();
            $table->uuid('correlation_id')->index();
            $table->unsignedBigInteger('parent_id')->nullable()->index();
            $table->string('panel', 32)->index(); // admin|agency|transport|console|job|system
            $table->string('service', 100)->index();
            $table->string('operation', 100)->index();
            $table->string('status', 32)->index(); // started|success|failed|cancelled|partial
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedBigInteger('agency_id')->nullable()->index();
            $table->unsignedBigInteger('company_id')->nullable()->index();
            $table->string('entity_type', 80)->nullable()->index();
            $table->unsignedBigInteger('entity_id')->nullable()->index();
            $table->json('request_meta')->nullable();
            $table->text('error_message')->nullable();
            $table->json('financial_side_effects')->nullable();
            $table->unsignedInteger('duration_ms')->nullable();
            $table->timestamp('started_at')->nullable()->index();
            $table->timestamp('finished_at')->nullable();
            $table->timestamps();

            $table->index(['service', 'operation', 'created_at']);
            $table->index(['status', 'created_at']);
            $table->index(['panel', 'created_at']);
            $table->index(['entity_type', 'entity_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('operation_logs');
    }
};

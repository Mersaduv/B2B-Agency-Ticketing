<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('reconciliation_cases')) {
            Schema::create('reconciliation_cases', function (Blueprint $table) {
                $table->id();
                $table->foreignId('agency_id')->constrained('agencies')->cascadeOnDelete();
                $table->string('primary_gap_type', 40)->nullable();
                $table->decimal('wallet_gap', 14, 2)->default(0);
                $table->decimal('sales_debit_gap', 14, 2)->default(0);
                $table->decimal('refund_gap', 14, 2)->default(0);
                $table->string('severity', 20)->default('medium'); // critical|high|medium|low
                $table->string('status', 30)->default('open'); // open|investigating|resolved|written_off
                $table->string('suggested_action', 40)->nullable();
                $table->string('resolved_action', 40)->nullable();
                $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('opened_by')->nullable()->constrained('users')->nullOnDelete();
                $table->foreignId('resolved_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('opened_at')->nullable();
                $table->timestamp('resolved_at')->nullable();
                $table->text('notes')->nullable();
                $table->json('snapshot')->nullable();
                $table->timestamps();

                $table->index(['agency_id', 'status']);
                $table->index(['status', 'severity']);
            });
        }

        if (! Schema::hasTable('reconciliation_events')) {
            Schema::create('reconciliation_events', function (Blueprint $table) {
                $table->id();
                $table->foreignId('reconciliation_case_id')->constrained('reconciliation_cases')->cascadeOnDelete();
                $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('event_type', 40); // detected|opened|assigned|commented|action_preview|action_applied|status_changed|closed
                $table->text('message')->nullable();
                $table->json('payload')->nullable();
                $table->timestamps();

                $table->index(['reconciliation_case_id', 'created_at']);
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('reconciliation_events');
        Schema::dropIfExists('reconciliation_cases');
    }
};

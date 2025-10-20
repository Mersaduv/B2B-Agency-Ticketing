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
        // Enhance topup_requests table with security fields
        Schema::table('topup_requests', function (Blueprint $table) {
            $table->string('request_token', 64)->unique()->after('id');
            $table->string('ip_address', 45)->after('request_token');
            $table->string('user_agent', 500)->nullable()->after('ip_address');
            $table->json('security_metadata')->nullable()->after('user_agent');
            $table->string('approval_token', 64)->unique()->nullable()->after('security_metadata');
            $table->timestamp('expires_at')->nullable()->after('approval_token');
            $table->enum('priority', ['low', 'normal', 'high', 'urgent'])->default('normal')->after('expires_at');
            $table->decimal('min_amount', 15, 2)->default(0)->after('priority');
            $table->decimal('max_amount', 15, 2)->nullable()->after('min_amount');
            $table->string('rejection_reason')->nullable()->after('max_amount');
            $table->json('approval_chain')->nullable()->after('rejection_reason');
            $table->boolean('requires_dual_approval')->default(false)->after('approval_chain');
            $table->foreignId('second_approver')->nullable()->constrained('users')->after('requires_dual_approval');
            $table->timestamp('second_approved_at')->nullable()->after('second_approver');
            $table->string('second_approval_token', 64)->unique()->nullable()->after('second_approved_at');
            $table->boolean('is_fraud_suspected')->default(false)->after('second_approval_token');
            $table->json('fraud_indicators')->nullable()->after('is_fraud_suspected');
            $table->string('transaction_hash', 64)->unique()->nullable()->after('fraud_indicators');
        });

        // Enhance wallet_transactions table with security fields
        Schema::table('wallet_transactions', function (Blueprint $table) {
            $table->string('transaction_token', 64)->unique()->after('id');
            $table->string('ip_address', 45)->after('transaction_token');
            $table->string('user_agent', 500)->nullable()->after('ip_address');
            $table->json('security_metadata')->nullable()->after('user_agent');
            $table->string('transaction_hash', 64)->unique()->after('security_metadata');
            $table->enum('status', ['pending', 'completed', 'failed', 'cancelled', 'reversed'])->default('pending')->after('transaction_hash');
            $table->string('failure_reason')->nullable()->after('status');
            $table->json('verification_data')->nullable()->after('failure_reason');
            $table->boolean('is_automated')->default(false)->after('verification_data');
            $table->string('parent_transaction_id')->nullable()->after('is_automated');
            $table->decimal('fee_amount', 15, 2)->default(0)->after('parent_transaction_id');
            $table->string('fee_type')->nullable()->after('fee_amount');
            $table->json('metadata')->nullable()->after('fee_type');
        });

        // Create wallet_security_logs table for audit trail
        Schema::create('wallet_security_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('agency_id')->constrained('agencies');
            $table->string('action', 100);
            $table->string('entity_type', 50); // 'topup_request', 'wallet_transaction'
            $table->unsignedBigInteger('entity_id');
            $table->string('ip_address', 45);
            $table->string('user_agent', 500)->nullable();
            $table->json('request_data')->nullable();
            $table->json('response_data')->nullable();
            $table->string('risk_score', 10)->nullable();
            $table->json('security_flags')->nullable();
            $table->foreignId('user_id')->nullable()->constrained('users');
            $table->timestamp('created_at');

            $table->index(['agency_id', 'created_at']);
            $table->index(['entity_type', 'entity_id']);
            $table->index(['action', 'created_at']);
        });

        // Create wallet_limits table for transaction limits
        Schema::create('wallet_limits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('agency_id')->constrained('agencies');
            $table->string('limit_type', 50); // 'daily_topup', 'monthly_topup', 'single_transaction'
            $table->decimal('limit_amount', 15, 2);
            $table->decimal('used_amount', 15, 2)->default(0);
            $table->date('period_start');
            $table->date('period_end');
            $table->boolean('is_active')->default(true);
            $table->timestamps();

            $table->unique(['agency_id', 'limit_type', 'period_start']);
            $table->index(['agency_id', 'is_active']);
        });

        // Create wallet_approval_workflows table
        Schema::create('wallet_approval_workflows', function (Blueprint $table) {
            $table->id();
            $table->string('name', 100);
            $table->decimal('min_amount', 15, 2);
            $table->decimal('max_amount', 15, 2)->nullable();
            $table->json('approval_chain'); // Array of user roles/IDs
            $table->boolean('requires_dual_approval')->default(false);
            $table->integer('timeout_hours')->default(24);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // Create wallet_fraud_detection_rules table
        Schema::create('wallet_fraud_detection_rules', function (Blueprint $table) {
            $table->id();
            $table->string('rule_name', 100);
            $table->string('rule_type', 50); // 'amount', 'frequency', 'pattern', 'location'
            $table->json('conditions');
            $table->integer('risk_score');
            $table->string('action', 50); // 'block', 'flag', 'require_approval'
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('wallet_fraud_detection_rules');
        Schema::dropIfExists('wallet_approval_workflows');
        Schema::dropIfExists('wallet_limits');
        Schema::dropIfExists('wallet_security_logs');

        Schema::table('wallet_transactions', function (Blueprint $table) {
            $table->dropColumn([
                'transaction_token', 'ip_address', 'user_agent', 'security_metadata',
                'transaction_hash', 'status', 'failure_reason', 'verification_data',
                'is_automated', 'parent_transaction_id', 'fee_amount', 'fee_type', 'metadata'
            ]);
        });

        Schema::table('topup_requests', function (Blueprint $table) {
            $table->dropColumn([
                'request_token', 'ip_address', 'user_agent', 'security_metadata',
                'approval_token', 'expires_at', 'priority', 'min_amount', 'max_amount',
                'rejection_reason', 'approval_chain', 'requires_dual_approval',
                'second_approver', 'second_approved_at', 'second_approval_token',
                'is_fraud_suspected', 'fraud_indicators', 'transaction_hash'
            ]);
        });
    }
};

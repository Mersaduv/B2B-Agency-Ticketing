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
        Schema::table('bookings', function (Blueprint $table) {
            // اضافه کردن ستون‌های جدید که وجود ندارند
            if (!Schema::hasColumn('bookings', 'currency')) {
                $table->string('currency', 3)->default('AFN')->after('total_amount');
            }
            if (!Schema::hasColumn('bookings', 'ticket_path')) {
                $table->string('ticket_path')->nullable()->after('qr_code_data');
            }
            if (!Schema::hasColumn('bookings', 'ticket_url')) {
                $table->string('ticket_url')->nullable()->after('ticket_path');
            }
            if (!Schema::hasColumn('bookings', 'ticket_generated_at')) {
                $table->timestamp('ticket_generated_at')->nullable()->after('ticket_url');
            }
            if (!Schema::hasColumn('bookings', 'expires_at')) {
                $table->timestamp('expires_at')->nullable()->after('ticket_generated_at');
            }
            if (!Schema::hasColumn('bookings', 'idempotency_key')) {
                $table->string('idempotency_key')->nullable()->after('expires_at');
            }
            if (!Schema::hasColumn('bookings', 'created_by_ip')) {
                $table->string('created_by_ip')->nullable()->after('idempotency_key');
            }
            if (!Schema::hasColumn('bookings', 'created_by_user_agent')) {
                $table->string('created_by_user_agent')->nullable()->after('created_by_ip');
            }
            if (!Schema::hasColumn('bookings', 'refund_amount')) {
                $table->decimal('refund_amount', 10, 2)->nullable()->after('created_by_user_agent');
            }
            if (!Schema::hasColumn('bookings', 'refunded_at')) {
                $table->timestamp('refunded_at')->nullable()->after('refund_amount');
            }
            if (!Schema::hasColumn('bookings', 'refund_reason')) {
                $table->text('refund_reason')->nullable()->after('refunded_at');
            }

            // اضافه کردن index ها
            try {
                $table->index(['status', 'created_at']);
            } catch (\Exception $e) {
                // Index ممکن است قبلاً وجود داشته باشد
            }
            try {
                $table->index(['idempotency_key']);
            } catch (\Exception $e) {
                // Index ممکن است قبلاً وجود داشته باشد
            }
            try {
                $table->index(['agency_id', 'status']);
            } catch (\Exception $e) {
                // Index ممکن است قبلاً وجود داشته باشد
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropIndex(['pnr']);
            $table->dropIndex(['status', 'created_at']);
            $table->dropIndex(['idempotency_key']);
            $table->dropIndex(['agency_id', 'status']);

            $table->dropColumn([
                'pnr', 'status', 'payment_method', 'currency', 'ticket_path',
                'ticket_url', 'ticket_generated_at', 'expires_at', 'idempotency_key',
                'created_by_ip', 'created_by_user_agent', 'refund_amount',
                'refunded_at', 'refund_reason'
            ]);
        });
    }
};

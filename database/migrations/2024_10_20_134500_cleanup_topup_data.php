<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // One-time production cleanup. Skip safely when tables do not exist yet
        // (fresh installs / sqlite test migrations run chronologically).
        if (! Schema::hasTable('topup_requests')) {
            return;
        }

        if (Schema::hasTable('topup_requests')) {
            DB::table('topup_requests')->delete();
        }

        if (Schema::hasTable('wallet_transactions')) {
            DB::table('wallet_transactions')->where('type', 'credit')->delete();
        }

        if (Schema::hasTable('wallet_security_logs')) {
            DB::table('wallet_security_logs')->delete();
        }

        if (Schema::hasTable('audit_logs') && Schema::hasColumn('audit_logs', 'auditable_type')) {
            DB::table('audit_logs')->where('auditable_type', 'App\\Models\\TopupRequest')->delete();
            DB::table('audit_logs')->where('auditable_type', 'App\\Models\\WalletTransaction')->delete();
        }

        if (Schema::hasTable('agencies') && Schema::hasColumn('agencies', 'wallet_balance')) {
            DB::table('agencies')->update(['wallet_balance' => 0]);
        }

        if (Schema::hasTable('wallet_limits')) {
            DB::table('wallet_limits')->delete();
        }

        if (Schema::hasTable('wallet_fraud_detection_rules')) {
            DB::table('wallet_fraud_detection_rules')->delete();
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Irreversible data cleanup.
    }
};

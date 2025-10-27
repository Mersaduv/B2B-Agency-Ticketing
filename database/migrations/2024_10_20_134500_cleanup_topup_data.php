<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Delete all topup requests and related data
        echo "Deleting topup requests and related data..." . PHP_EOL;

        // 1. Delete topup requests
        $deleted = DB::table('topup_requests')->delete();
        echo "Deleted topup_requests: {$deleted}" . PHP_EOL;

        // 2. Delete wallet transactions related to topups (credit type)
        $deleted = DB::table('wallet_transactions')->where('type', 'credit')->delete();
        echo "Deleted wallet_transactions (credit): {$deleted}" . PHP_EOL;

        // 3. Delete wallet security logs
        $deleted = DB::table('wallet_security_logs')->delete(); 
        echo "Deleted wallet_security_logs: {$deleted}" . PHP_EOL;

        // 4. Delete audit logs if table exists
        if (Schema::hasTable('audit_logs')) {
            if (Schema::hasColumn('audit_logs', 'auditable_type')) {
                $deleted = DB::table('audit_logs')->where('auditable_type', 'App\\Models\\TopupRequest')->delete();
                echo "Deleted audit_logs (TopupRequest): {$deleted}" . PHP_EOL;
                
                $deleted = DB::table('audit_logs')->where('auditable_type', 'App\\Models\\WalletTransaction')->delete();
                echo "Deleted audit_logs (WalletTransaction): {$deleted}" . PHP_EOL;
            } else {
                echo "audit_logs table exists but auditable_type column not found" . PHP_EOL;
            }
        } else {
            echo "audit_logs table not found, skipping" . PHP_EOL;
        }

        // 6. Reset wallet balances to 0
        $updated = DB::table('agencies')->update(['wallet_balance' => 0]);
        echo "Reset agency wallet balances: {$updated}" . PHP_EOL;

        // 7. Delete wallet limits data if table exists
        if (Schema::hasTable('wallet_limits')) {
            $deleted = DB::table('wallet_limits')->delete();
            echo "Deleted wallet_limits: {$deleted}" . PHP_EOL;
        } else {
            echo "wallet_limits table not found, skipping" . PHP_EOL;
        }

        // 8. Delete fraud detection logs if table exists
        if (Schema::hasTable('wallet_fraud_detection_rules')) {
            $deleted = DB::table('wallet_fraud_detection_rules')->delete();
            echo "Deleted wallet_fraud_detection_rules: {$deleted}" . PHP_EOL;
        } else {
            echo "wallet_fraud_detection_rules table not found, skipping" . PHP_EOL;
        }

        echo "✅ All topup request data and related records deleted successfully!" . PHP_EOL;
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // This migration cannot be reversed as it deletes data
        echo "⚠️  This migration cannot be reversed as it permanently deletes data." . PHP_EOL;
    }
};

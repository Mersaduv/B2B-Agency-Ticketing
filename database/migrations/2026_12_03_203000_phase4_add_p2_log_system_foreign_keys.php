<?php

use App\Support\ForeignKeyMigrator as FK;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Phase 4 (P2): Logs / audit / reconciliation FKs.
 *
 * Prefer SET NULL on actor refs so deleting a user does not wipe history.
 * Skip polymorphic / non-id columns:
 * - audit_logs.model_id, operation_logs.entity_id, wallet_security_logs.entity_id
 * - operation_logs.correlation_id, scan_logs.scanner_id
 * - varchar actor/id fields (trips.created_by, booking_holds.created_by, parent_transaction_id, national ids)
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        FK::add('audit_logs', 'user_id', 'users', 'id', 'set null');

        FK::add('booking_events', 'booking_id', 'bookings', 'id', 'cascade');
        FK::add('booking_events', 'user_id', 'users', 'id', 'set null');

        FK::add('operation_logs', 'parent_id', 'operation_logs', 'id', 'set null');
        FK::add('operation_logs', 'user_id', 'users', 'id', 'set null');
        FK::add('operation_logs', 'agency_id', 'agencies', 'id', 'set null');
        FK::add('operation_logs', 'company_id', 'companies', 'id', 'set null');

        FK::add('reconciliation_cases', 'agency_id', 'agencies', 'id', 'restrict');
        FK::add('reconciliation_cases', 'assigned_to', 'users', 'id', 'set null');
        FK::add('reconciliation_cases', 'resolved_by', 'users', 'id', 'set null');
        FK::add('reconciliation_events', 'reconciliation_case_id', 'reconciliation_cases', 'id', 'cascade');
        FK::add('reconciliation_events', 'actor_id', 'users', 'id', 'set null');

        FK::add('scan_logs', 'booking_id', 'bookings', 'id', 'restrict');

        FK::add('wallet_security_logs', 'agency_id', 'agencies', 'id', 'restrict');
        FK::add('wallet_security_logs', 'user_id', 'users', 'id', 'set null');
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        $drops = [
            ['wallet_security_logs', 'user_id'],
            ['wallet_security_logs', 'agency_id'],
            ['scan_logs', 'booking_id'],
            ['reconciliation_events', 'actor_id'],
            ['reconciliation_events', 'reconciliation_case_id'],
            ['reconciliation_cases', 'resolved_by'],
            ['reconciliation_cases', 'assigned_to'],
            ['reconciliation_cases', 'agency_id'],
            ['operation_logs', 'company_id'],
            ['operation_logs', 'agency_id'],
            ['operation_logs', 'user_id'],
            ['operation_logs', 'parent_id'],
            ['booking_events', 'user_id'],
            ['booking_events', 'booking_id'],
            ['audit_logs', 'user_id'],
        ];

        foreach ($drops as [$table, $column]) {
            FK::dropIfExists($table, $column);
        }
    }
};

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
        Schema::table('bookings', function (Blueprint $table) {
            // Add operator/company reference (from trip->company_id)
            if (!Schema::hasColumn('bookings', 'operator_id')) {
                $table->foreignId('operator_id')->nullable()->after('agency_id')->constrained('companies')->nullOnDelete();
            }

            // Add issued_at timestamp (when ticket was actually issued)
            if (!Schema::hasColumn('bookings', 'issued_at')) {
                $table->timestamp('issued_at')->nullable()->after('booking_date');
            }

            // Add printed_at timestamp (when ticket was first printed)
            if (!Schema::hasColumn('bookings', 'printed_at')) {
                $table->timestamp('printed_at')->nullable()->after('issued_at');
            }

            // Add fare breakdown (JSON structure: base, tax, service_fee, commission_amount, currency)
            if (!Schema::hasColumn('bookings', 'fare_breakdown')) {
                $table->json('fare_breakdown')->nullable()->after('final_amount');
            }

            // Add wallet transaction reference
            if (!Schema::hasColumn('bookings', 'wallet_transaction_id')) {
                $table->foreignId('wallet_transaction_id')->nullable()->after('payment_status')->constrained('wallet_transactions')->nullOnDelete();
            }

            // Add issued_by (user who issued the ticket)
            if (!Schema::hasColumn('bookings', 'issued_by')) {
                $table->foreignId('issued_by')->nullable()->after('created_by')->constrained('users')->nullOnDelete();
            }

            // Add idempotency_key for preventing duplicate bookings
            if (!Schema::hasColumn('bookings', 'idempotency_key')) {
                $table->string('idempotency_key')->nullable()->unique()->after('booking_reference');
            }

            // Add contact_phone (customer contact number)
            if (!Schema::hasColumn('bookings', 'contact_phone')) {
                $table->string('contact_phone')->nullable()->after('emergency_contact_phone');
            }

            // Add notes (internal notes)
            if (!Schema::hasColumn('bookings', 'notes')) {
                $table->text('notes')->nullable()->after('special_requirements');
            }

            // Add qr_signature for security validation
            if (!Schema::hasColumn('bookings', 'qr_signature')) {
                $table->text('qr_signature')->nullable()->after('qr_code_data');
            }

            // Add settlement_run_id for accounting
            if (!Schema::hasColumn('bookings', 'settlement_run_id')) {
                $table->foreignId('settlement_run_id')->nullable()->after('company_commission')->constrained('settlement_runs')->nullOnDelete();
            }

            // Add financial_status
            if (!Schema::hasColumn('bookings', 'financial_status')) {
                $table->enum('financial_status', ['paid_by_agency', 'credited_to_operator', 'refund_pending', 'settled'])->nullable()->after('payment_status');
            }

            // Index for faster lookups
            $indexes = [
                ['name' => 'bookings_issued_at_status_index', 'columns' => ['issued_at', 'status']],
                ['name' => 'bookings_operator_id_booking_date_index', 'columns' => ['operator_id', 'booking_date']],
                ['name' => 'bookings_idempotency_key_index', 'columns' => ['idempotency_key']],
            ];

            foreach ($indexes as $index) {
                $indexExists = false;
                $existingIndexes = DB::select("SHOW INDEXES FROM bookings WHERE Key_name = ?", [$index['name']]);
                if (count($existingIndexes) > 0) {
                    $indexExists = true;
                }

                if (!$indexExists) {
                    $table->index($index['columns'], $index['name']);
                }
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            // Drop foreign keys
            if (Schema::hasColumn('bookings', 'operator_id')) {
                $table->dropForeign(['operator_id']);
            }
            if (Schema::hasColumn('bookings', 'wallet_transaction_id')) {
                $table->dropForeign(['wallet_transaction_id']);
            }
            if (Schema::hasColumn('bookings', 'issued_by')) {
                $table->dropForeign(['issued_by']);
            }
            if (Schema::hasColumn('bookings', 'settlement_run_id')) {
                $table->dropForeign(['settlement_run_id']);
            }

            // Drop indexes if they exist
            $indexes = [
                'bookings_issued_at_status_index',
                'bookings_operator_id_booking_date_index',
                'bookings_idempotency_key_index',
            ];

            foreach ($indexes as $indexName) {
                $existingIndexes = DB::select("SHOW INDEXES FROM bookings WHERE Key_name = ?", [$indexName]);
                if (count($existingIndexes) > 0) {
                    $table->dropIndex($indexName);
                }
            }

            // Drop columns
            $columnsToDrop = [
                'operator_id',
                'issued_at',
                'printed_at',
                'fare_breakdown',
                'wallet_transaction_id',
                'issued_by',
                'idempotency_key',
                'contact_phone',
                'notes',
                'qr_signature',
                'settlement_run_id',
                'financial_status',
            ];

            foreach ($columnsToDrop as $column) {
                if (Schema::hasColumn('bookings', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};

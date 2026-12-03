<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('companies')) {
            Schema::table('companies', function (Blueprint $table) {
                if (! Schema::hasColumn('companies', 'default_hold_minutes')) {
                    $table->unsignedTinyInteger('default_hold_minutes')->default(15)->after('is_active');
                }
                if (! Schema::hasColumn('companies', 'default_commission_percent')) {
                    $table->decimal('default_commission_percent', 5, 2)->nullable()->after('default_hold_minutes');
                }
            });
        }

        if (Schema::hasTable('settlement_runs')) {
            Schema::table('settlement_runs', function (Blueprint $table) {
                if (! Schema::hasColumn('settlement_runs', 'notes')) {
                    $table->text('notes')->nullable()->after('status');
                }
                if (! Schema::hasColumn('settlement_runs', 'approved_at')) {
                    $table->timestamp('approved_at')->nullable()->after('closed_at');
                }
                if (! Schema::hasColumn('settlement_runs', 'approved_by')) {
                    $table->foreignId('approved_by')->nullable()->after('approved_at')->constrained('users')->nullOnDelete();
                }
                if (! Schema::hasColumn('settlement_runs', 'paid_at')) {
                    $table->timestamp('paid_at')->nullable()->after('approved_by');
                }
                if (! Schema::hasColumn('settlement_runs', 'paid_by')) {
                    $table->foreignId('paid_by')->nullable()->after('paid_at')->constrained('users')->nullOnDelete();
                }
                if (! Schema::hasColumn('settlement_runs', 'paid_reference')) {
                    $table->string('paid_reference', 120)->nullable()->after('paid_by');
                }
            });
        }

        if (Schema::hasTable('support_tickets')) {
            Schema::table('support_tickets', function (Blueprint $table) {
                if (! Schema::hasColumn('support_tickets', 'company_id')) {
                    $table->foreignId('company_id')->nullable()->after('user_id')->constrained('companies')->nullOnDelete();
                }
                if (! Schema::hasColumn('support_tickets', 'agency_id')) {
                    $table->foreignId('agency_id')->nullable()->after('company_id')->constrained('agencies')->nullOnDelete();
                }
                if (! Schema::hasColumn('support_tickets', 'booking_id')) {
                    $table->foreignId('booking_id')->nullable()->after('agency_id')->constrained('bookings')->nullOnDelete();
                }
                if (! Schema::hasColumn('support_tickets', 'trip_id')) {
                    $table->foreignId('trip_id')->nullable()->after('booking_id')->constrained('trips')->nullOnDelete();
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('support_tickets')) {
            Schema::table('support_tickets', function (Blueprint $table) {
                foreach (['trip_id', 'booking_id', 'agency_id', 'company_id'] as $column) {
                    if (Schema::hasColumn('support_tickets', $column)) {
                        $table->dropConstrainedForeignId($column);
                    }
                }
            });
        }

        if (Schema::hasTable('settlement_runs')) {
            Schema::table('settlement_runs', function (Blueprint $table) {
                foreach (['paid_by', 'approved_by'] as $column) {
                    if (Schema::hasColumn('settlement_runs', $column)) {
                        $table->dropConstrainedForeignId($column);
                    }
                }
                foreach (['paid_reference', 'paid_at', 'approved_at', 'notes'] as $column) {
                    if (Schema::hasColumn('settlement_runs', $column)) {
                        $table->dropColumn($column);
                    }
                }
            });
        }

        if (Schema::hasTable('companies')) {
            Schema::table('companies', function (Blueprint $table) {
                foreach (['default_commission_percent', 'default_hold_minutes'] as $column) {
                    if (Schema::hasColumn('companies', $column)) {
                        $table->dropColumn($column);
                    }
                }
            });
        }
    }
};

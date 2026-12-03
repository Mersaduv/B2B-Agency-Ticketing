<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Normalize empty references so unique index works cleanly with NULLs.
        DB::table('wallet_transactions')
            ->where(function ($q) {
                $q->whereNull('reference')->orWhere('reference', '');
            })
            ->orderBy('id')
            ->chunkById(200, function ($rows) {
                foreach ($rows as $row) {
                    DB::table('wallet_transactions')
                        ->where('id', $row->id)
                        ->update(['reference' => null]);
                }
            });

        Schema::table('wallet_transactions', function (Blueprint $table) {
            $table->unique(['agency_id', 'reference'], 'wallet_tx_agency_reference_unique');
        });
    }

    public function down(): void
    {
        Schema::table('wallet_transactions', function (Blueprint $table) {
            $table->dropUnique('wallet_tx_agency_reference_unique');
        });
    }
};

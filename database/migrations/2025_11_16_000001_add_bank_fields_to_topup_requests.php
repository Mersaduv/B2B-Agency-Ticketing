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
        Schema::table('topup_requests', function (Blueprint $table) {
            $table->string('bank_name', 191)->nullable()->after('payment_method');
            $table->string('account_number', 191)->nullable()->after('bank_name');
            $table->string('reference_number', 191)->nullable()->after('account_number');
            $table->string('voucher_image_url', 1024)->nullable()->after('reference_number');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('topup_requests', function (Blueprint $table) {
            $table->dropColumn(['bank_name', 'account_number', 'reference_number', 'voucher_image_url']);
        });
    }
};



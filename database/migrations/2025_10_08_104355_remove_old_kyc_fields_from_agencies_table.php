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
        Schema::table('agencies', function (Blueprint $table) {
            // Remove old KYC fields that are no longer needed
            $table->dropColumn([
                'tax_certificate_path',
                'bank_account_document_path',
                'identity_document_path'
            ]);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('agencies', function (Blueprint $table) {
            $table->string('tax_certificate_path')->nullable()->after('business_license_path');
            $table->string('bank_account_document_path')->nullable()->after('tax_certificate_path');
            $table->string('identity_document_path')->nullable()->after('bank_account_document_path');
        });
    }
};

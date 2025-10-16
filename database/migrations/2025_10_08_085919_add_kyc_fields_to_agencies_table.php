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
            // KYC Documents
            $table->string('business_license_path')->nullable()->after('license_number');
            $table->string('tax_certificate_path')->nullable()->after('business_license_path');
            $table->string('bank_account_document_path')->nullable()->after('tax_certificate_path');
            $table->string('identity_document_path')->nullable()->after('bank_account_document_path');

            // KYC Status and Notes
            $table->enum('kyc_status', ['pending', 'approved', 'rejected', 'under_review'])->default('pending')->after('status');
            $table->text('kyc_notes')->nullable()->after('kyc_status');
            $table->timestamp('kyc_submitted_at')->nullable()->after('kyc_notes');
            $table->timestamp('kyc_approved_at')->nullable()->after('kyc_submitted_at');
            $table->foreignId('kyc_approved_by')->nullable()->constrained('users')->after('kyc_approved_at');

            // Additional business information
            $table->string('business_type')->nullable()->after('city'); // e.g., 'travel_agency', 'bus_company'
            $table->string('registration_number')->nullable()->after('business_type');
            $table->date('establishment_date')->nullable()->after('registration_number');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('agencies', function (Blueprint $table) {
            $table->dropColumn([
                'business_license_path',
                'tax_certificate_path',
                'bank_account_document_path',
                'identity_document_path',
                'kyc_status',
                'kyc_notes',
                'kyc_submitted_at',
                'kyc_approved_at',
                'kyc_approved_by',
                'business_type',
                'registration_number',
                'establishment_date'
            ]);
        });
    }
};

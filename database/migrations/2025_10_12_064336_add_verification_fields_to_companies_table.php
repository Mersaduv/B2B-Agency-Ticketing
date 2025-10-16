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
        Schema::table('companies', function (Blueprint $table) {
            $table->enum('verification_status', ['pending', 'approved', 'rejected', 'under_review'])->default('pending');
            $table->timestamp('verification_submitted_at')->nullable();
            $table->timestamp('verification_approved_at')->nullable();
            $table->text('verification_notes')->nullable();

            // Document paths
            $table->string('company_logo_path')->nullable();
            $table->string('office_exterior_path')->nullable();
            $table->string('owner_photo_path')->nullable();
            $table->string('business_license_path')->nullable();
            $table->string('transport_license_path')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('companies', function (Blueprint $table) {
            $table->dropColumn([
                'verification_status',
                'verification_submitted_at',
                'verification_approved_at',
                'verification_notes',
                'company_logo_path',
                'office_exterior_path',
                'owner_photo_path',
                'business_license_path',
                'transport_license_path'
            ]);
        });
    }
};

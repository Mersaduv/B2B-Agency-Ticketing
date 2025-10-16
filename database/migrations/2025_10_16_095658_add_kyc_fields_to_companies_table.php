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
            // Add KYC fields for transport companies
            $table->string('tazkira_number')->nullable()->after('transport_license_path');
            $table->enum('gender', ['male', 'female'])->nullable()->after('tazkira_number');
            $table->date('birth_date')->nullable()->after('gender');
            $table->date('establishment_date')->nullable()->after('birth_date');
            $table->json('additional_addresses')->nullable()->after('establishment_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('companies', function (Blueprint $table) {
            $table->dropColumn([
                'tazkira_number',
                'gender',
                'birth_date',
                'establishment_date',
                'additional_addresses'
            ]);
        });
    }
};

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
            // Personal Information
            $table->string('tazkira_number')->nullable()->after('establishment_date');
            $table->enum('gender', ['male', 'female'])->nullable()->after('tazkira_number');
            $table->date('birth_date')->nullable()->after('gender');

            // Document Images
            $table->string('agency_logo_path')->nullable()->after('birth_date');
            $table->string('office_exterior_path')->nullable()->after('agency_logo_path');
            $table->string('owner_photo_path')->nullable()->after('office_exterior_path');

            // Additional Addresses (JSON)
            $table->json('additional_addresses')->nullable()->after('owner_photo_path');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('agencies', function (Blueprint $table) {
            $table->dropColumn([
                'tazkira_number',
                'gender',
                'birth_date',
                'agency_logo_path',
                'office_exterior_path',
                'owner_photo_path',
                'additional_addresses'
            ]);
        });
    }
};

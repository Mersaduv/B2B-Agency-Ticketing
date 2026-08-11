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
        Schema::table('cities', function (Blueprint $table) {
            if (!Schema::hasColumn('cities', 'code')) {
                $table->string('code', 10)->nullable()->after('name_en');
                $table->unique('code');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('cities', function (Blueprint $table) {
            if (Schema::hasColumn('cities', 'code')) {
                try {
                    $table->dropUnique('cities_code_unique');
                } catch (\Throwable $e) {
                    // Ignore if index does not exist
                }
                $table->dropColumn('code');
            }
        });
    }
};


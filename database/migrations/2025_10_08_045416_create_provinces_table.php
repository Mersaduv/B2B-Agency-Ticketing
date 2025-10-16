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
        Schema::create('provinces', function (Blueprint $table) {
            $table->id();
            $table->string('name_dari', 100); // نام دری
            $table->string('name_pashto', 100); // نام پشتو
            $table->string('name_english', 100); // نام انگلیسی
            $table->string('code', 10)->unique(); // کد ولایت
            $table->integer('sort_order')->default(0); // ترتیب نمایش
            $table->boolean('is_active')->default(true); // فعال/غیرفعال
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('provinces');
    }
};

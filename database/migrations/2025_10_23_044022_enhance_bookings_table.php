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
        Schema::table('bookings', function (Blueprint $table) {
            // Add PNR and QR code fields
            $table->string('pnr_code', 10)->unique()->after('booking_reference');
            $table->string('qr_code', 255)->nullable()->after('pnr_code');
            $table->text('qr_code_data')->nullable()->after('qr_code');

            // Add passenger details
            $table->string('passenger_gender', 10)->nullable()->after('passenger_national_id');
            $table->date('passenger_birth_date')->nullable()->after('passenger_gender');
            $table->string('passenger_email')->nullable()->after('passenger_birth_date');
            $table->text('passenger_address')->nullable()->after('passenger_email');
            $table->string('emergency_contact_name')->nullable()->after('passenger_address');
            $table->string('emergency_contact_phone')->nullable()->after('emergency_contact_name');

            // Add booking details
            $table->string('booking_type', 20)->default('regular')->after('status'); // regular, group, corporate
            $table->text('special_requirements')->nullable()->after('booking_type');
            $table->json('seat_preferences')->nullable()->after('special_requirements');
            $table->decimal('discount_amount', 10, 2)->default(0)->after('total_amount');
            $table->decimal('tax_amount', 10, 2)->default(0)->after('discount_amount');
            $table->decimal('final_amount', 10, 2)->after('tax_amount');
            $table->string('payment_method', 50)->nullable()->after('final_amount');
            $table->string('payment_status', 20)->default('pending')->after('payment_method');
            $table->string('payment_reference')->nullable()->after('payment_status');

            // Add booking metadata
            $table->json('booking_metadata')->nullable()->after('payment_reference');
            $table->string('booking_source', 50)->default('agency')->after('booking_metadata');
            $table->string('booking_channel', 50)->default('web')->after('booking_source');
            $table->ipAddress('booking_ip')->nullable()->after('booking_channel');
            $table->text('user_agent')->nullable()->after('booking_ip');

            // Add timestamps for different stages
            $table->timestamp('confirmed_at')->nullable()->after('booking_date');
            $table->timestamp('cancelled_at')->nullable()->after('confirmed_at');
            $table->timestamp('completed_at')->nullable()->after('cancelled_at');
            $table->timestamp('expires_at')->nullable()->after('completed_at');

            // Add cancellation details
            $table->string('cancellation_reason')->nullable()->after('expires_at');
            $table->decimal('cancellation_fee', 10, 2)->default(0)->after('cancellation_reason');
            $table->decimal('refund_amount', 10, 2)->default(0)->after('cancellation_fee');

            // Add group booking support
            $table->string('group_booking_id')->nullable()->after('refund_amount');
            $table->integer('group_size')->default(1)->after('group_booking_id');

            // Add commission fields
            $table->decimal('agency_commission', 10, 2)->default(0)->after('group_size');
            $table->decimal('company_commission', 10, 2)->default(0)->after('agency_commission');

            // Add audit fields
            $table->unsignedBigInteger('created_by')->nullable()->after('company_commission');
            $table->unsignedBigInteger('updated_by')->nullable()->after('created_by');
            $table->unsignedBigInteger('confirmed_by')->nullable()->after('updated_by');
            $table->unsignedBigInteger('cancelled_by')->nullable()->after('confirmed_by');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('bookings', function (Blueprint $table) {
            $table->dropColumn([
                'pnr_code', 'qr_code', 'qr_code_data',
                'passenger_gender', 'passenger_birth_date', 'passenger_email', 'passenger_address',
                'emergency_contact_name', 'emergency_contact_phone',
                'booking_type', 'special_requirements', 'seat_preferences',
                'discount_amount', 'tax_amount', 'final_amount',
                'payment_method', 'payment_status', 'payment_reference',
                'booking_metadata', 'booking_source', 'booking_channel', 'booking_ip', 'user_agent',
                'confirmed_at', 'cancelled_at', 'completed_at', 'expires_at',
                'cancellation_reason', 'cancellation_fee', 'refund_amount',
                'group_booking_id', 'group_size',
                'agency_commission', 'company_commission',
                'created_by', 'updated_by', 'confirmed_by', 'cancelled_by'
            ]);
        });
    }
};

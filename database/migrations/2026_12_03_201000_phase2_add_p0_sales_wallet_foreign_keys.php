<?php

use App\Support\ForeignKeyMigrator as FK;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Phase 2 (P0): Financial/sales integrity FKs + required transport prerequisites.
 *
 * Rules:
 * - Money graphs: RESTRICT (no accidental cascade delete of ledger/booking parents)
 * - Optional actor/audit refs: SET NULL
 * - Seat inventory under trip: CASCADE on trip_id
 * - Passengers under booking: CASCADE on booking_id
 * - Circular pairs added last with nullable side SET NULL:
 *   users <-> agencies, trip_seats.booking_id <-> bookings.seat_id
 * - Skip wallet_transactions.parent_transaction_id (varchar, not an id FK)
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        // 1) Geo + company masters
        FK::add('cities', 'province_id', 'provinces', 'id', 'set null');

        // 2) Agencies/users circular-safe: membership first, then agency actor refs
        FK::add('users', 'agency_id', 'agencies', 'id', 'set null');
        FK::add('users', 'company_id', 'companies', 'id', 'set null');
        FK::add('agencies', 'approved_by', 'users', 'id', 'set null');
        FK::add('agencies', 'kyc_approved_by', 'users', 'id', 'set null');

        // 3) Routes / fleet prerequisites for trips
        FK::add('routes', 'company_id', 'companies', 'id', 'set null');
        FK::add('routes', 'origin_city_id', 'cities', 'id', 'restrict');
        FK::add('routes', 'destination_city_id', 'cities', 'id', 'restrict');
        FK::add('vehicles', 'company_id', 'companies', 'id', 'restrict');
        FK::add('drivers', 'company_id', 'companies', 'id', 'restrict');

        // 4) Schedules (core refs only; terminals/vehicle_types in phase 3)
        FK::add('trip_schedules', 'operator_id', 'companies', 'id', 'restrict');
        FK::add('trip_schedules', 'route_id', 'routes', 'id', 'restrict');

        // 5) Trips
        FK::add('trips', 'company_id', 'companies', 'id', 'restrict');
        FK::add('trips', 'route_id', 'routes', 'id', 'restrict');
        FK::add('trips', 'vehicle_id', 'vehicles', 'id', 'set null');
        FK::add('trips', 'driver_id', 'drivers', 'id', 'set null');
        FK::add('trips', 'schedule_id', 'trip_schedules', 'id', 'set null');

        // 6) Seat inventory (trip side only; booking circular later)
        FK::add('trip_seats', 'trip_id', 'trips', 'id', 'cascade');
        FK::add('trip_seats', 'held_by_agency_id', 'agencies', 'id', 'set null');

        // 7) Wallet / topup / settlement / limits
        FK::add('wallet_transactions', 'agency_id', 'agencies', 'id', 'restrict');
        FK::add('wallet_transactions', 'processed_by', 'users', 'id', 'set null');
        FK::add('topup_requests', 'agency_id', 'agencies', 'id', 'restrict');
        FK::add('topup_requests', 'processed_by', 'users', 'id', 'set null');
        FK::add('settlement_runs', 'company_id', 'companies', 'id', 'restrict');
        FK::add('settlement_runs', 'approved_by', 'users', 'id', 'set null');
        FK::add('settlement_runs', 'paid_by', 'users', 'id', 'set null');
        FK::add('settlement_runs', 'created_by', 'users', 'id', 'set null');
        FK::add('wallet_limits', 'agency_id', 'agencies', 'id', 'restrict');

        // 8) Bookings (except seat_id circular)
        FK::add('bookings', 'agency_id', 'agencies', 'id', 'restrict');
        FK::add('bookings', 'trip_id', 'trips', 'id', 'restrict');
        FK::add('bookings', 'operator_id', 'companies', 'id', 'set null');
        FK::add('bookings', 'wallet_transaction_id', 'wallet_transactions', 'id', 'set null');
        FK::add('bookings', 'settlement_run_id', 'settlement_runs', 'id', 'set null');
        FK::add('bookings', 'created_by', 'users', 'id', 'set null');
        FK::add('bookings', 'confirmed_by', 'users', 'id', 'set null');
        FK::add('bookings', 'cancelled_by', 'users', 'id', 'set null');
        FK::add('bookings', 'issued_by', 'users', 'id', 'set null');
        FK::add('booking_passengers', 'booking_id', 'bookings', 'id', 'cascade');

        // 9) Circular booking <-> seat (nullable side first)
        FK::add('trip_seats', 'booking_id', 'bookings', 'id', 'set null');
        FK::add('bookings', 'seat_id', 'trip_seats', 'id', 'restrict');
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        $drops = [
            ['bookings', 'seat_id'],
            ['trip_seats', 'booking_id'],
            ['booking_passengers', 'booking_id'],
            ['bookings', 'issued_by'],
            ['bookings', 'cancelled_by'],
            ['bookings', 'confirmed_by'],
            ['bookings', 'created_by'],
            ['bookings', 'settlement_run_id'],
            ['bookings', 'wallet_transaction_id'],
            ['bookings', 'operator_id'],
            ['bookings', 'trip_id'],
            ['bookings', 'agency_id'],
            ['wallet_limits', 'agency_id'],
            ['settlement_runs', 'created_by'],
            ['settlement_runs', 'paid_by'],
            ['settlement_runs', 'approved_by'],
            ['settlement_runs', 'company_id'],
            ['topup_requests', 'processed_by'],
            ['topup_requests', 'agency_id'],
            ['wallet_transactions', 'processed_by'],
            ['wallet_transactions', 'agency_id'],
            ['trip_seats', 'held_by_agency_id'],
            ['trip_seats', 'trip_id'],
            ['trips', 'schedule_id'],
            ['trips', 'driver_id'],
            ['trips', 'vehicle_id'],
            ['trips', 'route_id'],
            ['trips', 'company_id'],
            ['trip_schedules', 'route_id'],
            ['trip_schedules', 'operator_id'],
            ['drivers', 'company_id'],
            ['vehicles', 'company_id'],
            ['routes', 'destination_city_id'],
            ['routes', 'origin_city_id'],
            ['routes', 'company_id'],
            ['agencies', 'kyc_approved_by'],
            ['agencies', 'approved_by'],
            ['users', 'company_id'],
            ['users', 'agency_id'],
            ['cities', 'province_id'],
        ];

        foreach ($drops as [$table, $column]) {
            FK::dropIfExists($table, $column);
        }
    }
};

<?php

use App\Support\ForeignKeyMigrator as FK;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Phase 3 (P1): Transport operations + auth/RBAC + support ticket graph.
 *
 * Skipped (not real integer FKs / polymorphic):
 * - booking_holds.created_by (varchar)
 * - trips.created_by / updated_by (varchar)
 * - national_id / group_booking_id / passenger_national_id
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        // Terminals / stops / vehicle types / schedules remaining
        FK::add('terminals', 'city_id', 'cities', 'id', 'restrict');
        FK::add('terminals', 'company_id', 'companies', 'id', 'set null');
        FK::add('stops', 'company_id', 'companies', 'id', 'restrict');
        FK::add('trip_schedules', 'vehicle_type_id', 'vehicle_types', 'id', 'restrict');
        FK::add('trip_schedules', 'departure_terminal_id', 'terminals', 'id', 'restrict');
        FK::add('trip_schedules', 'arrival_terminal_id', 'terminals', 'id', 'restrict');

        // Trip operational extras
        FK::add('trips', 'co_driver_id', 'drivers', 'id', 'set null');
        FK::add('trips', 'vehicle_type_id', 'vehicle_types', 'id', 'set null');
        FK::add('trips', 'departure_terminal_id', 'terminals', 'id', 'set null');
        FK::add('trips', 'arrival_terminal_id', 'terminals', 'id', 'set null');

        // Legacy seat map + holds + maintenance + manifests
        FK::add('seats', 'trip_id', 'trips', 'id', 'cascade');
        FK::add('booking_holds', 'trip_id', 'trips', 'id', 'cascade');
        FK::add('booking_holds', 'seat_id', 'seats', 'id', 'cascade');
        FK::add('booking_holds', 'agency_id', 'agencies', 'id', 'restrict');
        FK::add('maintenances', 'vehicle_id', 'vehicles', 'id', 'restrict');
        FK::add('manifests', 'trip_id', 'trips', 'id', 'restrict');
        FK::add('manifests', 'booking_id', 'bookings', 'id', 'restrict');

        // Auth / RBAC / sessions
        FK::add('role_permissions', 'role_id', 'roles', 'id', 'cascade');
        FK::add('role_permissions', 'permission_id', 'permissions', 'id', 'cascade');
        FK::add('user_roles', 'user_id', 'users', 'id', 'cascade');
        FK::add('user_roles', 'role_id', 'roles', 'id', 'cascade');
        FK::add('sessions', 'user_id', 'users', 'id', 'set null');

        // Support
        FK::add('support_tickets', 'user_id', 'users', 'id', 'restrict');
        FK::add('support_tickets', 'company_id', 'companies', 'id', 'set null');
        FK::add('support_tickets', 'agency_id', 'agencies', 'id', 'set null');
        FK::add('support_tickets', 'booking_id', 'bookings', 'id', 'set null');
        FK::add('support_tickets', 'trip_id', 'trips', 'id', 'set null');
        FK::add('support_ticket_messages', 'support_ticket_id', 'support_tickets', 'id', 'cascade');
        FK::add('support_ticket_messages', 'user_id', 'users', 'id', 'restrict');

        // Mild actor refs still in ops domain
        FK::add('routes', 'created_by', 'users', 'id', 'set null');
        FK::add('bookings', 'updated_by', 'users', 'id', 'set null');
    }

    public function down(): void
    {
        if (DB::getDriverName() !== 'mysql') {
            return;
        }

        $drops = [
            ['bookings', 'updated_by'],
            ['routes', 'created_by'],
            ['support_ticket_messages', 'user_id'],
            ['support_ticket_messages', 'support_ticket_id'],
            ['support_tickets', 'trip_id'],
            ['support_tickets', 'booking_id'],
            ['support_tickets', 'agency_id'],
            ['support_tickets', 'company_id'],
            ['support_tickets', 'user_id'],
            ['sessions', 'user_id'],
            ['user_roles', 'role_id'],
            ['user_roles', 'user_id'],
            ['role_permissions', 'permission_id'],
            ['role_permissions', 'role_id'],
            ['manifests', 'booking_id'],
            ['manifests', 'trip_id'],
            ['maintenances', 'vehicle_id'],
            ['booking_holds', 'agency_id'],
            ['booking_holds', 'seat_id'],
            ['booking_holds', 'trip_id'],
            ['seats', 'trip_id'],
            ['trips', 'arrival_terminal_id'],
            ['trips', 'departure_terminal_id'],
            ['trips', 'vehicle_type_id'],
            ['trips', 'co_driver_id'],
            ['trip_schedules', 'arrival_terminal_id'],
            ['trip_schedules', 'departure_terminal_id'],
            ['trip_schedules', 'vehicle_type_id'],
            ['stops', 'company_id'],
            ['terminals', 'company_id'],
            ['terminals', 'city_id'],
        ];

        foreach ($drops as [$table, $column]) {
            FK::dropIfExists($table, $column);
        }
    }
};

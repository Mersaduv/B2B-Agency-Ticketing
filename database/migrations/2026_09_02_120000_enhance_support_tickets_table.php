<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('support_tickets', function (Blueprint $table) {
            $table->string('priority', 20)->default('normal')->after('status');
            $table->string('category', 40)->default('general')->after('priority');
            $table->string('ticket_number', 30)->nullable()->unique()->after('id');
            $table->timestamp('last_reply_at')->nullable()->after('admin_reply');
            $table->timestamp('closed_at')->nullable()->after('last_reply_at');
        });

        Schema::create('support_ticket_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('support_ticket_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->text('body');
            $table->boolean('is_staff')->default(false);
            $table->timestamps();
        });

        $tickets = DB::table('support_tickets')->orderBy('id')->get();

        foreach ($tickets as $ticket) {
            $ticketNumber = 'TKT-' . str_pad((string) $ticket->id, 6, '0', STR_PAD_LEFT);

            DB::table('support_tickets')->where('id', $ticket->id)->update([
                'ticket_number' => $ticketNumber,
            ]);

            if (! empty($ticket->message)) {
                DB::table('support_ticket_messages')->insert([
                    'support_ticket_id' => $ticket->id,
                    'user_id' => $ticket->user_id,
                    'body' => $ticket->message,
                    'is_staff' => false,
                    'created_at' => $ticket->created_at,
                    'updated_at' => $ticket->updated_at,
                ]);
            }

            if (! empty($ticket->admin_reply)) {
                $adminUserId = DB::table('users')
                    ->whereIn('role', ['admin', 'super_admin'])
                    ->value('id') ?? $ticket->user_id;

                DB::table('support_ticket_messages')->insert([
                    'support_ticket_id' => $ticket->id,
                    'user_id' => $adminUserId,
                    'body' => $ticket->admin_reply,
                    'is_staff' => true,
                    'created_at' => $ticket->updated_at,
                    'updated_at' => $ticket->updated_at,
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('support_ticket_messages');

        Schema::table('support_tickets', function (Blueprint $table) {
            $table->dropColumn(['priority', 'category', 'ticket_number', 'last_reply_at', 'closed_at']);
        });
    }
};

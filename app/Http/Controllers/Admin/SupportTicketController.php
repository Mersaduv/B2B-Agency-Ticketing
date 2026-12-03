<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Models\SupportTicketMessage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class SupportTicketController extends Controller
{
    public function index(Request $request)
    {
        $status = $request->string('status')->toString();
        $panel = $request->string('panel')->toString();
        $priority = $request->string('priority')->toString();
        $search = trim($request->string('search')->toString());

        $query = SupportTicket::query()
            ->with([
                'user:id,name,username,email,agency_id,company_id',
                'user.agency:id,name',
                'company:id,name',
                'agency:id,name',
                'booking:id,pnr_code',
            ])
            ->withCount('messages')
            ->latest('updated_at');

        if ($status && in_array($status, SupportTicket::STATUSES, true)) {
            $query->where('status', $status);
        }

        if ($panel && in_array($panel, ['agency', 'transport'], true)) {
            $query->where('panel', $panel);
        }

        if ($priority && in_array($priority, SupportTicket::PRIORITIES, true)) {
            $query->where('priority', $priority);
        }

        if ($search !== '') {
            $query->where(function ($q) use ($search) {
                $q->where('subject', 'like', "%{$search}%")
                    ->orWhere('ticket_number', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($userQuery) use ($search) {
                        $userQuery->where('name', 'like', "%{$search}%")
                            ->orWhere('username', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    });
            });
        }

        $tickets = $query->paginate(20)->withQueryString();

        return Inertia::render('Admin/Support/Index', [
            'tickets' => $tickets,
            'stats' => [
                'total' => SupportTicket::count(),
                'open' => SupportTicket::where('status', 'open')->count(),
                'in_progress' => SupportTicket::where('status', 'in_progress')->count(),
                'answered' => SupportTicket::where('status', 'answered')->count(),
                'closed' => SupportTicket::where('status', 'closed')->count(),
            ],
            'filters' => [
                'status' => $status ?: null,
                'panel' => $panel ?: null,
                'priority' => $priority ?: null,
                'search' => $search ?: null,
            ],
        ]);
    }

    public function show(SupportTicket $ticket)
    {
        $ticket->load([
            'messages.user:id,name,username,role',
            'user:id,name,username,email,phone_number,agency_id,company_id',
            'user.agency:id,name,city',
            'user.company:id,name,city',
            'company:id,name',
            'agency:id,name',
            'booking:id,pnr_code,passenger_name,status',
        ]);

        return Inertia::render('Admin/Support/Show', [
            'ticket' => $ticket,
        ]);
    }

    public function reply(Request $request, SupportTicket $ticket)
    {
        if ($ticket->isClosed()) {
            return back()->with('error', 'این تیکت بسته شده است.');
        }

        $data = $request->validate([
            'message' => 'required|string|max:5000',
            'status' => 'required|in:' . implode(',', SupportTicket::STATUSES),
        ]);

        DB::transaction(function () use ($ticket, $data) {
            SupportTicketMessage::create([
                'support_ticket_id' => $ticket->id,
                'user_id' => Auth::id(),
                'body' => $data['message'],
                'is_staff' => true,
            ]);

            $updates = [
                'status' => $data['status'],
                'admin_reply' => $data['message'],
                'last_reply_at' => now(),
            ];

            if ($data['status'] === 'closed') {
                $updates['closed_at'] = now();
            } else {
                $updates['closed_at'] = null;
            }

            $ticket->update($updates);
        });

        return back()->with('success', 'پاسخ ثبت شد.');
    }

    public function updateStatus(Request $request, SupportTicket $ticket)
    {
        $data = $request->validate([
            'status' => 'required|in:' . implode(',', SupportTicket::STATUSES),
        ]);

        $updates = ['status' => $data['status']];

        if ($data['status'] === 'closed') {
            $updates['closed_at'] = now();
        } else {
            $updates['closed_at'] = null;
        }

        $ticket->update($updates);

        return back()->with('success', 'وضعیت تیکت به‌روزرسانی شد.');
    }
}

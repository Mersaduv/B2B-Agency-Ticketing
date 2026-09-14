<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\SupportTicket;
use App\Models\SupportTicketMessage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class SupportController extends Controller
{
    public function index(Request $request)
    {
        $userId = Auth::id();
        $status = $request->string('status')->toString();

        $query = SupportTicket::query()
            ->where('user_id', $userId)
            ->where('panel', 'agency')
            ->withCount('messages')
            ->latest('updated_at');

        if ($status && in_array($status, SupportTicket::STATUSES, true)) {
            $query->where('status', $status);
        }

        $tickets = $query->paginate(15)->withQueryString();

        $baseQuery = SupportTicket::query()->where('user_id', $userId)->where('panel', 'agency');

        return Inertia::render('Agency/Support/Index', [
            'tickets' => $tickets,
            'stats' => [
                'total' => (clone $baseQuery)->count(),
                'open' => (clone $baseQuery)->where('status', 'open')->count(),
                'in_progress' => (clone $baseQuery)->where('status', 'in_progress')->count(),
                'answered' => (clone $baseQuery)->where('status', 'answered')->count(),
                'closed' => (clone $baseQuery)->where('status', 'closed')->count(),
            ],
            'filters' => [
                'status' => $status ?: null,
            ],
        ]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'subject' => 'required|string|max:200',
            'message' => 'required|string|max:5000',
            'category' => 'nullable|in:' . implode(',', SupportTicket::CATEGORIES),
            'priority' => 'nullable|in:' . implode(',', SupportTicket::PRIORITIES),
        ]);

        $ticket = DB::transaction(function () use ($data) {
            $ticket = SupportTicket::create([
                'user_id' => Auth::id(),
                'panel' => 'agency',
                'subject' => $data['subject'],
                'message' => $data['message'],
                'category' => $data['category'] ?? 'general',
                'priority' => $data['priority'] ?? 'normal',
                'status' => 'open',
                'last_reply_at' => now(),
            ]);

            SupportTicketMessage::create([
                'support_ticket_id' => $ticket->id,
                'user_id' => Auth::id(),
                'body' => $data['message'],
                'is_staff' => false,
            ]);

            return $ticket;
        });

        return redirect()
            ->route('agency.support.show', $ticket)
            ->with('success', 'تیکت با موفقیت ثبت شد.');
    }

    public function show(SupportTicket $ticket)
    {
        $this->authorizeTicket($ticket);

        $ticket->load([
            'messages.user:id,fullname,username,role',
            'user:id,fullname,username',
        ]);

        return Inertia::render('Agency/Support/Show', [
            'ticket' => $ticket,
        ]);
    }

    public function reply(Request $request, SupportTicket $ticket)
    {
        $this->authorizeTicket($ticket);

        if ($ticket->isClosed()) {
            return back()->with('error', 'این تیکت بسته شده و امکان ارسال پیام وجود ندارد.');
        }

        $data = $request->validate([
            'message' => 'required|string|max:5000',
        ]);

        DB::transaction(function () use ($ticket, $data) {
            SupportTicketMessage::create([
                'support_ticket_id' => $ticket->id,
                'user_id' => Auth::id(),
                'body' => $data['message'],
                'is_staff' => false,
            ]);

            $ticket->update([
                'status' => 'open',
                'last_reply_at' => now(),
                'closed_at' => null,
            ]);
        });

        return back()->with('success', 'پیام شما ارسال شد.');
    }

    public function close(SupportTicket $ticket)
    {
        $this->authorizeTicket($ticket);

        if ($ticket->isClosed()) {
            return back()->with('error', 'این تیکت قبلاً بسته شده است.');
        }

        $ticket->update([
            'status' => 'closed',
            'closed_at' => now(),
        ]);

        return back()->with('success', 'تیکت بسته شد.');
    }

    private function authorizeTicket(SupportTicket $ticket): void
    {
        abort_unless(
            $ticket->user_id === Auth::id() && $ticket->panel === 'agency',
            403
        );
    }
}

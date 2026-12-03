<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Agency;
use App\Models\Booking;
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
        $companyId = Auth::user()->company_id;
        $status = $request->string('status')->toString();

        $query = SupportTicket::query()
            ->where('company_id', $companyId)
            ->where('panel', 'transport')
            ->with(['user:id,name', 'agency:id,name', 'booking:id,pnr_code'])
            ->withCount('messages')
            ->latest('updated_at');

        if ($status && in_array($status, SupportTicket::STATUSES, true)) {
            $query->where('status', $status);
        }

        $base = SupportTicket::query()->where('company_id', $companyId)->where('panel', 'transport');

        return Inertia::render('Transport/Support/Index', [
            'tickets' => $query->paginate(15)->withQueryString(),
            'stats' => [
                'total' => (clone $base)->count(),
                'open' => (clone $base)->where('status', 'open')->count(),
                'in_progress' => (clone $base)->where('status', 'in_progress')->count(),
                'answered' => (clone $base)->where('status', 'answered')->count(),
                'closed' => (clone $base)->where('status', 'closed')->count(),
            ],
            'filters' => ['status' => $status ?: null],
            'agencies' => Agency::query()
                ->whereIn('id', Booking::query()
                    ->where(function ($q) use ($companyId) {
                        $q->where('operator_id', $companyId)
                            ->orWhereHas('trip', fn ($t) => $t->where('company_id', $companyId));
                    })
                    ->distinct()
                    ->pluck('agency_id'))
                ->orderBy('name')
                ->get(['id', 'name']),
        ]);
    }

    public function store(Request $request)
    {
        $companyId = Auth::user()->company_id;

        $data = $request->validate([
            'subject' => 'required|string|max:200',
            'message' => 'required|string|max:5000',
            'category' => 'nullable|in:' . implode(',', SupportTicket::CATEGORIES),
            'priority' => 'nullable|in:' . implode(',', SupportTicket::PRIORITIES),
            'agency_id' => 'nullable|exists:agencies,id',
            'booking_id' => 'nullable|exists:bookings,id',
            'trip_id' => 'nullable|exists:trips,id',
        ]);

        if (! empty($data['booking_id'])) {
            $owns = Booking::query()
                ->whereKey($data['booking_id'])
                ->where(function ($q) use ($companyId) {
                    $q->where('operator_id', $companyId)
                        ->orWhereHas('trip', fn ($t) => $t->where('company_id', $companyId));
                })
                ->first();

            if (! $owns) {
                return back()->with('error', 'بلیت متعلق به این شرکت نیست.');
            }

            $data['agency_id'] = $data['agency_id'] ?? $owns->agency_id;
            $data['trip_id'] = $data['trip_id'] ?? $owns->trip_id;
        }

        $ticket = DB::transaction(function () use ($data, $companyId) {
            $ticket = SupportTicket::create([
                'user_id' => Auth::id(),
                'company_id' => $companyId,
                'agency_id' => $data['agency_id'] ?? null,
                'booking_id' => $data['booking_id'] ?? null,
                'trip_id' => $data['trip_id'] ?? null,
                'panel' => 'transport',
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
            ->route('transport.support.show', $ticket)
            ->with('success', 'تیکت ثبت شد.');
    }

    public function show(SupportTicket $ticket)
    {
        $this->authorizeTicket($ticket);
        $ticket->load([
            'messages.user:id,name,username,role',
            'user:id,name',
            'agency:id,name',
            'booking:id,pnr_code,passenger_name,status',
        ]);

        return Inertia::render('Transport/Support/Show', [
            'ticket' => $ticket,
        ]);
    }

    public function reply(Request $request, SupportTicket $ticket)
    {
        $this->authorizeTicket($ticket);

        if ($ticket->isClosed()) {
            return back()->with('error', 'تیکت بسته شده است.');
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
            ]);
        });

        return back()->with('success', 'پیام ارسال شد.');
    }

    private function authorizeTicket(SupportTicket $ticket): void
    {
        abort_unless(
            $ticket->panel === 'transport' && (int) $ticket->company_id === (int) Auth::user()->company_id,
            403
        );
    }
}

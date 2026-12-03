<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SupportTicket extends Model
{
    public const STATUSES = ['open', 'in_progress', 'answered', 'closed'];

    public const PRIORITIES = ['low', 'normal', 'high'];

    public const CATEGORIES = ['general', 'booking', 'wallet', 'settlement', 'inventory', 'technical', 'other'];

    protected $fillable = [
        'user_id',
        'company_id',
        'agency_id',
        'booking_id',
        'trip_id',
        'panel',
        'ticket_number',
        'subject',
        'message',
        'status',
        'priority',
        'category',
        'admin_reply',
        'last_reply_at',
        'closed_at',
    ];

    protected function casts(): array
    {
        return [
            'last_reply_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (SupportTicket $ticket) {
            if (empty($ticket->ticket_number)) {
                $ticket->ticket_number = 'TKT-' . strtoupper(uniqid());
            }
        });
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function trip(): BelongsTo
    {
        return $this->belongsTo(Trip::class);
    }

    public function messages(): HasMany
    {
        return $this->hasMany(SupportTicketMessage::class)->orderBy('created_at');
    }

    public function isClosed(): bool
    {
        return $this->status === 'closed';
    }

    public function canBeRepliedByUser(): bool
    {
        return ! $this->isClosed();
    }
}

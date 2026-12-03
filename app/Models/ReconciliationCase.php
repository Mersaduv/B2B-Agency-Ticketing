<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ReconciliationCase extends Model
{
    public const STATUSES = ['open', 'investigating', 'resolved', 'written_off'];

    public const SEVERITIES = ['critical', 'high', 'medium', 'low'];

    protected $fillable = [
        'agency_id',
        'primary_gap_type',
        'wallet_gap',
        'sales_debit_gap',
        'refund_gap',
        'severity',
        'status',
        'suggested_action',
        'resolved_action',
        'assigned_to',
        'opened_by',
        'resolved_by',
        'opened_at',
        'resolved_at',
        'notes',
        'snapshot',
    ];

    protected $casts = [
        'wallet_gap' => 'decimal:2',
        'sales_debit_gap' => 'decimal:2',
        'refund_gap' => 'decimal:2',
        'opened_at' => 'datetime',
        'resolved_at' => 'datetime',
        'snapshot' => 'array',
    ];

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function opener(): BelongsTo
    {
        return $this->belongsTo(User::class, 'opened_by');
    }

    public function resolver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }

    public function events(): HasMany
    {
        return $this->hasMany(ReconciliationEvent::class)->latest();
    }

    public function isOpen(): bool
    {
        return in_array($this->status, ['open', 'investigating'], true);
    }
}

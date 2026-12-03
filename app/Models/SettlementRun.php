<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SettlementRun extends Model
{
    public const STATUSES = ['draft', 'closed', 'pending_approval', 'approved', 'paid'];

    protected $fillable = [
        'company_id',
        'period_from',
        'period_to',
        'tickets',
        'gross_amount',
        'commission_amount',
        'refund_amount',
        'net_amount',
        'status',
        'notes',
        'closed_at',
        'approved_at',
        'approved_by',
        'paid_at',
        'paid_by',
        'paid_reference',
        'created_by',
    ];

    protected $casts = [
        'period_from' => 'date',
        'period_to' => 'date',
        'closed_at' => 'datetime',
        'approved_at' => 'datetime',
        'paid_at' => 'datetime',
        'gross_amount' => 'decimal:2',
        'commission_amount' => 'decimal:2',
        'refund_amount' => 'decimal:2',
        'net_amount' => 'decimal:2',
    ];

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function createdByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function approvedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function paidByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'paid_by');
    }
}

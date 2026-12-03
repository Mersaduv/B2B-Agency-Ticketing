<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReconciliationEvent extends Model
{
    protected $fillable = [
        'reconciliation_case_id',
        'actor_id',
        'event_type',
        'message',
        'payload',
    ];

    protected $casts = [
        'payload' => 'array',
    ];

    public function case(): BelongsTo
    {
        return $this->belongsTo(ReconciliationCase::class, 'reconciliation_case_id');
    }

    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class OperationLog extends Model
{
    public const STATUSES = ['started', 'success', 'failed', 'cancelled', 'partial'];

    public const PANELS = ['admin', 'agency', 'transport', 'console', 'job', 'system'];

    protected $fillable = [
        'correlation_id',
        'parent_id',
        'panel',
        'service',
        'operation',
        'status',
        'user_id',
        'agency_id',
        'company_id',
        'entity_type',
        'entity_id',
        'request_meta',
        'error_message',
        'financial_side_effects',
        'duration_ms',
        'started_at',
        'finished_at',
    ];

    protected $casts = [
        'request_meta' => 'array',
        'financial_side_effects' => 'array',
        'started_at' => 'datetime',
        'finished_at' => 'datetime',
        'duration_ms' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class, 'company_id');
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    public function isTerminal(): bool
    {
        return in_array($this->status, ['success', 'failed', 'cancelled', 'partial'], true);
    }

    public function isIncomplete(): bool
    {
        return $this->status === 'started';
    }
}

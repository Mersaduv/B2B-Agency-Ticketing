<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Traits\Auditable;

class WalletSecurityLog extends Model
{
    use Auditable;

    /**
     * Only created_at exists in the table. Disable updated_at.
     */
    public $timestamps = true;
    public const UPDATED_AT = null;

    protected $fillable = [
        'agency_id',
        'action',
        'entity_type',
        'entity_id',
        'ip_address',
        'user_agent',
        'request_data',
        'response_data',
        'risk_score',
        'security_flags',
        'user_id',
    ];

    protected $casts = [
        'request_data' => 'array',
        'response_data' => 'array',
        'security_flags' => 'array',
        'created_at' => 'datetime',
    ];

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function isHighRisk(): bool
    {
        return $this->risk_score >= 70;
    }

    public function isMediumRisk(): bool
    {
        return $this->risk_score >= 40 && $this->risk_score < 70;
    }

    public function isLowRisk(): bool
    {
        return $this->risk_score < 40;
    }

    public function getRiskLevel(): string
    {
        if ($this->isHighRisk()) return 'high';
        if ($this->isMediumRisk()) return 'medium';
        return 'low';
    }
}

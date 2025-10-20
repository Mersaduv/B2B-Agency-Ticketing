<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use App\Traits\Auditable;

class WalletApprovalWorkflow extends Model
{
    use Auditable;

    protected $fillable = [
        'name',
        'min_amount',
        'max_amount',
        'approval_chain',
        'requires_dual_approval',
        'timeout_hours',
        'is_active',
    ];

    protected $casts = [
        'min_amount' => 'decimal:2',
        'max_amount' => 'decimal:2',
        'approval_chain' => 'array',
        'requires_dual_approval' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function isApplicable(float $amount): bool
    {
        if (!$this->is_active) return false;

        if ($amount < $this->min_amount) return false;

        if ($this->max_amount && $amount > $this->max_amount) return false;

        return true;
    }

    public function getApprovalTimeout(): \Carbon\Carbon
    {
        return now()->addHours($this->timeout_hours);
    }

    public static function getWorkflowForAmount(float $amount): ?self
    {
        return static::where('is_active', true)
            ->where('min_amount', '<=', $amount)
            ->where(function ($query) use ($amount) {
                $query->whereNull('max_amount')
                      ->orWhere('max_amount', '>=', $amount);
            })
            ->orderBy('min_amount', 'desc')
            ->first();
    }
}

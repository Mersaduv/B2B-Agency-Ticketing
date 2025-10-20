<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Carbon\Carbon;
use App\Traits\Auditable;

class WalletLimit extends Model
{
    use Auditable;

    protected $fillable = [
        'agency_id',
        'limit_type',
        'limit_amount',
        'used_amount',
        'period_start',
        'period_end',
        'is_active',
    ];

    protected $casts = [
        'limit_amount' => 'decimal:2',
        'used_amount' => 'decimal:2',
        'period_start' => 'date',
        'period_end' => 'date',
        'is_active' => 'boolean',
    ];

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    public function isExceeded(): bool
    {
        return $this->used_amount >= $this->limit_amount;
    }

    public function getRemainingAmount(): float
    {
        return max(0, $this->limit_amount - $this->used_amount);
    }

    public function getUsagePercentage(): float
    {
        if ($this->limit_amount == 0) return 0;
        return ($this->used_amount / $this->limit_amount) * 100;
    }

    public function isActive(): bool
    {
        return $this->is_active &&
               Carbon::now()->between($this->period_start, $this->period_end);
    }

    public function canProcessAmount(float $amount): bool
    {
        return $this->isActive() &&
               ($this->used_amount + $amount) <= $this->limit_amount;
    }

    public function addUsage(float $amount): void
    {
        $this->increment('used_amount', $amount);
    }

    public function resetUsage(): void
    {
        $this->update(['used_amount' => 0]);
    }

    public static function getCurrentLimit(int $agencyId, string $limitType): ?self
    {
        return static::where('agency_id', $agencyId)
            ->where('limit_type', $limitType)
            ->where('is_active', true)
            ->where('period_start', '<=', now())
            ->where('period_end', '>=', now())
            ->first();
    }

    public static function createDailyLimit(int $agencyId, float $amount): self
    {
        return static::create([
            'agency_id' => $agencyId,
            'limit_type' => 'daily_topup',
            'limit_amount' => $amount,
            'used_amount' => 0,
            'period_start' => now()->startOfDay(),
            'period_end' => now()->endOfDay(),
            'is_active' => true,
        ]);
    }

    public static function createMonthlyLimit(int $agencyId, float $amount): self
    {
        return static::create([
            'agency_id' => $agencyId,
            'limit_type' => 'monthly_topup',
            'limit_amount' => $amount,
            'used_amount' => 0,
            'period_start' => now()->startOfMonth(),
            'period_end' => now()->endOfMonth(),
            'is_active' => true,
        ]);
    }
}

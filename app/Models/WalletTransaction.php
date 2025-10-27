<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;
use App\Traits\Auditable;

class WalletTransaction extends Model
{
    use Auditable;

    protected $fillable = [
        'agency_id',
        'type',
        'amount',
        'balance_after',
        'description',
        'reference',
        'processed_by',
        'transaction_token',
        'ip_address',
        'user_agent',
        'security_metadata',
        'transaction_hash',
        'status',
        'failure_reason',
        'verification_data',
        'is_automated',
        'parent_transaction_id',
        'fee_amount',
        'fee_type',
        'metadata',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'balance_after' => 'decimal:2',
        'fee_amount' => 'decimal:2',
        'security_metadata' => 'array',
        'verification_data' => 'array',
        'metadata' => 'array',
        'is_automated' => 'boolean',
    ];

    protected $hidden = [
        'transaction_token',
        'transaction_hash',
        'security_metadata',
        'verification_data',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            if (empty($model->transaction_token)) {
                $model->transaction_token = Str::random(64);
            }
            if (empty($model->status)) {
                $model->status = 'pending';
            }
            if (empty($model->ip_address)) {
                $model->ip_address = request()->ip() ?? '127.0.0.1';
            }
            if (empty($model->user_agent)) {
                $model->user_agent = request()->userAgent() ?? 'Unknown';
            }
            if (empty($model->transaction_hash)) {
                $model->generateTransactionHash();
            }
        });
    }

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    public function processedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'processed_by');
    }

    public function parentTransaction(): BelongsTo
    {
        return $this->belongsTo(WalletTransaction::class, 'parent_transaction_id');
    }

    public function childTransactions(): HasMany
    {
        return $this->hasMany(WalletTransaction::class, 'parent_transaction_id');
    }

    public function securityLogs(): HasMany
    {
        return $this->hasMany(WalletSecurityLog::class, 'entity_id')
            ->where('entity_type', 'wallet_transaction');
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }

    public function isFailed(): bool
    {
        return $this->status === 'failed';
    }

    public function isCancelled(): bool
    {
        return $this->status === 'cancelled';
    }

    public function isReversed(): bool
    {
        return $this->status === 'reversed';
    }

    public function isCredit(): bool
    {
        return $this->type === 'credit';
    }

    public function isDebit(): bool
    {
        return $this->type === 'debit';
    }

    public function generateTransactionHash(): string
    {
        $data = [
            'agency_id' => $this->agency_id,
            'type' => $this->type,
            'amount' => $this->amount,
            'transaction_token' => $this->transaction_token,
            'timestamp' => now()->toISOString(),
        ];

        $this->transaction_hash = hash('sha256', json_encode($data));
        return $this->transaction_hash;
    }

    public function markAsCompleted(): void
    {
        $this->update(['status' => 'completed']);
    }

    public function markAsFailed(string $reason): void
    {
        $this->update([
            'status' => 'failed',
            'failure_reason' => $reason,
        ]);
    }

    public function markAsCancelled(string $reason = null): void
    {
        $this->update([
            'status' => 'cancelled',
            'failure_reason' => $reason,
        ]);
    }

    public function reverse(string $reason = null): WalletTransaction
    {
        $reverseTransaction = $this->replicate();
        $reverseTransaction->type = $this->isCredit() ? 'debit' : 'credit';
        $reverseTransaction->description = "Reversal of: {$this->description}";
        $reverseTransaction->parent_transaction_id = $this->id;
        $reverseTransaction->status = 'pending';
        $reverseTransaction->metadata = array_merge($this->metadata ?? [], [
            'reversal_reason' => $reason,
            'original_transaction_id' => $this->id,
        ]);
        $reverseTransaction->save();

        $this->update([
            'status' => 'reversed',
            'failure_reason' => $reason,
        ]);

        return $reverseTransaction;
    }

    public function getNetAmount(): float
    {
        return $this->amount - $this->fee_amount;
    }

    public function addFee(float $amount, string $type = 'processing'): void
    {
        $this->update([
            'fee_amount' => $this->fee_amount + $amount,
            'fee_type' => $type,
        ]);
    }

    public function getSecurityFlags(): array
    {
        $flags = [];

        if ($this->amount > 100000) {
            $flags[] = 'high_amount';
        }

        if ($this->created_at->isWeekend()) {
            $flags[] = 'weekend_transaction';
        }

        if ($this->created_at->hour < 6 || $this->created_at->hour > 22) {
            $flags[] = 'off_hours_transaction';
        }

        if ($this->is_automated) {
            $flags[] = 'automated_transaction';
        }

        return $flags;
    }
}

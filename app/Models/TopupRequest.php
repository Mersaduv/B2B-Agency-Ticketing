<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;
use Carbon\Carbon;
use App\Traits\Auditable;

class TopupRequest extends Model
{
    use Auditable;

    protected $fillable = [
        'agency_id',
        'amount',
        'status',
        'notes',
        'processed_by',
        'processed_at',
        'request_token',
        'ip_address',
        'user_agent',
        'security_metadata',
        'approval_token',
        'expires_at',
        'priority',
        'payment_method',
        'min_amount',
        'max_amount',
        'rejection_reason',
        'approval_chain',
        'requires_dual_approval',
        'second_approver',
        'second_approved_at',
        'second_approval_token',
        'transaction_hash',
		'bank_name',
		'account_number',
		'reference_number',
		'voucher_image_url',
    ];

    protected $casts = [
        'amount' => 'decimal:2',
        'min_amount' => 'decimal:2',
        'max_amount' => 'decimal:2',
        'processed_at' => 'datetime',
        'expires_at' => 'datetime',
        'second_approved_at' => 'datetime',
        'security_metadata' => 'array',
        'approval_chain' => 'array',
        'requires_dual_approval' => 'boolean',
    ];

    protected $hidden = [
        'request_token',
        'approval_token',
        'second_approval_token',
        'transaction_hash',
        'security_metadata',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            if (empty($model->request_token)) {
                $model->request_token = Str::random(64);
            }
            if (empty($model->expires_at)) {
                $model->expires_at = now()->addHours(24);
            }
            if (empty($model->ip_address)) {
                $model->ip_address = request()->ip() ?? '127.0.0.1';
            }
            if (empty($model->user_agent)) {
                $model->user_agent = request()->userAgent() ?? 'Unknown';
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

    public function secondApprover(): BelongsTo
    {
        return $this->belongsTo(User::class, 'second_approver');
    }

    public function securityLogs(): HasMany
    {
        return $this->hasMany(WalletSecurityLog::class, 'entity_id')
            ->where('entity_type', 'topup_request');
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    public function isRejected(): bool
    {
        return $this->status === 'rejected';
    }

    public function isExpired(): bool
    {
        return $this->expires_at && $this->expires_at->isPast();
    }

    public function requiresSecondApproval(): bool
    {
        return $this->requires_dual_approval && !$this->second_approved_at;
    }

    public function isFullyApproved(): bool
    {
        if (!$this->requires_dual_approval) {
            return $this->isApproved();
        }

        return $this->isApproved() && $this->second_approved_at;
    }

    public function canBeProcessed(): bool
    {
        return $this->isFullyApproved() && !$this->isExpired();
    }

    public function generateApprovalToken(): string
    {
        $this->approval_token = Str::random(64);
        $this->save();
        return $this->approval_token;
    }

    public function generateSecondApprovalToken(): string
    {
        $this->second_approval_token = Str::random(64);
        $this->save();
        return $this->second_approval_token;
    }

    public function generateTransactionHash(): string
    {
        $data = [
            'agency_id' => $this->agency_id,
            'amount' => $this->amount,
            'request_token' => $this->request_token,
            'created_at' => $this->created_at->toISOString(),
        ];

        $this->transaction_hash = hash('sha256', json_encode($data));
        $this->save();
        return $this->transaction_hash;
    }


    public function approve(User $approver, string $token = null): bool
    {
        if ($token && $this->approval_token !== $token) {
            return false;
        }

        if ($this->isExpired()) {
            return false;
        }

        $this->update([
            'status' => 'approved',
            'processed_by' => $approver->id,
            'processed_at' => now(),
        ]);

        return true;
    }

    public function secondApprove(User $approver, string $token = null): bool
    {
        if (!$this->requires_dual_approval) {
            return false;
        }

        if ($token && $this->second_approval_token !== $token) {
            return false;
        }

        if ($this->isExpired()) {
            return false;
        }

        $this->update([
            'second_approver' => $approver->id,
            'second_approved_at' => now(),
        ]);

        return true;
    }

    public function reject(User $rejector, string $reason): void
    {
        $this->update([
            'status' => 'rejected',
            'processed_by' => $rejector->id,
            'processed_at' => now(),
            'rejection_reason' => $reason,
        ]);
    }

}

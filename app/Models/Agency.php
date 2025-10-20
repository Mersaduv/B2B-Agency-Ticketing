<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Traits\Auditable;

class Agency extends Model
{
    use HasFactory, Auditable;
    protected $fillable = [
        'name',
        'email',
        'phone',
        'telephone',
        'fax',
        'address',
        'city',
        'license_number',
        'wallet_balance',
        'status',
        'rejection_reason',
        'suspension_reason',
        'approved_at',
        'approved_by',
        'business_license_path',
        'kyc_status',
        'kyc_notes',
        'kyc_submitted_at',
        'kyc_approved_at',
        'kyc_approved_by',
        'business_type',
        'registration_number',
        'establishment_date',
        'tazkira_number',
        'gender',
        'birth_date',
        'agency_logo_path',
        'office_exterior_path',
        'owner_photo_path',
        'tazkira_image_path',
        'additional_addresses'
    ];

    protected $casts = [
        'wallet_balance' => 'decimal:2',
        'approved_at' => 'datetime',
        'kyc_submitted_at' => 'datetime',
        'kyc_approved_at' => 'datetime',
        'establishment_date' => 'date',
        'birth_date' => 'date',
    ];

    // Custom accessor for additional_addresses
    public function getAdditionalAddressesAttribute($value)
    {
        if (is_null($value) || $value === '') {
            return [];
        }

        if (is_string($value)) {
            // Handle double-encoded JSON
            $decoded = json_decode($value, true);
            if (is_string($decoded)) {
                // If the decoded value is still a string, decode it again
                $decoded = json_decode($decoded, true);
            }
            return is_array($decoded) ? $decoded : [];
        }

        return is_array($value) ? $value : [];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function walletTransactions(): HasMany
    {
        return $this->hasMany(WalletTransaction::class);
    }

    public function topupRequests(): HasMany
    {
        return $this->hasMany(TopupRequest::class);
    }

    public function approvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function kycApprovedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'kyc_approved_by');
    }

    public function isApproved(): bool
    {
        return $this->status === 'approved';
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isKycApproved(): bool
    {
        return $this->kyc_status === 'approved';
    }

    public function isKycPending(): bool
    {
        return $this->kyc_status === 'pending';
    }

    public function isKycRejected(): bool
    {
        return $this->kyc_status === 'rejected';
    }

    public function isKycUnderReview(): bool
    {
        return $this->kyc_status === 'under_review';
    }

    public function canOperate(): bool
    {
        return $this->isApproved() && $this->isKycApproved();
    }

    public function submitKyc(): void
    {
        $this->update([
            'kyc_status' => 'pending',
            'kyc_submitted_at' => now(),
        ]);
    }

    public function approveKyc(User $admin): void
    {
        $this->update([
            'kyc_status' => 'approved',
            'kyc_approved_at' => now(),
            'kyc_approved_by' => $admin->id,
        ]);
    }

    public function rejectKyc(string $reason, User $admin): void
    {
        $this->update([
            'kyc_status' => 'rejected',
            'kyc_notes' => $reason,
            'kyc_approved_by' => $admin->id,
        ]);
    }
}

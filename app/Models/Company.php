<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Company extends Model
{
    use HasFactory;
    protected $fillable = [
        'name',
        'logo',
        'description',
        'phone',
        'telephone',
        'fax',
        'email',
        'address',
        'city',
        'is_active',
        'default_hold_minutes',
        'default_commission_percent',
        'license_number',
        'type',
        'verification_status',
        'verification_submitted_at',
        'verification_approved_at',
        'verification_notes',
        'company_logo_path',
        'office_exterior_path',
        'owner_photo_path',
        'business_license_path',
        'transport_license_path',
        'tazkira_number',
        'gender',
        'birth_date',
        'establishment_date',
        'additional_addresses',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'default_hold_minutes' => 'integer',
        'default_commission_percent' => 'decimal:2',
        'verification_submitted_at' => 'datetime',
        'verification_approved_at' => 'datetime',
        'birth_date' => 'date',
        'establishment_date' => 'date',
    ];

    public function defaultHoldMinutes(): int
    {
        $minutes = (int) ($this->default_hold_minutes ?: 15);

        return max(5, min(30, $minutes));
    }

    // Custom accessor for logo - prioritize company_logo_path
    public function getLogoAttribute($value)
    {
        // If company_logo_path exists, use it
        if (!empty($this->attributes['company_logo_path'])) {
            return $this->attributes['company_logo_path'];
        }
        
        // Otherwise return the logo field value
        return $value;
    }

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

    public function trips(): HasMany
    {
        return $this->hasMany(Trip::class);
    }

    public function routes(): HasMany
    {
        return $this->hasMany(Route::class);
    }

    public function vehicles(): HasMany
    {
        return $this->hasMany(Vehicle::class);
    }

    public function drivers(): HasMany
    {
        return $this->hasMany(Driver::class);
    }

    public function stops(): HasMany
    {
        return $this->hasMany(Stop::class);
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    /**
     * Check if company verification is approved
     */
    public function isVerificationApproved(): bool
    {
        return $this->verification_status === 'approved';
    }

    /**
     * Check if company verification is pending
     */
    public function isVerificationPending(): bool
    {
        return $this->verification_status === 'pending';
    }

    /**
     * Check if company verification is rejected
     */
    public function isVerificationRejected(): bool
    {
        return $this->verification_status === 'rejected';
    }

    /**
     * Check if company verification is under review
     */
    public function isVerificationUnderReview(): bool
    {
        return $this->verification_status === 'under_review';
    }
}

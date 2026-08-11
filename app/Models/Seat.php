<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Seat extends Model
{
    protected $fillable = [
        'trip_id',
        'seat_number',
        'seat_type',
        'seat_position',
        'row_number',
        'column_number',
        'is_accessible',
        'has_power_outlet',
        'has_wifi',
        'amenities',
        'status',
        'price',
        'base_price',
        'premium_price',
        'pricing_rules',
        'reserved_until',
        'reserved_by',
        'booking_restrictions',
        'seat_metadata',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'base_price' => 'decimal:2',
        'premium_price' => 'decimal:2',
        'is_accessible' => 'boolean',
        'has_power_outlet' => 'boolean',
        'has_wifi' => 'boolean',
        'amenities' => 'array',
        'pricing_rules' => 'array',
        'booking_restrictions' => 'array',
        'seat_metadata' => 'array',
        'reserved_until' => 'datetime',
    ];

    public function trip(): BelongsTo
    {
        return $this->belongsTo(Trip::class);
    }

    public function booking(): HasOne
    {
        return $this->hasOne(Booking::class);
    }

    public function isAvailable(): bool
    {
        return $this->status === 'available';
    }

    public function isPaid(): bool
    {
        return $this->status === 'paid';
    }

    public function isReserved(): bool
    {
        return $this->status === 'reserved';
    }

    public function isReservationExpired(): bool
    {
        return $this->reserved_until && $this->reserved_until->isPast();
    }

    public function canBeBooked(): bool
    {
        return $this->isAvailable() && !$this->isReservationExpired();
    }

    public function getEffectivePrice(): float
    {
        if ($this->premium_price && $this->seat_type === 'vip') {
            return (float) $this->premium_price;
        }

        $effective = $this->base_price ?? $this->price ?? 0;

        return (float) $effective;
    }

    public function getSeatPosition(): string
    {
        return $this->seat_position ?? 'middle';
    }

    public function getSeatType(): string
    {
        return $this->seat_type ?? 'standard';
    }

    public function hasAmenity(string $amenity): bool
    {
        $amenities = $this->amenities ?? [];
        return in_array($amenity, $amenities);
    }

    public function reserve(string $reservedBy, int $minutes = 15): void
    {
        $this->update([
            'status' => 'reserved',
            'reserved_until' => now()->addMinutes($minutes),
            'reserved_by' => $reservedBy,
        ]);
    }

    public function release(): void
    {
        $this->update([
            'status' => 'available',
            'reserved_until' => null,
            'reserved_by' => null,
        ]);
    }

    public function markAsPaid(): void
    {
        $this->update([
            'status' => 'paid',
            'reserved_until' => null,
            'reserved_by' => null,
        ]);
    }

    public function scopeAvailable($query)
    {
        return $query->where('status', 'available');
    }

    public function scopeByType($query, string $type)
    {
        return $query->where('seat_type', $type);
    }

    public function scopeByPosition($query, string $position)
    {
        return $query->where('seat_position', $position);
    }

    public function scopeAccessible($query)
    {
        return $query->where('is_accessible', true);
    }

    public function scopeWithAmenity($query, string $amenity)
    {
        return $query->whereJsonContains('amenities', $amenity);
    }

    public function scopeByRow($query, int $row)
    {
        return $query->where('row_number', $row);
    }

    public function scopeExpiredReservations($query)
    {
        return $query->where('status', 'reserved')
                    ->where('reserved_until', '<', now());
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;
use Carbon\Carbon;

class BookingHold extends Model
{
    protected $fillable = [
        'trip_id',
        'seat_id',
        'agency_id',
        'hold_token',
        'expires_at',
        'passenger_data',
        'hold_amount',
        'status',
        'created_by',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
        'passenger_data' => 'array',
        'hold_amount' => 'decimal:2',
    ];

    public function trip(): BelongsTo
    {
        return $this->belongsTo(Trip::class);
    }

    public function seat(): BelongsTo
    {
        return $this->belongsTo(Seat::class);
    }

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    public function isExpired(): bool
    {
        return $this->expires_at->isPast();
    }

    public function isActive(): bool
    {
        return $this->status === 'active' && !$this->isExpired();
    }

    public function generateHoldToken(): string
    {
        $this->hold_token = Str::random(64);
        $this->save();
        return $this->hold_token;
    }

    public function extendHold(int $minutes = 15): void
    {
        $this->update([
            'expires_at' => now()->addMinutes($minutes),
        ]);
    }

    public function release(): void
    {
        $this->update(['status' => 'released']);
    }

    public function convert(): void
    {
        $this->update(['status' => 'converted']);
    }

    public function expire(): void
    {
        $this->update(['status' => 'expired']);
    }

    public function scopeActive($query)
    {
        return $query->where('status', 'active')
                    ->where('expires_at', '>', now());
    }

    public function scopeExpired($query)
    {
        return $query->where(function ($q) {
            $q->where('status', 'expired')
              ->orWhere('expires_at', '<=', now());
        });
    }

    public function scopeByAgency($query, int $agencyId)
    {
        return $query->where('agency_id', $agencyId);
    }

    public function scopeByTrip($query, int $tripId)
    {
        return $query->where('trip_id', $tripId);
    }

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            if (empty($model->hold_token)) {
                $model->hold_token = Str::random(64);
            }
            if (empty($model->expires_at)) {
                $model->expires_at = now()->addMinutes(15);
            }
        });
    }
}

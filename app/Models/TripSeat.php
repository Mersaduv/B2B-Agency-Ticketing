<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class TripSeat extends Model
{
    use HasFactory;

    protected $fillable = [
        'trip_id',
        'seat_no',
        'status',
        'hold_token',
        'hold_expires_at',
        'booking_id',
        'held_by_agency_id',
        'seat_metadata',
    ];

    protected $casts = [
        'hold_expires_at' => 'datetime',
        'seat_metadata' => 'array',
    ];

    public function trip()
    {
        return $this->belongsTo(Trip::class);
    }

    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    public function heldByAgency()
    {
        return $this->belongsTo(Agency::class, 'held_by_agency_id');
    }

    public function scopeByTrip($query, $tripId)
    {
        return $query->where('trip_id', $tripId);
    }

    public function scopeByStatus($query, $status)
    {
        return $query->where('status', $status);
    }

    public function scopeAvailable($query)
    {
        return $query->where('status', 'free');
    }

    public function scopeHeld($query)
    {
        return $query->where('status', 'hold');
    }

    public function scopeBooked($query)
    {
        return $query->where('status', 'booked');
    }

    public function scopePaid($query)
    {
        return $query->where('status', 'paid');
    }

    public function scopeBlocked($query)
    {
        return $query->where('status', 'blocked');
    }

    public function scopeExpiredHolds($query)
    {
        return $query->where('status', 'hold')
            ->where('hold_expires_at', '<', now());
    }

    public function isAvailable()
    {
        return $this->status === 'free';
    }

    public function isHeld()
    {
        return $this->status === 'hold';
    }

    public function isBooked()
    {
        return $this->status === 'booked';
    }

    public function isPaid()
    {
        return $this->status === 'paid';
    }

    public function isBlocked()
    {
        return $this->status === 'blocked';
    }

    public function isHoldExpired()
    {
        return $this->isHeld() && $this->hold_expires_at && $this->hold_expires_at->isPast();
    }

    public function isTemporaryHold(): bool
    {
        return $this->isHeld() && $this->booking_id === null;
    }

    public function canBeHeld(?int $agencyId = null)
    {
        if ($this->booking_id) {
            return false;
        }

        if ($this->isAvailable() || $this->isHoldExpired()) {
            return true;
        }

        return $this->isTemporaryHold()
            && $agencyId
            && (int) $this->held_by_agency_id === (int) $agencyId;
    }

    public function canBeBooked(?int $agencyId = null)
    {
        if ($this->isAvailable() || $this->isHoldExpired()) {
            return true;
        }

        if (! $this->isTemporaryHold()) {
            return false;
        }

        if ($agencyId === null) {
            return false;
        }

        return (int) $this->held_by_agency_id === (int) $agencyId;
    }

    public function hold($agencyId, $ttlSeconds = 900)
    {
        if (! $this->canBeHeld($agencyId)) {
            return false;
        }

        $token = $this->hold_token ?: $this->generateHoldToken();
        $affected = self::query()
            ->whereKey($this->id)
            ->whereNull('booking_id')
            ->where(function ($q) use ($agencyId) {
                $q->where('status', 'free')
                    ->orWhere(function ($expired) {
                        $expired->where('status', 'hold')
                            ->where('hold_expires_at', '<', now());
                    })
                    ->orWhere(function ($own) use ($agencyId) {
                        $own->where('status', 'hold')
                            ->where('held_by_agency_id', $agencyId)
                            ->whereNull('booking_id');
                    });
            })
            ->update([
                'status' => 'hold',
                'hold_token' => $token,
                'hold_expires_at' => now()->addSeconds($ttlSeconds),
                'held_by_agency_id' => $agencyId,
                'booking_id' => null,
                'updated_at' => now(),
            ]);

        if ($affected < 1) {
            return false;
        }

        $this->refresh();

        return true;
    }

    public function release(): bool
    {
        $affected = self::query()
            ->whereKey($this->id)
            ->whereIn('status', ['hold', 'booked', 'free'])
            ->update([
                'status' => 'free',
                'hold_token' => null,
                'hold_expires_at' => null,
                'held_by_agency_id' => null,
                'booking_id' => null,
                'updated_at' => now(),
            ]);

        if ($affected > 0) {
            $this->refresh();
        }

        return $affected > 0;
    }

    public function releaseTemporaryHold(): bool
    {
        $affected = self::query()
            ->whereKey($this->id)
            ->where('status', 'hold')
            ->whereNull('booking_id')
            ->update([
                'status' => 'free',
                'hold_token' => null,
                'hold_expires_at' => null,
                'held_by_agency_id' => null,
                'booking_id' => null,
                'updated_at' => now(),
            ]);

        if ($affected > 0) {
            $this->refresh();
        }

        return $affected > 0;
    }

    public function book($bookingId, ?int $agencyId = null)
    {
        if (! $this->canBeBooked($agencyId)) {
            return false;
        }

        $query = self::query()
            ->whereKey($this->id)
            ->whereNull('booking_id')
            ->where(function ($q) use ($agencyId) {
                $q->where('status', 'free')
                    ->orWhere(function ($expired) {
                        $expired->where('status', 'hold')
                            ->where(function ($exp) {
                                $exp->whereNull('hold_expires_at')
                                    ->orWhere('hold_expires_at', '<', now());
                            });
                    });

                if ($agencyId !== null) {
                    $q->orWhere(function ($own) use ($agencyId) {
                        $own->where('status', 'hold')
                            ->where('held_by_agency_id', $agencyId)
                            ->whereNull('booking_id');
                    });
                }
            });

        $affected = $query->update([
            'status' => 'booked',
            'booking_id' => $bookingId,
            'hold_token' => null,
            'hold_expires_at' => null,
            'held_by_agency_id' => $agencyId ?? $this->held_by_agency_id,
            'updated_at' => now(),
        ]);

        if ($affected < 1) {
            return false;
        }

        $this->refresh();

        return true;
    }

    public function markAsPaid()
    {
        $affected = self::query()
            ->whereKey($this->id)
            ->whereIn('status', ['hold', 'booked'])
            ->update([
                'status' => 'paid',
                'hold_token' => null,
                'hold_expires_at' => null,
                'updated_at' => now(),
            ]);

        if ($affected > 0) {
            $this->refresh();
        }

        return $affected > 0;
    }

    public function block()
    {
        $affected = self::query()
            ->whereKey($this->id)
            ->whereIn('status', ['free', 'hold'])
            ->whereNull('booking_id')
            ->update([
                'status' => 'blocked',
                'hold_token' => null,
                'hold_expires_at' => null,
                'held_by_agency_id' => null,
                'updated_at' => now(),
            ]);

        if ($affected > 0) {
            $this->refresh();
        }

        return $affected > 0;
    }

    private function generateHoldToken()
    {
        return 'HOLD_' . strtoupper(substr(md5(uniqid((string) Str::uuid(), true)), 0, 16));
    }

    public function getSeatPositionAttribute()
    {
        return $this->seat_metadata['position'] ?? null;
    }

    public function getSeatTypeAttribute()
    {
        return $this->seat_metadata['type'] ?? 'standard';
    }

    public function hasAmenity($amenity)
    {
        return in_array($amenity, $this->seat_metadata['amenities'] ?? [], true);
    }
}

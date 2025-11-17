<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;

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
        'seat_metadata'
    ];

    protected $casts = [
        'hold_expires_at' => 'datetime',
        'seat_metadata' => 'array'
    ];

    // روابط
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

    // اسکوپها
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

    // متدهای کمکی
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

    public function canBeHeld()
    {
        return $this->isAvailable() || $this->isHoldExpired();
    }

    public function canBeBooked()
    {
        return $this->isAvailable() || ($this->isHeld() && !$this->isHoldExpired());
    }

    public function hold($agencyId, $ttlSeconds = 300)
    {
        if (!$this->canBeHeld()) {
            return false;
        }

        $this->update([
            'status' => 'hold',
            'hold_token' => $this->generateHoldToken(),
            'hold_expires_at' => now()->addSeconds($ttlSeconds),
            'held_by_agency_id' => $agencyId
        ]);

        return true;
    }

    public function release()
    {
        $this->update([
            'status' => 'free',
            'hold_token' => null,
            'hold_expires_at' => null,
            'held_by_agency_id' => null
        ]);
    }

    public function book($bookingId)
    {
        if (!$this->canBeBooked()) {
            return false;
        }

        $this->update([
            'status' => 'hold',
            'booking_id' => $bookingId,
            'hold_token' => null,
            'hold_expires_at' => null
        ]);

        return true;
    }

    public function markAsPaid()
    {
        if ($this->status !== 'hold') {
            return false;
        }

        $this->update([
            'status' => 'paid'
        ]);

        return true;
    }

    public function block()
    {
        $this->update([
            'status' => 'blocked',
            'hold_token' => null,
            'hold_expires_at' => null,
            'held_by_agency_id' => null
        ]);
    }

    private function generateHoldToken()
    {
        return 'HOLD_' . strtoupper(substr(md5(uniqid() . microtime()), 0, 16));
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
        return in_array($amenity, $this->seat_metadata['amenities'] ?? []);
    }
}

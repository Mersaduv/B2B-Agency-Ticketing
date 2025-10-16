<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Manifest extends Model
{
    protected $fillable = [
        'trip_id',
        'booking_id',
        'passenger_name',
        'seat_number',
        'status',
        'check_in_time',
    ];

    protected $casts = [
        'check_in_time' => 'datetime',
    ];

    public function trip(): BelongsTo
    {
        return $this->belongsTo(Trip::class);
    }

    public function booking(): BelongsTo
    {
        return $this->belongsTo(Booking::class);
    }

    public function isCheckedIn(): bool
    {
        return $this->status === 'checked_in';
    }

    public function isNoShow(): bool
    {
        return $this->status === 'no_show';
    }

    public function isCancelled(): bool
    {
        return $this->status === 'cancelled';
    }
}

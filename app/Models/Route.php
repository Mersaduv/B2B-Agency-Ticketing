<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

class Route extends Model
{
    protected $fillable = [
        'company_id',
        'origin_city_id',
        'destination_city_id',
        'distance_km',
        'estimated_duration_min',
        'via_points',
        'is_active',
        'created_by'
    ];

    protected $casts = [
        'via_points' => 'array',
        'is_active' => 'boolean',
    ];

    protected $appends = [
        'estimated_duration_hours',
        'duration_hours',
        'origin',
        'destination',
    ];

    // روابط
    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function originCity()
    {
        return $this->belongsTo(City::class, 'origin_city_id');
    }

    public function destinationCity()
    {
        return $this->belongsTo(City::class, 'destination_city_id');
    }

    public function createdBy()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function trips(): HasMany
    {
        return $this->hasMany(Trip::class);
    }

    public function bookings(): HasManyThrough
    {
        return $this->hasManyThrough(Booking::class, Trip::class);
    }

    public function tripSchedules()
    {
        return $this->hasMany(TripSchedule::class);
    }

    // اسکوپها
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeByCompany($query, $companyId)
    {
        return $query->where('company_id', $companyId);
    }

    // متدهای کمکی
    public function getOriginAttribute(): ?string
    {
        if ($this->relationLoaded('originCity')) {
            return $this->originCity?->name;
        }

        return $this->originCity()->value('name');
    }

    public function getDestinationAttribute(): ?string
    {
        if ($this->relationLoaded('destinationCity')) {
            return $this->destinationCity?->name;
        }

        return $this->destinationCity()->value('name');
    }

    public function getRouteNameAttribute()
    {
        return ($this->origin ?? '') . ' ← ' . ($this->destination ?? '');
    }

    public function getDurationFormattedAttribute()
    {
        if ($this->estimated_duration_min) {
            $hours = floor($this->estimated_duration_min / 60);
            $minutes = $this->estimated_duration_min % 60;

            if ($hours > 0) {
                return $hours . ' ساعت و ' . $minutes . ' دقیقه';
            }
            return $minutes . ' دقیقه';
        }
        return null;
    }

    // Accessor برای تبدیل دقیقه به ساعت
    public function getEstimatedDurationHoursAttribute()
    {
        return $this->estimated_duration_min ? round($this->estimated_duration_min / 60, 1) : null;
    }

    public function getDurationHoursAttribute()
    {
        return $this->duration_minutes ? round($this->duration_minutes / 60, 1) : null;
    }
}

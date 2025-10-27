<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class VehicleType extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'name_en',
        'description',
        'min_capacity',
        'max_capacity',
        'amenities',
        'base_price_multiplier',
        'is_active'
    ];

    protected $casts = [
        'amenities' => 'array',
        'base_price_multiplier' => 'decimal:2',
        'is_active' => 'boolean'
    ];

    // روابط
    public function vehicles()
    {
        return $this->hasMany(Vehicle::class);
    }

    public function tripSchedules()
    {
        return $this->hasMany(TripSchedule::class);
    }

    public function trips()
    {
        return $this->hasMany(Trip::class);
    }

    // اسکوپها
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeByCapacity($query, $capacity)
    {
        return $query->where('min_capacity', '<=', $capacity)
                    ->where('max_capacity', '>=', $capacity);
    }

    // متدهای کمکی
    public function getCapacityRangeAttribute()
    {
        return $this->min_capacity . ' - ' . $this->max_capacity . ' صندلی';
    }

    public function hasAmenity($amenity)
    {
        return in_array($amenity, $this->amenities ?? []);
    }

    public function calculatePrice($basePrice)
    {
        return $basePrice * $this->base_price_multiplier;
    }
}

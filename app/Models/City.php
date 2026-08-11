<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class City extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'name_en',
        'code',
        'province_id',
        'province', // Keep for backward compatibility
        'country',
        'latitude',
        'longitude',
        'is_active'
    ];

    protected $casts = [
        'latitude' => 'decimal:8',
        'longitude' => 'decimal:8',
        'is_active' => 'boolean'
    ];

    // روابط
    public function province()
    {
        return $this->belongsTo(Province::class);
    }

    public function terminals()
    {
        return $this->hasMany(Terminal::class);
    }

    public function originRoutes()
    {
        return $this->hasMany(Route::class, 'origin_city_id');
    }

    public function destinationRoutes()
    {
        return $this->hasMany(Route::class, 'destination_city_id');
    }

    // اسکوپها
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeByProvince($query, $province)
    {
        return $query->where('province', $province);
    }

    public function scopeByProvinceId($query, $provinceId)
    {
        return $query->where('province_id', $provinceId);
    }

    // متدهای کمکی
    public function getFullNameAttribute()
    {
        return $this->name . ' - ' . $this->province;
    }

    public function getCoordinatesAttribute()
    {
        if ($this->latitude && $this->longitude) {
            return [
                'lat' => $this->latitude,
                'lng' => $this->longitude
            ];
        }
        return null;
    }
}

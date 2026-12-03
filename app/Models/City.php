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
    public function getDisplayLabelAttribute(): string
    {
        return \App\Support\CityDisplay::fromCity($this);
    }

    public function getFullNameAttribute()
    {
        return $this->display_label;
    }

    public static function forAutocomplete()
    {
        return \Illuminate\Support\Facades\Cache::remember('cities:autocomplete:v1', 3600, function () {
            return static::query()
                ->active()
                ->with('province:id,name_dari,name_english,code')
                ->orderBy('name')
                ->get()
                ->map(fn (self $city) => \App\Support\CityDisplay::toAutocompleteOption($city))
                ->values()
                ->all();
        });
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

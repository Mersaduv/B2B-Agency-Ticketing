<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Terminal extends Model
{
    use HasFactory;

    protected $fillable = [
        'company_id',
        'city_id',
        'name',
        'name_en',
        'latitude',
        'longitude',
        'address',
        'contact_number',
        'contact_email',
        'facilities',
        'is_active'
    ];

    protected $casts = [
        'latitude' => 'decimal:8',
        'longitude' => 'decimal:8',
        'facilities' => 'array',
        'is_active' => 'boolean'
    ];

    // روابط
    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function city()
    {
        return $this->belongsTo(City::class);
    }

    public function departureTrips()
    {
        return $this->hasMany(Trip::class, 'departure_terminal_id');
    }

    public function arrivalTrips()
    {
        return $this->hasMany(Trip::class, 'arrival_terminal_id');
    }

    public function departureSchedules()
    {
        return $this->hasMany(TripSchedule::class, 'departure_terminal_id');
    }

    public function arrivalSchedules()
    {
        return $this->hasMany(TripSchedule::class, 'arrival_terminal_id');
    }

    // اسکوپها
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeByCity($query, $cityId)
    {
        return $query->where('city_id', $cityId);
    }

    public function scopeByCompany($query, $companyId)
    {
        return $query->where('company_id', $companyId);
    }

    // متدهای کمکی
    public function getFullNameAttribute()
    {
        return $this->name . ' - ' . $this->city->name;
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

    public function hasFacility($facility)
    {
        return in_array($facility, $this->facilities ?? []);
    }
}

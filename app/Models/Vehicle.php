<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Vehicle extends Model
{
    use HasFactory;

    protected $fillable = [
        'company_id',
        'bus_number',
        'bus_type',
        'model',
        'year',
        'seat_capacity',
        'features',
        'status',
        'driver_ids',
    ];

    protected $casts = [
        'features' => 'array',
        'driver_ids' => 'array',
    ];

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function drivers()
    {
        return $this->belongsToMany(Driver::class, 'vehicle_driver', 'vehicle_id', 'driver_id');
    }

    public function trips()
    {
        return $this->hasMany(Trip::class);
    }

    public function maintenances()
    {
        return $this->hasMany(Maintenance::class);
    }
}

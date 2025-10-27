<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Driver extends Model
{
    use HasFactory;

    protected $fillable = [
        'company_id',
        'name',
        'national_id',
        'license_number',
        'license_expiry',
        'phone',
        'email',
        'address',
        'experience_years',
        'status',
        'notes',
    ];

    protected $casts = [
        'license_expiry' => 'date',
    ];

    public function company()
    {
        return $this->belongsTo(Company::class);
    }

    public function vehicles()
    {
        return $this->hasMany(Vehicle::class);
    }

    public function trips()
    {
        return $this->hasManyThrough(Trip::class, Vehicle::class);
    }
}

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

    /**
     * Drivers assigned via JSON driver_ids (no pivot table).
     */
    public function assignedDrivers()
    {
        $ids = collect($this->driver_ids ?? [])->filter()->map(fn ($id) => (int) $id)->unique()->values();

        if ($ids->isEmpty()) {
            return collect();
        }

        return Driver::whereIn('id', $ids->all())
            ->orderByRaw('FIELD(id, '.$ids->implode(',').')')
            ->get();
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

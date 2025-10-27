<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;

class TripSchedule extends Model
{
    use HasFactory;

    protected $fillable = [
        'operator_id',
        'route_id',
        'vehicle_type_id',
        'departure_terminal_id',
        'arrival_terminal_id',
        'departure_time',
        'arrival_estimated_time',
        'days_of_week',
        'recurrence_type',
        'custom_schedule',
        'base_price',
        'commission_percent',
        'notes',
        'is_active',
        'valid_from',
        'valid_until'
    ];

    protected $casts = [
        'days_of_week' => 'array',
        'custom_schedule' => 'array',
        'base_price' => 'decimal:2',
        'commission_percent' => 'decimal:2',
        'is_active' => 'boolean',
        'valid_from' => 'datetime',
        'valid_until' => 'datetime'
    ];

    // روابط
    public function operator()
    {
        return $this->belongsTo(Company::class, 'operator_id');
    }

    public function route()
    {
        return $this->belongsTo(Route::class);
    }

    public function vehicleType()
    {
        return $this->belongsTo(VehicleType::class);
    }

    public function departureTerminal()
    {
        return $this->belongsTo(Terminal::class, 'departure_terminal_id');
    }

    public function arrivalTerminal()
    {
        return $this->belongsTo(Terminal::class, 'arrival_terminal_id');
    }

    public function generatedTrips()
    {
        return $this->hasMany(Trip::class, 'schedule_id');
    }

    // اسکوپها
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeByOperator($query, $operatorId)
    {
        return $query->where('operator_id', $operatorId);
    }

    public function scopeByRoute($query, $routeId)
    {
        return $query->where('route_id', $routeId);
    }

    public function scopeForDay($query, $dayOfWeek)
    {
        return $query->whereJsonContains('days_of_week', $dayOfWeek);
    }

    public function scopeValidForDate($query, $date)
    {
        return $query->where(function($q) use ($date) {
            $q->whereNull('valid_from')
              ->orWhere('valid_from', '<=', $date);
        })->where(function($q) use ($date) {
            $q->whereNull('valid_until')
              ->orWhere('valid_until', '>=', $date);
        });
    }

    // متدهای کمکی
    public function isActiveForDate($date)
    {
        $carbonDate = Carbon::parse($date);
        $dayOfWeek = $carbonDate->dayOfWeek;

        return $this->is_active &&
               in_array($dayOfWeek, $this->days_of_week) &&
               $this->isValidForDate($date);
    }

    public function isValidForDate($date)
    {
        $carbonDate = Carbon::parse($date);

        if ($this->valid_from && $carbonDate->lt($this->valid_from)) {
            return false;
        }

        if ($this->valid_until && $carbonDate->gt($this->valid_until)) {
            return false;
        }

        return true;
    }

    public function getDaysOfWeekNamesAttribute()
    {
        $dayNames = [
            0 => 'یکشنبه',
            1 => 'دوشنبه',
            2 => 'سه‌شنبه',
            3 => 'چهارشنبه',
            4 => 'پنج‌شنبه',
            5 => 'جمعه',
            6 => 'شنبه'
        ];

        return collect($this->days_of_week)->map(function($day) use ($dayNames) {
            return $dayNames[$day] ?? $day;
        })->implode(', ');
    }

    public function generateTripForDate($date)
    {
        if (!$this->isActiveForDate($date)) {
            return null;
        }

        $carbonDate = Carbon::parse($date);
        $departureDateTime = $carbonDate->setTimeFromTimeString($this->departure_time);

        $trip = Trip::create([
            'company_id' => $this->operator_id,
            'route_id' => $this->route_id,
            'schedule_id' => $this->id,
            'vehicle_type_id' => $this->vehicle_type_id,
            'departure_terminal_id' => $this->departure_terminal_id,
            'arrival_terminal_id' => $this->arrival_terminal_id,
            'departure_date' => $carbonDate->format('Y-m-d'),
            'departure_time' => $this->departure_time,
            'arrival_estimated_time' => $this->arrival_estimated_time,
            'base_fare' => $this->base_price,
            'commission_percent' => $this->commission_percent,
            'status' => 'draft',
            'trip_code' => $this->generateTripCode($carbonDate)
        ]);

        return $trip;
    }

    private function generateTripCode($date)
    {
        return 'TRP' . $date->format('Ymd') . strtoupper(substr(md5(uniqid()), 0, 4));
    }
}

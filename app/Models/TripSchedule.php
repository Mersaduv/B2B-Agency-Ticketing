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

    protected $appends = [
        'days_of_week_names',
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
        // تبدیل تاریخ به Carbon برای مقایسه درست
        $carbonDate = $date instanceof Carbon ? $date : Carbon::parse($date);

        return $query->where(function($q) use ($carbonDate) {
            // اگر valid_from null باشد یا تاریخ بعد از valid_from باشد
            $q->whereNull('valid_from')
              ->orWhereDate('valid_from', '<=', $carbonDate->format('Y-m-d'));
        })->where(function($q) use ($carbonDate) {
            // اگر valid_until null باشد (همیشگی) یا تاریخ قبل از valid_until باشد
            $q->whereNull('valid_until')
              ->orWhereDate('valid_until', '>=', $carbonDate->format('Y-m-d'));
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

        // اگر valid_from تنظیم شده باشد و تاریخ قبل از آن باشد، معتبر نیست
        if ($this->valid_from && $carbonDate->lt(Carbon::parse($this->valid_from)->startOfDay())) {
            return false;
        }

        // اگر valid_until تنظیم شده باشد و تاریخ بعد از آن باشد، معتبر نیست
        // اگر valid_until null باشد، یعنی سفر همیشگی است و برای همه تاریخ‌های آینده معتبر است
        if ($this->valid_until && $carbonDate->gt(Carbon::parse($this->valid_until)->endOfDay())) {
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

        return collect($this->days_of_week ?? [])->map(function($day) use ($dayNames) {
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

        $templateTrip = $this->generatedTrips()
            ->orderBy('created_at', 'asc')
            ->first();

        $applyOverrides = function (array $attributes, array $overrides) {
            foreach ($overrides as $key => $value) {
                if ($value !== null) {
                    $attributes[$key] = $value;
                }
            }

            return $attributes;
        };

        $departureDate = $carbonDate->format('Y-m-d');

        $tripAttributes = [
            'company_id' => $this->operator_id,
            'route_id' => $this->route_id,
            'schedule_id' => $this->id,
            'vehicle_type_id' => $this->vehicle_type_id,
            'departure_terminal_id' => $this->departure_terminal_id,
            'arrival_terminal_id' => $this->arrival_terminal_id,
            'departure_date' => $departureDate,
            'departure_time' => $this->departure_time,
            'arrival_time' => $this->arrival_estimated_time,
            'status' => 'scheduled',
            'is_active' => true,
            'booking_starts_at' => $carbonDate->copy()->startOfDay(),
            'booking_ends_at' => $departureDate
                ? $carbonDate->copy()->setTimeFromTimeString($this->departure_time)->subHour()
                : null,
            'trip_code' => $this->generateTripCode($carbonDate),
            'notes_internal' => $this->notes,
        ];

        $defaults = [
            'trip_type' => 'one_way',
            'base_price' => $this->base_price,
            'price' => $this->base_price,
            'agent_commission_percent' => $this->commission_percent ?? 0,
            'is_online_booking' => true,
            'is_agency_booking' => true,
            'allow_cancellation' => true,
            'cancellation_hours' => 24,
        ];

        $tripAttributes = $applyOverrides($tripAttributes, $defaults);

        if ($templateTrip) {
            $templateOverrides = [
                'trip_type' => $templateTrip->trip_type ?? null,
                'trip_title' => $templateTrip->trip_title,
                'notes_internal' => $templateTrip->notes_internal,
                'notes_public' => $templateTrip->notes_public,
                'refund_rules' => $templateTrip->refund_rules,
                'base_price' => $templateTrip->base_price,
                'price' => $templateTrip->price,
                'agent_commission_percent' => $templateTrip->agent_commission_percent,
                'tax_percentage' => $templateTrip->tax_percentage,
                'child_price' => $templateTrip->child_price,
                'senior_price' => $templateTrip->senior_price,
                'student_price' => $templateTrip->student_price,
                'is_online_booking' => $templateTrip->is_online_booking,
                'is_agency_booking' => $templateTrip->is_agency_booking,
                'allow_cancellation' => $templateTrip->allow_cancellation,
                'cancellation_hours' => $templateTrip->cancellation_hours,
                'trip_metadata' => $templateTrip->trip_metadata,
            ];

            $tripAttributes = $applyOverrides($tripAttributes, $templateOverrides);
        }

        $trip = Trip::create($tripAttributes);

        return $trip;
    }

    private function generateTripCode($date)
    {
        return 'TRP' . $date->format('Ymd') . strtoupper(substr(md5(uniqid()), 0, 4));
    }
}

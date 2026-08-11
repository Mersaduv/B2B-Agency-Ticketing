<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;
use Illuminate\Database\Eloquent\Relations\HasOneThrough;

class Trip extends Model
{
    protected $fillable = [
        'company_id',
        'vehicle_id',
        'route_id',
        'driver_id',
        'co_driver_id',
        'schedule_id',
        'vehicle_type_id',
        'trip_code',
        'description',
        'trip_type',
        'trip_title',
        'notes_internal',
        'notes_public',
        'refund_rules',
        'amenities',
        'bus_number',
        'bus_type',
        'departure_time',
        'arrival_time',
        'departure_date',
        'departure_terminal_id',
        'arrival_terminal_id',
        'boarding_time_minutes',
        'check_in_time_minutes',
        'booking_starts_at',
        'booking_ends_at',
        'price',
        'base_price',
        'child_price',
        'senior_price',
        'student_price',
        'tax_percentage',
        'agent_commission_percent',
        'pricing_rules',
        'total_seats',
        'available_seats',
        'reserved_seats',
        'blocked_seats',
        'seat_map',
        'is_active',
        'status',
        'is_online_booking',
        'is_agency_booking',
        'allow_cancellation',
        'cancellation_hours',
        'trip_metadata',
        'created_by',
        'updated_by',
    ];

    protected $casts = [
        'departure_time' => 'datetime:H:i',
        'arrival_time' => 'datetime:H:i',
        'departure_date' => 'date',
        'booking_starts_at' => 'datetime',
        'booking_ends_at' => 'datetime',
        'price' => 'decimal:2',
        'base_price' => 'decimal:2',
        'child_price' => 'decimal:2',
        'senior_price' => 'decimal:2',
        'student_price' => 'decimal:2',
        'tax_percentage' => 'decimal:2',
        'agent_commission_percent' => 'decimal:2',
        'is_active' => 'boolean',
        'is_online_booking' => 'boolean',
        'is_agency_booking' => 'boolean',
        'allow_cancellation' => 'boolean',
        'amenities' => 'array',
        'pricing_rules' => 'array',
        'seat_map' => 'array',
        'trip_metadata' => 'array',
    ];

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function route(): BelongsTo
    {
        return $this->belongsTo(Route::class);
    }

    public function seats(): HasMany
    {
        return $this->hasMany(Seat::class);
    }

    public function bookings(): HasMany
    {
        return $this->hasMany(Booking::class);
    }

    public function manifests(): HasMany
    {
        return $this->hasMany(Manifest::class);
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function bookingHolds(): HasMany
    {
        return $this->hasMany(BookingHold::class);
    }

    public function tripSeats(): HasMany
    {
        return $this->hasMany(TripSeat::class);
    }

    public function scanLogs(): HasManyThrough
    {
        return $this->hasManyThrough(
            ScanLog::class,
            Booking::class,
            'trip_id',   // Foreign key on bookings table
            'booking_id', // Foreign key on scan_logs table
            'id',         // Local key on trips table
            'id'          // Local key on bookings table
        )->orderBy('scanned_at');
    }

    public function latestScanLog(): HasOneThrough
    {
        return $this->hasOneThrough(
            ScanLog::class,
            Booking::class,
            'trip_id',
            'booking_id',
            'id',
            'id'
        )->latestOfMany('scanned_at');
    }

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(TripSchedule::class, 'schedule_id');
    }

    public function vehicleType(): BelongsTo
    {
        return $this->belongsTo(VehicleType::class);
    }

    public function driver(): BelongsTo
    {
        return $this->belongsTo(Driver::class, 'driver_id');
    }

    public function coDriver(): BelongsTo
    {
        return $this->belongsTo(Driver::class, 'co_driver_id');
    }

    public function isAvailable(): bool
    {
        return $this->is_active && $this->status === 'scheduled' && $this->available_seats > 0;
    }

    public function isBookingOpen(): bool
    {
        $now = now();
        $bookingStarts = $this->booking_starts_at ?? $this->created_at;

        // اگر booking_ends_at null باشد، از departure_date استفاده می‌کنیم
        // اما باید آن را به datetime تبدیل کنیم تا مقایسه درست انجام شود
        if ($this->booking_ends_at) {
            $bookingEnds = $this->booking_ends_at;
        } else {
            // اگر departure_date آینده است، booking_ends_at را تا یک ساعت قبل از حرکت تنظیم می‌کنیم
            $departureDateTime = \Carbon\Carbon::parse($this->departure_date)
                ->setTimeFromTimeString($this->departure_time ?? '00:00');
            $bookingEnds = $departureDateTime->copy()->subHour();
        }

        // اگر booking_ends_at در گذشته باشد، booking باز نیست
        if ($bookingEnds && $now->gt($bookingEnds)) {
            return false;
        }

        // اگر booking_starts_at در آینده باشد، booking باز نیست
        if ($bookingStarts && $now->lt($bookingStarts)) {
            return false;
        }

        return true;
    }

    public function isBoardingOpen(): bool
    {
        $boardingTime = $this->departure_time->subMinutes($this->boarding_time_minutes);
        return now()->gte($boardingTime);
    }

    public function isCheckInOpen(): bool
    {
        $checkInTime = $this->departure_time->subMinutes($this->check_in_time_minutes);
        return now()->gte($checkInTime);
    }

    public function getOccupancyPercentage(): float
    {
        if ($this->total_seats == 0) {
            return 0;
        }

        $occupied = $this->total_seats - $this->available_seats;
        return ($occupied / $this->total_seats) * 100;
    }

    public function getPriceForCategory(string $category): float
    {
        switch ($category) {
            case 'child':
                return $this->child_price ?? $this->base_price;
            case 'senior':
                return $this->senior_price ?? $this->base_price;
            case 'student':
                return $this->student_price ?? $this->base_price;
            default:
                return $this->base_price;
        }
    }

    public function updateSeatAvailability(): void
    {
        // Count seats based on TripSeat status
        $paidSeats = $this->tripSeats()->where('status', 'paid')->count();
        $holdSeats = $this->tripSeats()->where('status', 'hold')->count();
        $bookedSeats = $this->tripSeats()->where('status', 'booked')->count(); // legacy

        $occupiedSeats = $paidSeats + $bookedSeats;
        $reservedSeats = $holdSeats;

        $this->update([
            'available_seats' => $this->total_seats - $occupiedSeats - $reservedSeats,
            'reserved_seats' => $reservedSeats,
        ]);
    }

    public function scopeAvailable($query)
    {
        return $query->where('is_active', true)
                    ->where('status', 'scheduled')
                    ->where('available_seats', '>', 0);
    }

    public function scopeByDate($query, $date)
    {
        return $query->whereDate('departure_date', $date);
    }

    public function scopeByRoute($query, $origin, $destination)
    {
        return $query->whereHas('route', function ($q) use ($origin, $destination) {
            $q->whereHas('originCity', function ($cityQuery) use ($origin) {
                $cityQuery->where('name', 'like', "%{$origin}%");
            })->whereHas('destinationCity', function ($cityQuery) use ($destination) {
                $cityQuery->where('name', 'like', "%{$destination}%");
            });
        });
    }

    public function scopeByCompany($query, $companyId)
    {
        return $query->where('company_id', $companyId);
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeBookingOpen($query)
    {
        $now = now();
        return $query->where(function ($q) use ($now) {
            // اگر booking_starts_at null باشد یا در گذشته باشد
            $q->whereNull('booking_starts_at')
              ->orWhere('booking_starts_at', '<=', $now);
        })->where(function ($q) use ($now) {
            // اگر booking_ends_at null باشد، بررسی می‌کنیم که departure_date در آینده باشد
            $q->whereNull('booking_ends_at')
              ->orWhere('booking_ends_at', '>=', $now);
        })->where(function ($q) use ($now) {
            // اگر booking_ends_at null باشد، مطمئن می‌شویم که departure_date در آینده است
            $q->whereNotNull('booking_ends_at')
              ->orWhere('departure_date', '>=', $now->toDateString());
        });
    }
}

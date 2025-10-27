<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BookingPassenger extends Model
{
    use HasFactory;

    protected $fillable = [
        'booking_id',
        'seat_no',
        'passenger_name',
        'passenger_name_en',
        'gender',
        'phone',
        'id_document',
        'id_document_type',
        'date_of_birth',
        'passenger_type',
        'fare_amount',
        'special_requirements'
    ];

    protected $casts = [
        'date_of_birth' => 'date',
        'fare_amount' => 'decimal:2',
        'special_requirements' => 'array'
    ];

    // روابط
    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    // اسکوپها
    public function scopeByBooking($query, $bookingId)
    {
        return $query->where('booking_id', $bookingId);
    }

    public function scopeBySeat($query, $seatNo)
    {
        return $query->where('seat_no', $seatNo);
    }

    public function scopeByPassengerType($query, $type)
    {
        return $query->where('passenger_type', $type);
    }

    // متدهای کمکی
    public function getAgeAttribute()
    {
        if ($this->date_of_birth) {
            return $this->date_of_birth->age;
        }
        return null;
    }

    public function getFormattedNameAttribute()
    {
        return $this->passenger_name_en ?: $this->passenger_name;
    }

    public function getGenderLabelAttribute()
    {
        return match($this->gender) {
            'male' => 'مرد',
            'female' => 'زن',
            'other' => 'سایر',
            default => 'نامشخص'
        };
    }

    public function getPassengerTypeLabelAttribute()
    {
        return match($this->passenger_type) {
            'adult' => 'بزرگسال',
            'child' => 'کودک',
            'senior' => 'سالمند',
            'student' => 'دانشجو',
            default => 'نامشخص'
        };
    }

    public function hasSpecialRequirement($requirement)
    {
        return in_array($requirement, $this->special_requirements ?? []);
    }
}

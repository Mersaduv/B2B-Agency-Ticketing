<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ScanLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'booking_id',
        'scanner_id',
        'scanner_type',
        'ip_address',
        'latitude',
        'longitude',
        'location_name',
        'scan_metadata',
        'scanned_at'
    ];

    protected $casts = [
        'latitude' => 'decimal:8',
        'longitude' => 'decimal:8',
        'scan_metadata' => 'array',
        'scanned_at' => 'datetime'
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

    public function scopeByScanner($query, $scannerId)
    {
        return $query->where('scanner_id', $scannerId);
    }

    public function scopeByType($query, $type)
    {
        return $query->where('scanner_type', $type);
    }

    public function scopeRecent($query, $days = 7)
    {
        return $query->where('scanned_at', '>=', now()->subDays($days));
    }

    // متدهای کمکی
    public function getScannerTypeLabelAttribute()
    {
        return match($this->scanner_type) {
            'driver' => 'راننده',
            'conductor' => 'کنتور',
            'terminal' => 'ترمینال',
            'mobile' => 'موبایل',
            default => 'نامشخص'
        };
    }

    public function getLocationAttribute()
    {
        if ($this->latitude && $this->longitude) {
            return [
                'lat' => $this->latitude,
                'lng' => $this->longitude,
                'name' => $this->location_name
            ];
        }
        return null;
    }

    public function getDeviceInfoAttribute()
    {
        return $this->scan_metadata['device'] ?? null;
    }

    public function getAppVersionAttribute()
    {
        return $this->scan_metadata['app_version'] ?? null;
    }
}

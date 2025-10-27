<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BookingEvent extends Model
{
    use HasFactory;

    protected $fillable = [
        'booking_id',
        'user_id',
        'action',
        'meta',
        'ip_address',
        'user_agent'
    ];

    protected $casts = [
        'meta' => 'array'
    ];

    // روابط
    public function booking()
    {
        return $this->belongsTo(Booking::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    // اسکوپها
    public function scopeByBooking($query, $bookingId)
    {
        return $query->where('booking_id', $bookingId);
    }

    public function scopeByAction($query, $action)
    {
        return $query->where('action', $action);
    }

    public function scopeByUser($query, $userId)
    {
        return $query->where('user_id', $userId);
    }

    public function scopeRecent($query, $days = 30)
    {
        return $query->where('created_at', '>=', now()->subDays($days));
    }

    // متدهای کمکی
    public function getActionLabelAttribute()
    {
        return match($this->action) {
            'created' => 'ایجاد شد',
            'paid' => 'پرداخت شد',
            'cancelled' => 'لغو شد',
            'refunded' => 'بازپرداخت شد',
            'used' => 'استفاده شد',
            'hold_expired' => 'نگهداری منقضی شد',
            'ticket_generated' => 'بلیط تولید شد',
            'ticket_printed' => 'بلیط چاپ شد',
            'scanned' => 'اسکن شد',
            default => $this->action
        };
    }

    public function getMetaValue($key, $default = null)
    {
        return $this->meta[$key] ?? $default;
    }

    public function setMetaValue($key, $value)
    {
        $meta = $this->meta ?? [];
        $meta[$key] = $value;
        $this->meta = $meta;
    }

    // Static methods for creating events
    public static function log($bookingId, $action, $userId = null, $meta = [], $ipAddress = null, $userAgent = null)
    {
        return self::create([
            'booking_id' => $bookingId,
            'user_id' => $userId,
            'action' => $action,
            'meta' => $meta,
            'ip_address' => $ipAddress,
            'user_agent' => $userAgent
        ]);
    }

    public static function logCreated($bookingId, $userId = null, $ipAddress = null, $userAgent = null)
    {
        return self::log($bookingId, 'created', $userId, [], $ipAddress, $userAgent);
    }

    public static function logPaid($bookingId, $userId = null, $amount = null, $paymentMethod = null)
    {
        return self::log($bookingId, 'paid', $userId, [
            'amount' => $amount,
            'payment_method' => $paymentMethod
        ]);
    }

    public static function logCancelled($bookingId, $userId = null, $reason = null)
    {
        return self::log($bookingId, 'cancelled', $userId, [
            'reason' => $reason
        ]);
    }

    public static function logRefunded($bookingId, $userId = null, $amount = null, $reason = null)
    {
        return self::log($bookingId, 'refunded', $userId, [
            'amount' => $amount,
            'reason' => $reason
        ]);
    }

    public static function logUsed($bookingId, $scannerId = null, $location = null)
    {
        return self::log($bookingId, 'used', null, [
            'scanner_id' => $scannerId,
            'location' => $location
        ]);
    }

    public static function logTicketGenerated($bookingId, $ticketPath = null)
    {
        return self::log($bookingId, 'ticket_generated', null, [
            'ticket_path' => $ticketPath
        ]);
    }
}

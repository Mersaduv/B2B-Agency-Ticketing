<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;
use Carbon\Carbon;
use App\Traits\Auditable;
use App\Models\TripSeat;
use App\Models\Company;
use App\Models\WalletTransaction;
use App\Models\User;
use App\Models\BookingEvent;
use App\Services\ScheduleService;

class Booking extends Model
{
    use Auditable;

    protected $fillable = [
        'agency_id',
        'operator_id',
        'trip_id',
        'seat_id',
        'passenger_name',
        'passenger_phone',
        'passenger_national_id',
        'passenger_gender',
        'passenger_birth_date',
        'passenger_email',
        'passenger_address',
        'emergency_contact_name',
        'emergency_contact_phone',
        'contact_phone',
        'booking_reference',
        'idempotency_key',
        'pnr',
        'pnr_code',
        'qr_code',
        'qr_code_data',
        'qr_signature',
        'total_amount',
        'discount_amount',
        'tax_amount',
        'final_amount',
        'fare_breakdown',
        'status',
        'booking_type',
        'special_requirements',
        'notes',
        'seat_preferences',
        'payment_method',
        'payment_status',
        'payment_reference',
        'financial_status',
        'wallet_transaction_id',
        'booking_metadata',
        'booking_source',
        'booking_channel',
        'booking_ip',
        'user_agent',
        'booking_date',
        'issued_at',
        'printed_at',
        'confirmed_at',
        'cancelled_at',
        'completed_at',
        'expires_at',
        'cancellation_reason',
        'cancellation_fee',
        'refund_amount',
        'group_booking_id',
        'group_size',
        'agency_commission',
        'company_commission',
        'settlement_run_id',
        'created_by',
        'issued_by',
        'updated_by',
        'confirmed_by',
        'cancelled_by',
    ];

    protected $casts = [
        'total_amount' => 'decimal:2',
        'discount_amount' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'final_amount' => 'decimal:2',
        'cancellation_fee' => 'decimal:2',
        'refund_amount' => 'decimal:2',
        'agency_commission' => 'decimal:2',
        'company_commission' => 'decimal:2',
        'booking_date' => 'datetime',
        'issued_at' => 'datetime',
        'printed_at' => 'datetime',
        'passenger_birth_date' => 'date',
        'confirmed_at' => 'datetime',
        'cancelled_at' => 'datetime',
        'completed_at' => 'datetime',
        'expires_at' => 'datetime',
        'seat_preferences' => 'array',
        'booking_metadata' => 'array',
        'fare_breakdown' => 'array',
    ];

    protected static function booted(): void
    {
        static::created(function (Booking $booking) {
            if ($booking->trip_id) {
                $trip = Trip::find($booking->trip_id);

                if ($trip) {
                    app(ScheduleService::class)->markTripAsPermanent($trip);
                }
            }
        });
    }

    public function agency(): BelongsTo
    {
        return $this->belongsTo(Agency::class);
    }

    public function settlementRun(): BelongsTo
    {
        return $this->belongsTo(SettlementRun::class);
    }

    public function operator(): BelongsTo
    {
        return $this->belongsTo(Company::class, 'operator_id');
    }

    public function trip(): BelongsTo
    {
        return $this->belongsTo(Trip::class);
    }

    public function seat(): BelongsTo
    {
        return $this->belongsTo(Seat::class);
    }

    public function tripSeat(): BelongsTo
    {
        return $this->belongsTo(TripSeat::class, 'seat_id');
    }

    public function walletTransaction(): BelongsTo
    {
        return $this->belongsTo(WalletTransaction::class, 'wallet_transaction_id');
    }

    public function issuedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'issued_by');
    }

    public function manifest(): HasOne
    {
        return $this->hasOne(Manifest::class);
    }

    public function isPending(): bool
    {
        return $this->status === 'pending';
    }

    public function isConfirmed(): bool
    {
        return $this->status === 'confirmed';
    }

    public function isCancelled(): bool
    {
        return $this->status === 'cancelled';
    }

    public function isCompleted(): bool
    {
        return $this->status === 'completed';
    }

    public function isExpired(): bool
    {
        return $this->expires_at && $this->expires_at->isPast();
    }

    public function canBeCancelled(): bool
    {
        if (! in_array($this->status, ['pending', 'confirmed'], true)) {
            return false;
        }

        $this->loadMissing('trip');
        $trip = $this->trip;
        if (! $trip) {
            return true;
        }

        // Pending unpaid tickets can always be voided by the agency.
        if ($this->status === 'pending' && $this->payment_status !== 'completed') {
            return true;
        }

        if ($trip->allow_cancellation === false) {
            return false;
        }

        return true;
    }

    public function canBeConfirmed(): bool
    {
        return $this->status === 'pending' && !$this->isExpired();
    }

    public function generatePnrCode(): string
    {
        do {
            $pnr = strtoupper(Str::random(6));
        } while (self::where('pnr_code', $pnr)->exists());

        $this->pnr_code = $pnr;
        $this->save();

        return $pnr;
    }

    public function generateQrCode(): string
    {
        // Load necessary relationships
        $this->load(['trip.route.originCity', 'trip.route.destinationCity', 'trip.company', 'tripSeat']);

        // Check if this is a group booking
        if ($this->group_booking_id) {
            // Load all bookings in the group
            $groupBookings = self::with(['tripSeat'])
                ->where('group_booking_id', $this->group_booking_id)
                ->where('agency_id', $this->agency_id)
                ->orderBy('created_at')
                ->get();

            // Get seat numbers for all group bookings
            $seatNumbers = $groupBookings->map(function($booking) {
                return $booking->tripSeat->seat_no ?? 'نامشخص';
            })->toArray();

            // Calculate group totals
            $totalAmount = $groupBookings->sum('final_amount');
            $seatCount = $groupBookings->count();

            // Get supervisor name (remove - مسافر X pattern)
            $supervisorName = preg_replace('/\s-\sمسافر\s\d+/', '', $this->passenger_name);

            // Generate QR data for group booking
            $qrData = [
                'شناسه_بلیت' => $this->id,
                'نوع_رزرو' => 'گروهی',
                'کد_پرواز' => $this->pnr_code ?? $this->pnr,
                'شناسه_گروه' => $this->group_booking_id,
                'نام_سرپرست' => $supervisorName,
                'تعداد_صندلی' => $seatCount . ' صندلی',
                'شماره_صندلی_ها' => implode(', ', $seatNumbers),
                'مبدا' => $this->trip->route->originCity->name ?? 'نامشخص',
                'مقصد' => $this->trip->route->destinationCity->name ?? 'نامشخص',
                'تاریخ_حرکت' => $this->trip->departure_date ? (is_string($this->trip->departure_date) ? $this->trip->departure_date : $this->trip->departure_date->format('Y/m/d')) : '',
                'ساعت_حرکت' => $this->trip->departure_time ? (is_string($this->trip->departure_time) ? $this->trip->departure_time : $this->trip->departure_time->format('H:i')) : '',
                'شرکت' => $this->trip->company->name ?? '',
                'نوع_اتوبوس' => $this->trip->bus_type ?? '',
                'قیمت_کل_گروه' => number_format((float)$totalAmount) . ' افغانی',
                'وضعیت' => $this->getStatusInPersian(),
                'تاریخ_صدور' => $this->created_at->format('Y/m/d H:i'),
            ];
        } else {
            // Generate QR data for single booking
            $qrData = [
                'شناسه_بلیت' => $this->id,
                'نوع_رزرو' => 'فردی',
                'کد_پرواز' => $this->pnr_code ?? $this->pnr,
                'نام_مسافر' => $this->passenger_name,
                'شماره_صندلی' => $this->tripSeat->seat_no ?? 'نامشخص',
                'مبدا' => $this->trip->route->originCity->name ?? 'نامشخص',
                'مقصد' => $this->trip->route->destinationCity->name ?? 'نامشخص',
                'تاریخ_حرکت' => $this->trip->departure_date ? (is_string($this->trip->departure_date) ? $this->trip->departure_date : $this->trip->departure_date->format('Y/m/d')) : '',
                'ساعت_حرکت' => $this->trip->departure_time ? (is_string($this->trip->departure_time) ? $this->trip->departure_time : $this->trip->departure_time->format('H:i')) : '',
                'شرکت' => $this->trip->company->name ?? '',
                'نوع_اتوبوس' => $this->trip->bus_type ?? '',
                'قیمت' => number_format((float)$this->final_amount) . ' افغانی',
                'وضعیت' => $this->getStatusInPersian(),
                'تاریخ_صدور' => $this->created_at->format('Y/m/d H:i'),
            ];
        }

        $this->qr_code_data = json_encode($qrData, JSON_UNESCAPED_UNICODE);
        $this->qr_code = base64_encode(json_encode($qrData, JSON_UNESCAPED_UNICODE));
        $this->save();

        return $this->qr_code;
    }

    /**
     * Get booking status in Persian
     */
    public function getStatusInPersian(): string
    {
        return match($this->status) {
            'pending' => 'در انتظار تأیید',
            'confirmed' => 'تأیید شده',
            'completed' => 'تکمیل شده',
            'cancelled' => 'لغو شده',
            default => $this->status,
        };
    }

    public function confirm(): void
    {
        $this->update([
            'status' => 'confirmed',
            'confirmed_at' => now(),
        ]);
    }

    public function isPaymentCompleted(): bool
    {
        return $this->payment_status === 'completed';
    }

    public function cancel(string $reason = null, float $fee = 0): void
    {
        $refundAmount = $this->isPaymentCompleted()
            ? max(0, (float) $this->final_amount - $fee)
            : 0;

        $this->update([
            'status' => 'cancelled',
            'cancelled_at' => now(),
            'cancellation_reason' => $reason,
            'cancellation_fee' => $this->isPaymentCompleted() ? $fee : 0,
            'refund_amount' => $refundAmount,
        ]);
    }

    public function complete(): void
    {
        $this->update([
            'status' => 'completed',
            'completed_at' => now(),
        ]);
    }

    public function getFormattedAmount(): string
    {
        return number_format((float) $this->final_amount, 2) . ' AFN';
    }

    public function getPassengerAge(): ?int
    {
        if (!$this->passenger_birth_date) {
            return null;
        }

        $birthDate = $this->passenger_birth_date instanceof Carbon
            ? $this->passenger_birth_date
            : Carbon::parse($this->passenger_birth_date);

        return $birthDate->diffInYears(now());
    }

    public function getPassengerCategory(): string
    {
        $age = $this->getPassengerAge();

        if ($age === null) {
            return 'adult';
        }

        if ($age < 12) {
            return 'child';
        } elseif ($age >= 65) {
            return 'senior';
        } else {
            return 'adult';
        }
    }

    public function getTicketPrice(): float
    {
        $category = $this->getPassengerCategory();

        switch ($category) {
            case 'child':
                return $this->trip->child_price ?? $this->trip->base_price;
            case 'senior':
                return $this->trip->senior_price ?? $this->trip->base_price;
            default:
                return $this->trip->base_price;
        }
    }

    public function calculateFinalAmount(): float
    {
        $basePrice = $this->getTicketPrice();
        $discount = $this->discount_amount ?? 0;
        $tax = $this->tax_amount ?? 0;

        return $basePrice - $discount + $tax;
    }

    public function scopeByStatus($query, string $status)
    {
        return $query->where('status', $status);
    }

    public function scopeByAgency($query, int $agencyId)
    {
        return $query->where('agency_id', $agencyId);
    }

    public function scopeByTrip($query, int $tripId)
    {
        return $query->where('trip_id', $tripId);
    }

    public function scopeByDateRange($query, $startDate, $endDate)
    {
        return $query->whereBetween('booking_date', [$startDate, $endDate]);
    }

    public function scopeActive($query)
    {
        return $query->whereIn('status', ['pending', 'confirmed']);
    }

    public function scopeExpired($query)
    {
        return $query->where('expires_at', '<', now());
    }

    // روابط جدید برای سیستم صدور بلیط
    public function passengers()
    {
        return $this->hasMany(BookingPassenger::class);
    }

    public function events()
    {
        return $this->hasMany(BookingEvent::class);
    }

    public function scanLogs()
    {
        return $this->hasMany(ScanLog::class);
    }

    public function tripSeats()
    {
        return $this->hasMany(TripSeat::class);
    }

    // متدهای جدید برای سیستم صدور بلیط
    public function generatePnr()
    {
        if ($this->pnr) {
            return $this->pnr;
        }

        $prefix = 'B2B';
        $date = now()->format('ym');
        $random = strtoupper(substr(md5(uniqid()), 0, 5));

        $pnr = $prefix . '-' . $date . '-' . $random;

        // بررسی یکتایی
        while (self::where('pnr', $pnr)->exists()) {
            $random = strtoupper(substr(md5(uniqid()), 0, 5));
            $pnr = $prefix . '-' . $date . '-' . $random;
        }

        $this->update(['pnr' => $pnr]);
        return $pnr;
    }

    public function generateQrPayload()
    {
        $payload = [
            'pnr' => $this->pnr,
            'trip_id' => $this->trip_id,
            'agency_id' => $this->agency_id,
            'issued_at' => $this->created_at->timestamp,
            'expires_at' => $this->expires_at?->timestamp
        ];

        return base64_encode(json_encode($payload));
    }

    public function signQrPayload($payload = null): string
    {
        $payload = $payload ?? $this->generateQrPayload();
        $secret = config('ticketing.qr_secret', config('app.key'));

        return hash_hmac('sha256', $payload, $secret);
    }

    public function verifyQrSignature($payload, $signature): bool
    {
        $expectedSignature = $this->signQrPayload($payload);
        return hash_equals($expectedSignature, $signature);
    }

    public function canBeRefunded()
    {
        return in_array($this->status, ['cancelled']) && $this->refund_amount === null;
    }

    public function markAsUsed($scannerId = null, $location = null)
    {
        $this->update(['status' => 'used']);

        BookingEvent::logUsed($this->getKey(), $scannerId, $location);
    }

    public function refund($amount = null, $reason = null)
    {
        if (!$this->canBeRefunded()) {
            return false;
        }

        $refundAmount = $amount ?? $this->total_amount;
        $bookingId = $this->getKey();

        $this->update([
            'status' => 'refunded',
            'refund_amount' => $refundAmount,
            'refunded_at' => now(),
            'refund_reason' => $reason
        ]);

        BookingEvent::logRefunded($bookingId, auth()->id() ?? 0, $refundAmount, $reason);

        return true;
    }
}

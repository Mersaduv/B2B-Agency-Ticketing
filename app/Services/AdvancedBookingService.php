<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\BookingPassenger;
use App\Models\BookingEvent;
use App\Models\Trip;
use App\Models\TripSeat;
use App\Models\Agency;
use App\Models\WalletTransaction;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Str;

class AdvancedBookingService
{
    public function __construct(private OperationLogger $operationLogger)
    {
    }

    /**
     * Hold صندلی
     */
    public function holdSeat($tripId, $seatNo, $agencyId, $ttlSeconds = 300, $idempotencyKey = null)
    {
        if ($idempotencyKey) {
            $cacheKey = "hold_seat_{$idempotencyKey}";
            if (Cache::has($cacheKey)) {
                return Cache::get($cacheKey);
            }
        }

        return $this->operationLogger->run('AdvancedBookingService', 'holdSeat', function () use ($tripId, $seatNo, $agencyId, $ttlSeconds, $idempotencyKey) {
        return DB::transaction(function () use ($tripId, $seatNo, $agencyId, $ttlSeconds, $idempotencyKey) {
            $tripSeat = TripSeat::where('trip_id', $tripId)
                ->where('seat_no', $seatNo)
                ->lockForUpdate()
                ->first();

            if (!$tripSeat) {
                throw new \Exception('صندلی یافت نشد');
            }

            if (!$tripSeat->canBeHeld()) {
                throw new \Exception('صندلی در دسترس نیست');
            }

            $holdToken = 'HOLD_' . strtoupper(substr(md5(uniqid() . microtime()), 0, 16));

            $tripSeat->update([
                'status' => 'hold',
                'hold_token' => $holdToken,
                'hold_expires_at' => now()->addSeconds($ttlSeconds),
                'held_by_agency_id' => $agencyId
            ]);

            $result = [
                'hold_token' => $holdToken,
                'expires_at' => $tripSeat->hold_expires_at->toISOString(),
                'seat_no' => $seatNo
            ];

            if ($idempotencyKey) {
                Cache::put("hold_seat_{$idempotencyKey}", $result, $ttlSeconds);
            }

            return $result;
        });
        }, [
            'agency_id' => $agencyId,
            'entity_type' => 'trip',
            'entity_id' => $tripId,
            'request_meta' => ['seat_no' => $seatNo, 'ttl' => $ttlSeconds],
        ]);
    }

    /**
     * ایجاد رزرو (هسته تراکنش مالی)
     */
    public function createBooking($data)
    {
        $idempotencyKey = $data['idempotency_key'] ?? null;

        if ($idempotencyKey) {
            $cacheKey = "booking_{$idempotencyKey}";
            if (Cache::has($cacheKey)) {
                $bookingId = Cache::get($cacheKey);
                return Booking::with(['passengers', 'trip', 'agency'])->find($bookingId);
            }
        }

        return $this->operationLogger->run('AdvancedBookingService', 'createBooking', function () use ($data, $idempotencyKey) {
        return DB::transaction(function () use ($data, $idempotencyKey) {
            // Lock کردن آژانس برای بررسی موجودی
            $agency = Agency::lockForUpdate()->findOrFail($data['agency_id']);
            $trip = Trip::with(['route', 'vehicle'])->findOrFail($data['trip_id']);

            // بررسی hold token اگر ارائه شده
            if (isset($data['hold_token'])) {
                $this->validateHoldToken($data['trip_id'], $data['hold_token']);
            }

            // محاسبه قیمت کل
            $totalAmount = $this->calculateTotalAmount($trip, $data);

            // بررسی موجودی کیف پول
            if ($data['payment_method'] === 'wallet' && $agency->wallet_balance < $totalAmount) {
                throw new \Exception('موجودی کیف پول کافی نیست', 402);
            }

            // ایجاد رزرو
            $booking = Booking::create([
                'agency_id' => $data['agency_id'],
                'trip_id' => $data['trip_id'],
                'total_amount' => $totalAmount,
                'final_amount' => $totalAmount,
                'status' => $data['payment_method'] === 'wallet' ? 'issued' : 'pending',
                'payment_method' => $data['payment_method'],
                'currency' => 'AFN',
                'expires_at' => now()->addHours(24),
                'idempotency_key' => $idempotencyKey,
                'created_by_ip' => request()->ip(),
                'created_by_user_agent' => request()->userAgent()
            ]);

            // تولید PNR
            $pnr = $booking->generatePnr();

            // ایجاد مسافران
            foreach ($data['passengers'] as $passengerData) {
                BookingPassenger::create([
                    'booking_id' => $booking->id,
                    'seat_no' => $passengerData['seat_no'],
                    'passenger_name' => $passengerData['name'],
                    'passenger_name_en' => $passengerData['name_en'] ?? null,
                    'gender' => $passengerData['gender'] ?? 'male',
                    'phone' => $passengerData['phone'] ?? null,
                    'id_document' => $passengerData['id_document'] ?? null,
                    'id_document_type' => $passengerData['id_document_type'] ?? null,
                    'date_of_birth' => $passengerData['date_of_birth'] ?? null,
                    'passenger_type' => $passengerData['passenger_type'] ?? 'adult',
                    'fare_amount' => $this->calculatePassengerFare($trip, $passengerData),
                    'special_requirements' => $passengerData['special_requirements'] ?? null
                ]);
            }

            // رزرو صندلی‌ها
            $this->reserveSeats($data['trip_id'], $data['passengers'], $booking->id, $data['hold_token'] ?? null);

            // کسر از کیف پول اگر پرداخت از کیف پول
            if ($data['payment_method'] === 'wallet') {
                $this->deductFromWallet($agency, $totalAmount, $booking);
            }

            // لاگ رویداد
            BookingEvent::logCreated($booking->id, auth()->id(), request()->ip(), request()->userAgent());

            // Cache کردن نتیجه برای idempotency
            if ($idempotencyKey) {
                Cache::put("booking_{$idempotencyKey}", $booking->id, 3600);
            }

            return $booking->load(['passengers', 'trip', 'agency']);
        });
        }, [
            'agency_id' => $data['agency_id'] ?? null,
            'entity_type' => 'booking',
            'request_meta' => [
                'trip_id' => $data['trip_id'] ?? null,
                'payment_method' => $data['payment_method'] ?? null,
                'passenger_count' => count($data['passengers'] ?? []),
            ],
        ]);
    }

    /**
     * اعتبارسنجی hold token
     */
    private function validateHoldToken($tripId, $holdToken)
    {
        $tripSeat = TripSeat::where('trip_id', $tripId)
            ->where('hold_token', $holdToken)
            ->where('status', 'hold')
            ->where('hold_expires_at', '>', now())
            ->first();

        if (!$tripSeat) {
            throw new \Exception('Hold token نامعتبر یا منقضی شده', 400);
        }
    }

    /**
     * محاسبه قیمت کل
     */
    private function calculateTotalAmount($trip, $data)
    {
        $totalAmount = 0;

        foreach ($data['passengers'] as $passengerData) {
            $totalAmount += $this->calculatePassengerFare($trip, $passengerData);
        }

        return $totalAmount;
    }

    /**
     * محاسبه کرایه مسافر
     */
    private function calculatePassengerFare($trip, $passengerData)
    {
        $basePrice = $trip->base_price;
        $passengerType = $passengerData['passenger_type'] ?? 'adult';

        switch ($passengerType) {
            case 'child':
                return $trip->child_price ?? $basePrice;
            case 'senior':
                return $trip->senior_price ?? $basePrice;
            case 'student':
                return $trip->student_price ?? $basePrice;
            default:
                return $basePrice;
        }
    }

    /**
     * رزرو صندلی‌ها
     */
    private function reserveSeats($tripId, $passengers, $bookingId, $holdToken = null)
    {
        foreach ($passengers as $passengerData) {
            $tripSeat = TripSeat::where('trip_id', $tripId)
                ->where('seat_no', $passengerData['seat_no'])
                ->lockForUpdate()
                ->first();

            if (!$tripSeat) {
                throw new \Exception("صندلی {$passengerData['seat_no']} یافت نشد");
            }

            // بررسی hold token
            if ($holdToken && $tripSeat->hold_token !== $holdToken) {
                throw new \Exception("صندلی {$passengerData['seat_no']} با hold token مطابقت ندارد");
            }

            if (!$tripSeat->canBeBooked()) {
                throw new \Exception("صندلی {$passengerData['seat_no']} در دسترس نیست");
            }

            $tripSeat->book($bookingId);
        }
    }

    /**
     * کسر از کیف پول
     */
    private function deductFromWallet($agency, $amount, $booking)
    {
        $balanceBefore = $agency->wallet_balance;
        $balanceAfter = $balanceBefore - $amount;

        $agency->update(['wallet_balance' => $balanceAfter]);

        WalletTransaction::create([
            'agency_id' => $agency->id,
            'type' => 'debit',
            'amount' => $amount,
            'balance_before' => $balanceBefore,
            'balance_after' => $balanceAfter,
            'description' => "رزرو بلیط - PNR: {$booking->pnr}",
            'reference' => "booking-{$booking->id}",
            'status' => 'completed'
        ]);
    }

    /**
     * لغو رزرو
     */
    public function cancelBooking($bookingId, $reason = null)
    {
        return $this->operationLogger->run('AdvancedBookingService', 'cancelBooking', function () use ($bookingId, $reason) {
            return DB::transaction(function () use ($bookingId, $reason) {
                $booking = Booking::lockForUpdate()->findOrFail($bookingId);

                if (!$booking->canBeCancelled()) {
                    throw new \Exception('رزرو قابل لغو نیست');
                }

                // آزاد کردن صندلی‌ها
                $booking->tripSeats()->update([
                    'status' => 'free',
                    'booking_id' => null,
                    'hold_token' => null,
                    'hold_expires_at' => null,
                    'held_by_agency_id' => null
                ]);

                // لغو رزرو
                $booking->cancel($reason);

                return $booking;
            });
        }, [
            'entity_type' => 'booking',
            'entity_id' => $bookingId,
            'request_meta' => ['reason' => $reason],
        ]);
    }

    /**
     * بازپرداخت
     */
    public function refundBooking($bookingId, $amount = null, $reason = null)
    {
        return $this->operationLogger->run('AdvancedBookingService', 'refundBooking', function () use ($bookingId, $amount, $reason) {
        return DB::transaction(function () use ($bookingId, $amount, $reason) {
            $booking = Booking::lockForUpdate()->findOrFail($bookingId);

            if (!$booking->canBeRefunded()) {
                throw new \Exception('رزرو قابل بازپرداخت نیست');
            }

            $refundAmount = $amount ?? $booking->total_amount;

            // بازپرداخت به کیف پول
            if ($booking->payment_method === 'wallet') {
                $agency = $booking->agency;
                $balanceBefore = $agency->wallet_balance;
                $balanceAfter = $balanceBefore + $refundAmount;

                $agency->update(['wallet_balance' => $balanceAfter]);

                WalletTransaction::create([
                    'agency_id' => $agency->id,
                    'type' => 'credit',
                    'amount' => $refundAmount,
                    'balance_before' => $balanceBefore,
                    'balance_after' => $balanceAfter,
                    'description' => "بازپرداخت بلیط - PNR: {$booking->pnr}",
                    'reference' => "refund-booking-{$booking->id}",
                    'status' => 'completed'
                ]);
            }

            // بازپرداخت رزرو
            $booking->refund($refundAmount, $reason);

            return $booking;
        });
        }, [
            'entity_type' => 'booking',
            'entity_id' => $bookingId,
            'request_meta' => ['amount' => $amount, 'reason' => $reason],
            'side_effects' => ['refund_amount' => $amount],
        ]);
    }

    /**
     * دریافت وضعیت صندلی‌ها
     */
    public function getSeatStatus($tripId)
    {
        return TripSeat::where('trip_id', $tripId)
            ->select(['seat_no', 'status', 'hold_expires_at'])
            ->get()
            ->map(function ($seat) {
                return [
                    'seat_no' => $seat->seat_no,
                    'status' => $seat->status,
                    'is_hold_expired' => $seat->isHoldExpired(),
                    'hold_expires_at' => $seat->hold_expires_at?->toISOString()
                ];
            });
    }

    /**
     * پاک کردن hold های منقضی
     */
    public function cleanupExpiredHolds()
    {
        $expiredHolds = TripSeat::expiredHolds()->get();

        foreach ($expiredHolds as $seat) {
            $seat->release();
        }

        return $expiredHolds->count();
    }
}

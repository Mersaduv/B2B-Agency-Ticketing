<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\TripSeat;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use InvalidArgumentException;

class SeatInventoryService
{
    public function __construct(private OperationLogger $operationLogger)
    {
    }

    public function releaseExpiredHolds(): int
    {
        $this->normalizeLegacyPendingHolds();

        $released = 0;

        TripSeat::query()
            ->expiredHolds()
            ->whereNull('booking_id')
            ->orderBy('id')
            ->chunkById(100, function ($seats) use (&$released) {
                foreach ($seats as $seat) {
                    $ok = DB::transaction(function () use ($seat) {
                        $locked = TripSeat::query()->whereKey($seat->id)->lockForUpdate()->first();
                        if (! $locked) {
                            return false;
                        }

                        if ($locked->status !== 'hold' || $locked->booking_id !== null) {
                            return false;
                        }

                        if (! $locked->hold_expires_at || ! $locked->hold_expires_at->isPast()) {
                            return false;
                        }

                        $trip = $locked->trip;
                        $locked->releaseTemporaryHold();
                        $trip?->updateSeatAvailability();

                        return true;
                    });

                    if ($ok) {
                        $released++;
                    }
                }
            });

        return $released;
    }

    public function expirePendingBookings(): int
    {
        $expired = 0;
        $bookingService = app(BookingService::class);

        Booking::query()
            ->where('status', 'pending')
            ->whereNotNull('expires_at')
            ->where('expires_at', '<', now())
            ->orderBy('id')
            ->chunkById(50, function ($bookings) use (&$expired, $bookingService) {
                foreach ($bookings as $booking) {
                    try {
                        $bookingService->cancelBooking(
                            $booking->id,
                            'منقضی شدن مهلت پرداخت',
                            null
                        );
                        $expired++;
                    } catch (\Throwable $e) {
                        Log::warning('Failed to expire pending booking', [
                            'booking_id' => $booking->id,
                            'error' => $e->getMessage(),
                        ]);
                    }
                }
            });

        return $expired;
    }

    public function holdSeatForAgency(TripSeat $seat, int $agencyId, int $ttlSeconds = 900): bool
    {
        $op = $this->operationLogger->start('SeatInventoryService', 'holdSeatForAgency', [
            'agency_id' => $agencyId,
            'entity_type' => 'trip_seat',
            'entity_id' => $seat->id,
            'request_meta' => ['seat_id' => $seat->id, 'trip_id' => $seat->trip_id, 'ttl' => $ttlSeconds],
        ]);

        try {
            $held = DB::transaction(function () use ($seat, $agencyId, $ttlSeconds) {
                $locked = TripSeat::query()->whereKey($seat->id)->lockForUpdate()->first();

                if (! $locked || ! $locked->canBeHeld($agencyId)) {
                    return false;
                }

                $held = $locked->hold($agencyId, $ttlSeconds);
                $locked->trip?->updateSeatAvailability();
                $seat->refresh();

                return $held;
            });

            if ($held) {
                $this->operationLogger->success($op, ['held' => true, 'seat_id' => $seat->id]);
            } else {
                $this->operationLogger->fail($op, 'صندلی قابل نگه‌داری نبود', ['held' => false, 'seat_id' => $seat->id]);
            }

            return $held;
        } catch (\Throwable $e) {
            $this->operationLogger->fail($op, $e);
            throw $e;
        }
    }

    public function releaseHoldForAgency(int $seatId, int $agencyId, ?string $holdToken = null): bool
    {
        $op = $this->operationLogger->start('SeatInventoryService', 'releaseHoldForAgency', [
            'agency_id' => $agencyId,
            'entity_type' => 'trip_seat',
            'entity_id' => $seatId,
            'request_meta' => ['seat_id' => $seatId],
        ]);

        try {
            $ok = DB::transaction(function () use ($seatId, $agencyId, $holdToken) {
                $locked = TripSeat::query()->whereKey($seatId)->lockForUpdate()->first();

                if (! $locked || $locked->booking_id !== null || $locked->status !== 'hold') {
                    return false;
                }

                if ((int) $locked->held_by_agency_id !== (int) $agencyId) {
                    return false;
                }

                if ($holdToken !== null && $locked->hold_token !== $holdToken) {
                    return false;
                }

                $trip = $locked->trip;
                $ok = $locked->releaseTemporaryHold();
                $trip?->updateSeatAvailability();

                return $ok;
            });

            if ($ok) {
                $this->operationLogger->success($op, ['released' => true, 'seat_id' => $seatId]);
            } else {
                $this->operationLogger->cancel($op, 'hold قابل آزادسازی نبود', ['released' => false, 'seat_id' => $seatId]);
            }

            return $ok;
        } catch (\Throwable $e) {
            $this->operationLogger->fail($op, $e);
            throw $e;
        }
    }

    /**
     * Atomically claim seats for a booking. Must be called inside an outer DB transaction
     * that already created the booking, OR pass createBooking callback.
     *
     * @param  array<int>  $seatIds
     * @return array<int, TripSeat>
     */
    public function claimSeatsForBooking(array $seatIds, int $bookingId, int $agencyId, ?int $tripId = null): array
    {
        $op = $this->operationLogger->start('SeatInventoryService', 'claimSeatsForBooking', [
            'agency_id' => $agencyId,
            'entity_type' => 'booking',
            'entity_id' => $bookingId,
            'request_meta' => ['seat_ids' => $seatIds, 'trip_id' => $tripId, 'booking_id' => $bookingId],
        ]);

        try {
            $ids = collect($seatIds)->map(fn ($id) => (int) $id)->unique()->sort()->values()->all();

            if ($ids === []) {
                throw new InvalidArgumentException('هیچ صندلی‌ای برای رزرو ارسال نشده است.');
            }

            $lockedSeats = TripSeat::query()
                ->whereIn('id', $ids)
                ->when($tripId, fn ($q) => $q->where('trip_id', $tripId))
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            if ($lockedSeats->count() !== count($ids)) {
                throw new InvalidArgumentException('یک یا چند صندلی یافت نشد یا متعلق به این سفر نیست.');
            }

            $claimed = [];
            foreach ($ids as $seatId) {
                /** @var TripSeat $seat */
                $seat = $lockedSeats->get($seatId);
                if (! $seat->canBeBooked($agencyId) || ! $seat->book($bookingId, $agencyId)) {
                    throw new InvalidArgumentException("صندلی {$seat->seat_no} در دسترس نیست یا توسط دیگری گرفته شد.");
                }
                $claimed[] = $seat;
            }

            $claimed[0]->trip?->updateSeatAvailability();

            $this->operationLogger->success($op, [
                'booking_id' => $bookingId,
                'seat_ids' => $ids,
                'claimed_count' => count($claimed),
            ]);

            return $claimed;
        } catch (\Throwable $e) {
            $this->operationLogger->fail($op, $e, [
                'booking_id' => $bookingId,
                'seat_ids' => $seatIds,
            ]);
            throw $e;
        }
    }

    private function normalizeLegacyPendingHolds(): void
    {
        TripSeat::query()
            ->where('status', 'hold')
            ->whereNotNull('booking_id')
            ->whereNull('hold_expires_at')
            ->update(['status' => 'booked']);
    }
}

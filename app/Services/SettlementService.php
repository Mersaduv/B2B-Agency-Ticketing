<?php

namespace App\Services;

use App\Models\Booking;
use App\Models\SettlementRun;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class SettlementService
{
    public function __construct(private OperationLogger $operationLogger)
    {
    }

    public function preview(int $companyId, string $from, string $to): array
    {
        $query = $this->unsettledQuery($companyId, $from, $to);

        $gross = (float) (clone $query)->where('payment_status', 'completed')->whereIn('status', ['confirmed', 'completed'])->sum('final_amount');
        $commission = (float) (clone $query)->where('payment_status', 'completed')->whereIn('status', ['confirmed', 'completed'])->sum('agency_commission');
        $refunds = (float) (clone $query)->where('status', 'cancelled')->whereIn('payment_status', ['completed', 'refunded'])->sum('refund_amount');
        $tickets = (int) (clone $query)->where('payment_status', 'completed')->whereIn('status', ['confirmed', 'completed'])->count();
        $cancelledPaid = (int) (clone $query)->where('status', 'cancelled')->whereIn('payment_status', ['completed', 'refunded'])->count();

        return [
            'tickets' => $tickets,
            'cancelled_paid' => $cancelledPaid,
            'gross_amount' => $gross,
            'commission_amount' => $commission,
            'refund_amount' => $refunds,
            'net_amount' => round($gross - $commission - $refunds, 2),
        ];
    }

    public function close(int $companyId, string $from, string $to, ?string $notes = null): SettlementRun
    {
        return $this->operationLogger->run('SettlementService', 'close', function () use ($companyId, $from, $to, $notes) {
        return DB::transaction(function () use ($companyId, $from, $to, $notes) {
            // Collect then lock by primary key (avoids FOR UPDATE + whereHas edge cases)
            $bookingIds = $this->unsettledQuery($companyId, $from, $to)
                ->where(function ($q) {
                    $q->where(function ($paid) {
                        $paid->where('payment_status', 'completed')
                            ->whereIn('status', ['confirmed', 'completed']);
                    })->orWhere(function ($refunded) {
                        $refunded->where('status', 'cancelled')
                            ->whereIn('payment_status', ['completed', 'refunded'])
                            ->where('refund_amount', '>', 0);
                    });
                })
                ->orderBy('id')
                ->pluck('id');

            if ($bookingIds->isEmpty()) {
                throw new InvalidArgumentException('برای این بازه بلیت تسویه‌نشده‌ای وجود ندارد.');
            }

            $locked = Booking::query()
                ->whereIn('id', $bookingIds)
                ->whereNull('settlement_run_id')
                ->orderBy('id')
                ->lockForUpdate();

            $gross = (float) (clone $locked)->where('payment_status', 'completed')->whereIn('status', ['confirmed', 'completed'])->sum('final_amount');
            $commission = (float) (clone $locked)->where('payment_status', 'completed')->whereIn('status', ['confirmed', 'completed'])->sum('agency_commission');
            $refunds = (float) (clone $locked)->where('status', 'cancelled')->whereIn('payment_status', ['completed', 'refunded'])->sum('refund_amount');
            $tickets = (int) (clone $locked)->where('payment_status', 'completed')->whereIn('status', ['confirmed', 'completed'])->count();

            if ($tickets < 1 && $refunds <= 0) {
                throw new InvalidArgumentException('برای این بازه بلیت تسویه‌نشده‌ای وجود ندارد.');
            }

            $run = SettlementRun::create([
                'company_id' => $companyId,
                'period_from' => $from,
                'period_to' => $to,
                'tickets' => $tickets,
                'gross_amount' => $gross,
                'commission_amount' => $commission,
                'refund_amount' => $refunds,
                'net_amount' => round($gross - $commission - $refunds, 2),
                'status' => 'closed',
                'notes' => $notes,
                'closed_at' => now(),
                'created_by' => Auth::id(),
            ]);

            Booking::query()
                ->whereIn('id', $bookingIds)
                ->whereNull('settlement_run_id')
                ->update([
                    'settlement_run_id' => $run->id,
                    'financial_status' => 'settled',
                ]);

            return $run->fresh(['company']);
        });
        }, [
            'panel' => 'admin',
            'company_id' => $companyId,
            'entity_type' => 'settlement_run',
            'request_meta' => compact('companyId', 'from', 'to', 'notes'),
        ]);
    }

    public function approve(SettlementRun $run, ?int $userId = null): SettlementRun
    {
        return $this->operationLogger->run('SettlementService', 'approve', function () use ($run, $userId) {
            return DB::transaction(function () use ($run, $userId) {
                $locked = SettlementRun::query()->whereKey($run->id)->lockForUpdate()->firstOrFail();

                if (! in_array($locked->status, ['closed', 'pending_approval'], true)) {
                    throw new InvalidArgumentException('فقط دوره بسته‌شده قابل تأیید است.');
                }

                $locked->update([
                    'status' => 'approved',
                    'approved_at' => now(),
                    'approved_by' => $userId ?? Auth::id(),
                ]);

                return $locked->fresh();
            });
        }, [
            'panel' => 'admin',
            'company_id' => $run->company_id,
            'entity_type' => 'settlement_run',
            'entity_id' => $run->id,
            'user_id' => $userId,
            'request_meta' => ['settlement_run_id' => $run->id],
        ]);
    }

    public function markPaid(SettlementRun $run, ?string $reference = null, ?int $userId = null): SettlementRun
    {
        return $this->operationLogger->run('SettlementService', 'markPaid', function () use ($run, $reference, $userId) {
            return DB::transaction(function () use ($run, $reference, $userId) {
                $locked = SettlementRun::query()->whereKey($run->id)->lockForUpdate()->firstOrFail();

                if ($locked->status !== 'approved') {
                    throw new InvalidArgumentException('فقط دوره تأییدشده قابل ثبت پرداخت است.');
                }

                $locked->update([
                    'status' => 'paid',
                    'paid_at' => now(),
                    'paid_by' => $userId ?? Auth::id(),
                    'paid_reference' => $reference,
                ]);

                return $locked->fresh();
            });
        }, [
            'panel' => 'admin',
            'company_id' => $run->company_id,
            'entity_type' => 'settlement_run',
            'entity_id' => $run->id,
            'user_id' => $userId,
            'request_meta' => ['settlement_run_id' => $run->id, 'reference' => $reference],
            'side_effects' => ['net_amount' => (float) $run->net_amount, 'paid_reference' => $reference],
        ]);
    }

    public function runBookings(SettlementRun $run, int $perPage = 50)
    {
        return Booking::query()
            ->with(['agency:id,name', 'trip.route.originCity', 'trip.route.destinationCity'])
            ->where('settlement_run_id', $run->id)
            ->orderBy('booking_date')
            ->paginate($perPage)
            ->withQueryString();
    }

    /**
     * Bookings that would be locked if this period were closed now.
     */
    public function previewBookings(int $companyId, string $from, string $to, int $perPage = 100)
    {
        return $this->unsettledQuery($companyId, $from, $to)
            ->with(['agency:id,name', 'trip.route.originCity', 'trip.route.destinationCity'])
            ->where(function ($q) {
                $q->where(function ($paid) {
                    $paid->where('payment_status', 'completed')
                        ->whereIn('status', ['confirmed', 'completed']);
                })->orWhere(function ($refunded) {
                    $refunded->where('status', 'cancelled')
                        ->whereIn('payment_status', ['completed', 'refunded'])
                        ->where('refund_amount', '>', 0);
                });
            })
            ->orderBy('booking_date')
            ->orderBy('id')
            ->paginate($perPage)
            ->withQueryString();
    }

    private function unsettledQuery(int $companyId, string $from, string $to)
    {
        return Booking::query()
            ->where(function ($q) use ($companyId) {
                $q->where('operator_id', $companyId)
                    ->orWhereHas('trip', fn ($trip) => $trip->where('company_id', $companyId));
            })
            ->whereNull('settlement_run_id')
            ->whereDate('booking_date', '>=', $from)
            ->whereDate('booking_date', '<=', $to);
    }
}

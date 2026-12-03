<?php

namespace App\Services;

use App\Models\Agency;
use App\Models\Booking;
use App\Models\ReconciliationCase;
use App\Models\ReconciliationEvent;
use App\Models\User;
use App\Models\WalletTransaction;
use App\Support\FinanceMetrics;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Exception;

class ReconciliationService
{
    public function __construct(
        private WalletService $walletService,
        private OperationLogger $operationLogger
    ) {}

    /**
     * Full diagnostic package for one agency.
     */
    public function diagnose(Agency $agency): array
    {
        $metrics = FinanceMetrics::walletReconciliation($agency);
        $sales = $metrics['sales_wallet_match'] ?? [];

        $unlinkedBookings = Booking::query()
            ->where('agency_id', $agency->id)
            ->whereNull('wallet_transaction_id')
            ->where('payment_status', 'completed')
            ->whereIn('status', ['confirmed', 'completed'])
            ->orderByDesc('id')
            ->limit(50)
            ->get(['id', 'pnr', 'pnr_code', 'final_amount', 'booking_date', 'status', 'payment_status'])
            ->map(fn (Booking $b) => [
                'id' => $b->id,
                'pnr' => $b->pnr_code ?: $b->pnr,
                'amount' => (float) $b->final_amount,
                'booking_date' => optional($b->booking_date)->toDateString(),
                'status' => $b->status,
            ])
            ->values()
            ->all();

        $missingRefundCredits = Booking::query()
            ->where('agency_id', $agency->id)
            ->where('status', 'cancelled')
            ->where('refund_amount', '>', 0)
            ->where(function ($q) {
                $q->whereNull('wallet_transaction_id')
                    ->orWhere('payment_status', '!=', 'refunded');
            })
            ->orderByDesc('id')
            ->limit(50)
            ->get(['id', 'pnr', 'pnr_code', 'refund_amount', 'final_amount', 'payment_status'])
            ->map(fn (Booking $b) => [
                'id' => $b->id,
                'pnr' => $b->pnr_code ?: $b->pnr,
                'refund_amount' => (float) $b->refund_amount,
                'payment_status' => $b->payment_status,
            ])
            ->values()
            ->all();

        $recentTxns = WalletTransaction::query()
            ->where('agency_id', $agency->id)
            ->where('status', 'completed')
            ->orderByDesc('id')
            ->limit(25)
            ->get(['id', 'type', 'amount', 'balance_after', 'description', 'metadata', 'created_at'])
            ->map(fn (WalletTransaction $t) => [
                'id' => $t->id,
                'type' => $t->type,
                'amount' => (float) $t->amount,
                'balance_after' => (float) $t->balance_after,
                'description' => $t->description,
                'is_adjustment' => (bool) data_get($t->metadata, 'adjustment'),
                'created_at' => optional($t->created_at)?->toDateTimeString(),
            ])
            ->values()
            ->all();

        $exceptions = $this->buildExceptions($metrics, $unlinkedBookings, $missingRefundCredits);
        $primary = $exceptions[0] ?? null;

        return [
            'metrics' => $metrics,
            'exceptions' => $exceptions,
            'primary_gap_type' => $primary['code'] ?? null,
            'suggested_action' => $primary['suggested_action'] ?? null,
            'severity' => $primary['severity'] ?? 'low',
            'unlinked_bookings' => $unlinkedBookings,
            'missing_refund_credits' => $missingRefundCredits,
            'recent_transactions' => $recentTxns,
            'actions_available' => $this->availableActions($metrics, $exceptions),
        ];
    }

    public function summarizeAgency(Agency $agency): array
    {
        $rows = $this->summarizeAgenciesBatch([$agency]);

        return $rows[0] ?? [
            'id' => $agency->id,
            'name' => $agency->name,
            'wallet_balance' => (float) $agency->wallet_balance,
            'calculated' => 0,
            'wallet_gap' => (float) $agency->wallet_balance,
            'sales_debit_gap' => 0,
            'refund_gap' => 0,
            'paid_tickets' => 0,
            'commission_earned' => 0,
            'refunds' => 0,
            'linked_payments' => 0,
            'pending_amount' => 0,
            'open_holds' => 0,
            'matched' => false,
            'primary_gap_type' => null,
            'severity' => 'critical',
            'suggested_action' => null,
            'case' => null,
        ];
    }

    /**
     * Lightweight list summaries for many agencies (few GROUP BY queries).
     *
     * @param  array<int, Agency>|iterable<Agency>  $agencies
     * @return array<int, array>
     */
    public function summarizeAgenciesBatch(iterable $agencies): array
    {
        $agencies = collect($agencies)->values();
        if ($agencies->isEmpty()) {
            return [];
        }

        $ids = $agencies->pluck('id')->map(fn ($id) => (int) $id)->all();
        $balances = $agencies->mapWithKeys(fn (Agency $a) => [$a->id => (float) $a->wallet_balance])->all();
        $metricsById = FinanceMetrics::walletReconciliationBatch($ids, $balances);

        $openCases = ReconciliationCase::query()
            ->whereIn('agency_id', $ids)
            ->whereIn('status', ['open', 'investigating'])
            ->orderByDesc('id')
            ->get(['id', 'agency_id', 'status', 'severity', 'assigned_to'])
            ->unique('agency_id')
            ->keyBy('agency_id');

        return $agencies->map(function (Agency $agency) use ($metricsById, $openCases) {
            $metrics = $metricsById[$agency->id] ?? FinanceMetrics::walletReconciliation($agency);
            $sales = $metrics['sales_wallet_match'] ?? [];
            $openCase = $openCases->get($agency->id);

            $walletGap = (float) $metrics['wallet_gap'];
            $debitGap = (float) ($sales['debit_gap'] ?? 0);
            $refundGap = (float) ($sales['refund_gap'] ?? 0);
            $hasGap = abs($walletGap) >= 0.01 || abs($debitGap) >= 0.01 || abs($refundGap) >= 0.01;

            $exceptions = $this->buildExceptions($metrics, [], []);
            $primary = $exceptions[0] ?? null;

            return [
                'id' => $agency->id,
                'name' => $agency->name,
                'wallet_balance' => $metrics['wallet_balance'],
                'calculated' => $metrics['ledger_balance'],
                'wallet_gap' => $walletGap,
                'sales_debit_gap' => $debitGap,
                'refund_gap' => $refundGap,
                'paid_tickets' => $metrics['paid_tickets'],
                'commission_earned' => $metrics['commission_earned'],
                'refunds' => $metrics['refunds'],
                'linked_payments' => $metrics['linked_payments'],
                'pending_amount' => $metrics['pending_amount'],
                'open_holds' => $metrics['open_holds'],
                'matched' => ! $hasGap,
                'primary_gap_type' => $primary['code'] ?? null,
                'severity' => $hasGap ? ($primary['severity'] ?? 'medium') : 'low',
                'suggested_action' => $primary['suggested_action'] ?? null,
                'case' => $openCase ? [
                    'id' => $openCase->id,
                    'status' => $openCase->status,
                    'severity' => $openCase->severity,
                    'assigned_to' => $openCase->assigned_to,
                ] : null,
            ];
        })->values()->all();
    }

    public function openOrRefreshCase(Agency $agency, ?User $actor = null, ?string $notes = null): ReconciliationCase
    {
        $diagnosis = $this->diagnose($agency);
        $metrics = $diagnosis['metrics'];
        $sales = $metrics['sales_wallet_match'] ?? [];

        $case = ReconciliationCase::query()
            ->where('agency_id', $agency->id)
            ->whereIn('status', ['open', 'investigating'])
            ->latest('id')
            ->first();

        $payload = [
            'primary_gap_type' => $diagnosis['primary_gap_type'],
            'wallet_gap' => $metrics['wallet_gap'],
            'sales_debit_gap' => $sales['debit_gap'] ?? 0,
            'refund_gap' => $sales['refund_gap'] ?? 0,
            'severity' => $diagnosis['severity'],
            'suggested_action' => $diagnosis['suggested_action'],
            'snapshot' => [
                'metrics' => $metrics,
                'exceptions' => $diagnosis['exceptions'],
            ],
            'notes' => $notes ?: ($case?->notes),
        ];

        if ($case) {
            $case->update($payload);
            $this->logEvent($case, $actor, 'detected', 'تشخیص مجدد اختلاف حساب', [
                'wallet_gap' => $metrics['wallet_gap'],
                'primary_gap_type' => $diagnosis['primary_gap_type'],
            ]);

            return $case->fresh(['assignee', 'opener', 'events.actor']);
        }

        $case = ReconciliationCase::create(array_merge($payload, [
            'agency_id' => $agency->id,
            'status' => 'open',
            'opened_by' => $actor?->id,
            'opened_at' => now(),
        ]));

        $this->logEvent($case, $actor, 'opened', 'پرونده تطبیق باز شد', [
            'wallet_gap' => $metrics['wallet_gap'],
            'primary_gap_type' => $diagnosis['primary_gap_type'],
        ]);

        return $case->fresh(['assignee', 'opener', 'events.actor']);
    }

    public function updateCaseStatus(ReconciliationCase $case, string $status, ?User $actor = null, ?string $message = null): ReconciliationCase
    {
        if (! in_array($status, ReconciliationCase::STATUSES, true)) {
            throw new Exception('وضعیت پرونده نامعتبر است.');
        }

        $from = $case->status;
        $case->update([
            'status' => $status,
            'resolved_at' => in_array($status, ['resolved', 'written_off'], true) ? now() : null,
            'resolved_by' => in_array($status, ['resolved', 'written_off'], true) ? $actor?->id : $case->resolved_by,
        ]);

        $this->logEvent($case, $actor, 'status_changed', $message ?: "وضعیت از {$from} به {$status} تغییر کرد", [
            'from' => $from,
            'to' => $status,
        ]);

        return $case->fresh();
    }

    public function assignCase(ReconciliationCase $case, ?int $userId, ?User $actor = null): ReconciliationCase
    {
        $assignee = $userId ? User::find($userId) : null;

        $case->update(['assigned_to' => $userId]);
        if ($userId && $case->status === 'open') {
            $case->update(['status' => 'investigating']);
        }

        $message = $assignee
            ? "پرونده به «{$assignee->name}» اختصاص یافت"
            : 'اختصاص مسئول برداشته شد';

        $this->logEvent($case, $actor, 'assigned', $message, [
            'assigned_to' => $userId,
            'assignee_name' => $assignee?->name,
        ]);

        return $case->fresh(['assignee']);
    }

    public function addComment(ReconciliationCase $case, string $message, ?User $actor = null): ReconciliationEvent
    {
        return $this->logEvent($case, $actor, 'commented', $message);
    }

    /**
     * Trust ledger: set wallet_balance = ledger.
     */
    public function rebuildFromLedger(Agency $agency, ?User $actor = null, ?string $reason = null): array
    {
        return $this->operationLogger->run('ReconciliationService', 'rebuildFromLedger', function () use ($agency, $actor, $reason) {
        return DB::transaction(function () use ($agency, $actor, $reason) {
            $agency = Agency::lockForUpdate()->findOrFail($agency->id);
            $before = $this->diagnose($agency);
            $ledger = (float) $before['metrics']['ledger_balance'];
            $oldBalance = (float) $agency->wallet_balance;

            if (abs($oldBalance - $ledger) < 0.01) {
                throw new Exception('موجودی هم‌اکنون با لجر برابر است.');
            }

            $agency->update(['wallet_balance' => $ledger]);

            $case = $this->openOrRefreshCase($agency->fresh(), $actor, $reason);
            $this->logEvent($case, $actor, 'action_applied', 'موجودی از روی لجر بازسازی شد (Rebuild)', [
                'action' => 'rebuild_from_ledger',
                'balance_before' => $oldBalance,
                'balance_after' => $ledger,
                'reason' => $reason,
            ]);

            $case->update([
                'resolved_action' => 'rebuild_from_ledger',
                'status' => 'resolved',
                'resolved_at' => now(),
                'resolved_by' => $actor?->id,
                'wallet_gap' => 0,
            ]);

            $this->logEvent($case, $actor, 'closed', 'پرونده پس از Rebuild بسته شد');

            return [
                'balance_before' => $oldBalance,
                'balance_after' => $ledger,
                'case_id' => $case->id,
                '_side_effects' => [
                    'balance_before' => $oldBalance,
                    'balance_after' => $ledger,
                    'case_id' => $case->id,
                ],
            ];
        });
        }, [
            'panel' => 'admin',
            'agency_id' => $agency->id,
            'entity_type' => 'agency',
            'entity_id' => $agency->id,
            'user_id' => $actor?->id,
            'request_meta' => ['reason' => $reason],
        ]);
    }

    /**
     * Trust wallet balance: post adjusting credit/debit so ledger catches up.
     */
    public function postAdjustment(Agency $agency, string $reason, ?User $actor = null, ?Request $request = null): array
    {
        $reason = trim($reason);
        if (mb_strlen($reason) < 8) {
            throw new Exception('دلیل اصلاحی حداقل ۸ کاراکتر الزامی است.');
        }

        return $this->operationLogger->run('ReconciliationService', 'postAdjustment', function () use ($agency, $reason, $actor, $request) {
        return DB::transaction(function () use ($agency, $reason, $actor, $request) {
            $agency = Agency::lockForUpdate()->findOrFail($agency->id);
            $before = $this->diagnose($agency);
            $gap = (float) $before['metrics']['wallet_gap'];

            if (abs($gap) < 0.01) {
                throw new Exception('اختلافی برای Adjustment وجود ندارد.');
            }

            // gap = balance - ledger
            // positive => ledger too low => Credit then keep original balance
            // negative => ledger too high => Debit (with temp top-up so validation passes)
            $type = $gap > 0 ? 'credit' : 'debit';
            $amount = abs($gap);
            $targetBalance = (float) $before['metrics']['wallet_balance'];

            $meta = [
                'adjustment' => true,
                'reason' => $reason,
                'actor_id' => $actor?->id,
                'gap_before' => $gap,
            ];

            if ($type === 'debit') {
                // Ensure debit can run without "insufficient balance", then land on target.
                $agency->update(['wallet_balance' => $targetBalance + $amount]);
            }

            $txn = $type === 'credit'
                ? $this->walletService->credit($agency->fresh(), $amount, 'Adjustment: '.$reason, $meta, $request)
                : $this->walletService->debit($agency->fresh(), $amount, 'Adjustment: '.$reason, $meta, $request);

            $agency->refresh();
            if (abs((float) $agency->wallet_balance - $targetBalance) >= 0.01) {
                $agency->update(['wallet_balance' => $targetBalance]);
                $txn->update(['balance_after' => $targetBalance]);
            }

            $case = $this->openOrRefreshCase($agency->fresh(), $actor, $reason);
            $this->logEvent($case, $actor, 'action_applied', "Adjustment {$type} به مبلغ {$amount}", [
                'action' => 'adjustment',
                'type' => $type,
                'amount' => $amount,
                'transaction_id' => $txn->id,
                'reason' => $reason,
            ]);

            $after = FinanceMetrics::walletReconciliation($agency->fresh());
            $stillOpen = abs((float) $after['wallet_gap']) >= 0.01;

            $case->update([
                'resolved_action' => 'adjustment',
                'status' => $stillOpen ? 'investigating' : 'resolved',
                'resolved_at' => $stillOpen ? null : now(),
                'resolved_by' => $stillOpen ? null : $actor?->id,
                'wallet_gap' => $after['wallet_gap'],
            ]);

            if (! $stillOpen) {
                $this->logEvent($case, $actor, 'closed', 'پرونده پس از Adjustment بسته شد');
            }

            return [
                'type' => $type,
                'amount' => $amount,
                'transaction_id' => $txn->id,
                'wallet_gap_after' => $after['wallet_gap'],
                'case_id' => $case->id,
                '_side_effects' => [
                    'type' => $type,
                    'amount' => $amount,
                    'transaction_id' => $txn->id,
                    'wallet_gap_after' => $after['wallet_gap'],
                ],
            ];
        });
        }, [
            'panel' => 'admin',
            'agency_id' => $agency->id,
            'entity_type' => 'agency',
            'entity_id' => $agency->id,
            'user_id' => $actor?->id,
            'request_meta' => ['reason' => $reason],
        ]);
    }

    public function writeOff(Agency $agency, string $reason, ?User $actor = null): ReconciliationCase
    {
        $reason = trim($reason);
        if (mb_strlen($reason) < 8) {
            throw new Exception('دلیل بستن/نوشتن‌آف حداقل ۸ کاراکتر الزامی است.');
        }

        return $this->operationLogger->run('ReconciliationService', 'writeOff', function () use ($agency, $reason, $actor) {
        $case = $this->openOrRefreshCase($agency, $actor, $reason);
        $case->update([
            'status' => 'written_off',
            'resolved_action' => 'write_off',
            'resolved_at' => now(),
            'resolved_by' => $actor?->id,
            'notes' => trim(($case->notes ? $case->notes."\n" : '').$reason),
        ]);

        $this->logEvent($case, $actor, 'closed', 'پرونده با Write-off بسته شد', [
            'action' => 'write_off',
            'reason' => $reason,
            'wallet_gap' => $case->wallet_gap,
        ]);

        return $case->fresh();
        }, [
            'panel' => 'admin',
            'agency_id' => $agency->id,
            'entity_type' => 'agency',
            'entity_id' => $agency->id,
            'user_id' => $actor?->id,
            'request_meta' => ['reason' => $reason],
        ]);
    }

    private function buildExceptions(array $metrics, array $unlinked, array $missingRefunds): array
    {
        $exceptions = [];
        $walletGap = (float) ($metrics['wallet_gap'] ?? 0);
        $sales = $metrics['sales_wallet_match'] ?? [];
        $debitGap = (float) ($sales['debit_gap'] ?? 0);
        $refundGap = (float) ($sales['refund_gap'] ?? 0);

        if (abs($walletGap) >= 0.01) {
            $exceptions[] = [
                'code' => 'BALANCE_LEDGER',
                'title' => 'موجودی ≠ لجر',
                'severity' => abs($walletGap) >= 100000 ? 'critical' : 'high',
                'amount' => $walletGap,
                'message' => $walletGap > 0
                    ? 'موجودی کیف از لجر بیشتر است (احتمال آپدیت دستی موجودی یا تراکنش ناقص).'
                    : 'موجودی کیف از لجر کمتر است (احتمال کم‌کردن دستی موجودی یا Credit گم‌شده).',
                'suggested_action' => $walletGap > 0 ? 'rebuild_or_adjust' : 'rebuild_or_adjust',
            ];
        }

        if (abs($debitGap) >= 0.01 || count($unlinked) > 0) {
            $exceptions[] = [
                'code' => 'SALES_DEBIT',
                'title' => 'فروش ≠ Debit بلیت',
                'severity' => 'critical',
                'amount' => $debitGap,
                'message' => 'مبلغ بلیت‌های پرداخت‌شده با Debitهای کیف هم‌خوان نیست یا پرداخت لینک ندارد.',
                'suggested_action' => 'investigate_unlinked',
                'count' => count($unlinked),
            ];
        }

        if (abs($refundGap) >= 0.01 || count($missingRefunds) > 0) {
            $exceptions[] = [
                'code' => 'REFUND_CREDIT',
                'title' => 'استرداد ≠ Credit برگشت',
                'severity' => 'high',
                'amount' => $refundGap,
                'message' => 'مبالغ استرداد ثبت‌شده با Creditهای کیف هم‌خوان نیست.',
                'suggested_action' => 'investigate_refunds',
                'count' => count($missingRefunds),
            ];
        }

        usort($exceptions, function ($a, $b) {
            $rank = ['critical' => 0, 'high' => 1, 'medium' => 2, 'low' => 3];

            return ($rank[$a['severity']] ?? 9) <=> ($rank[$b['severity']] ?? 9);
        });

        return $exceptions;
    }

    private function availableActions(array $metrics, array $exceptions): array
    {
        $walletGap = abs((float) ($metrics['wallet_gap'] ?? 0));
        $hasBalanceGap = $walletGap >= 0.01;
        $codes = collect($exceptions)->pluck('code')->all();

        return [
            [
                'key' => 'open_case',
                'label' => 'باز کردن / به‌روزرسانی پرونده',
                'enabled' => true,
            ],
            [
                'key' => 'rebuild_from_ledger',
                'label' => 'Rebuild موجودی از لجر',
                'enabled' => $hasBalanceGap,
                'hint' => 'لجر را منبع حقیقت می‌گیرد و wallet_balance را برابر لجر می‌کند.',
            ],
            [
                'key' => 'adjustment',
                'label' => 'ثبت Adjustment Entry',
                'enabled' => $hasBalanceGap,
                'hint' => 'موجودی فعلی را درست فرض می‌کند و با Credit/Debit اصلاحی لجر را هم‌تراز می‌کند.',
            ],
            [
                'key' => 'write_off',
                'label' => 'Write-off / بستن با یادداشت',
                'enabled' => true,
                'hint' => 'بدون تغییر عدد، پرونده را با دلیل می‌بندد.',
            ],
            [
                'key' => 'investigate_sales',
                'label' => 'بررسی فروش unlink',
                'enabled' => in_array('SALES_DEBIT', $codes, true),
            ],
        ];
    }

    private function logEvent(
        ReconciliationCase $case,
        ?User $actor,
        string $type,
        ?string $message = null,
        array $payload = []
    ): ReconciliationEvent {
        return ReconciliationEvent::create([
            'reconciliation_case_id' => $case->id,
            'actor_id' => $actor?->id,
            'event_type' => $type,
            'message' => $message,
            'payload' => $payload ?: null,
        ]);
    }
}

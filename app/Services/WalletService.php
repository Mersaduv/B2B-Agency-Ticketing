<?php

namespace App\Services;

use App\Models\Agency;
use App\Models\WalletTransaction;
use App\Models\WalletSecurityLog;
use App\Models\WalletLimit;
use App\Models\WalletFraudDetectionRule;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Http\Request;
use Exception;

class WalletService
{
    private SecurityService $securityService;
    private FraudDetectionService $fraudDetectionService;
    private OperationLogger $operationLogger;

    public function __construct(
        SecurityService $securityService,
        FraudDetectionService $fraudDetectionService,
        OperationLogger $operationLogger
    ) {
        $this->securityService = $securityService;
        $this->fraudDetectionService = $fraudDetectionService;
        $this->operationLogger = $operationLogger;
    }

    /**
     * Get current wallet balance for an agency
     */
    public function getBalance(Agency $agency): float
    {
        return (float) $agency->wallet_balance;
    }

    /**
     * Credit wallet with amount
     */
    public function credit(Agency $agency, float $amount, string $description, array $metadata = [], Request $request = null): WalletTransaction
    {
        return $this->processTransaction($agency, 'credit', $amount, $description, $metadata, $request);
    }

    /**
     * Debit wallet with amount
     */
    public function debit(Agency $agency, float $amount, string $description, array $metadata = [], Request $request = null): WalletTransaction
    {
        return $this->processTransaction($agency, 'debit', $amount, $description, $metadata, $request);
    }

    /**
     * Process wallet transaction with full security validation
     */
    private function processTransaction(
        Agency $agency,
        string $type,
        float $amount,
        string $description,
        array $metadata = [],
        Request $request = null
    ): WalletTransaction {
        $op = $this->operationLogger->start('WalletService', $type, [
            'agency_id' => $agency->id,
            'entity_type' => 'agency',
            'entity_id' => $agency->id,
            'request_meta' => [
                'amount' => $amount,
                'description' => $description,
                'booking_id' => $metadata['booking_id'] ?? null,
                'topup_request_id' => $metadata['topup_request_id'] ?? null,
            ],
        ]);

        try {
            // Validate amount
            if ($amount <= 0) {
                throw new Exception('مبلغ تراکنش باید بزرگتر از صفر باشد');
            }

            $reference = $this->resolveReference($type, $metadata);

            // Security validation
            $securityData = $this->securityService->collectSecurityData($request);
            $fraudCheck = $this->fraudDetectionService->checkTransaction($agency, $type, $amount, $securityData);

            $transaction = DB::transaction(function () use ($agency, $type, $amount, $description, $metadata, $securityData, $fraudCheck, $reference) {
                // Lock agency record for update
                $agency = Agency::lockForUpdate()->find($agency->id);

                // Idempotent replay: same financial reference never posts twice
                if ($reference) {
                    $existing = WalletTransaction::query()
                        ->where('agency_id', $agency->id)
                        ->where('reference', $reference)
                        ->where('status', 'completed')
                        ->lockForUpdate()
                        ->first();

                    if ($existing) {
                        return $existing;
                    }
                }

                // Debit limits checked inside lock to avoid TOCTOU
                if ($type === 'debit') {
                    $this->validateDebitLimits($agency, $amount);
                }

                $currentBalance = (float) $agency->wallet_balance;
                $newBalance = $type === 'credit'
                    ? $currentBalance + $amount
                    : $currentBalance - $amount;

                // Validate sufficient balance for debit
                if ($type === 'debit' && $newBalance < 0) {
                    throw new Exception('موجودی کیف پول برای انجام این عملیات کافی نیست');
                }

                // Create transaction record
                $transaction = WalletTransaction::create([
                    'agency_id' => $agency->id,
                    'type' => $type,
                    'amount' => $amount,
                    'balance_after' => $newBalance,
                    'description' => $description,
                    'reference' => $reference,
                    'ip_address' => $securityData['ip_address'],
                    'user_agent' => $securityData['user_agent'],
                    'security_metadata' => $securityData,
                    'metadata' => $metadata,
                    'status' => 'pending',
                ]);

                // Generate transaction hash
                $transaction->generateTransactionHash();

                // Update agency balance
                $agency->update(['wallet_balance' => $newBalance]);

                // Mark transaction as completed
                $transaction->markAsCompleted();

                // Log security event
                $this->logSecurityEvent($agency, 'transaction_completed', 'wallet_transaction', $transaction->id, $securityData, [
                    'transaction_type' => $type,
                    'amount' => $amount,
                    'balance_before' => $currentBalance,
                    'balance_after' => $newBalance,
                    'risk_score' => $fraudCheck['risk_score'],
                    'reference' => $reference,
                ]);

                return $transaction;
            });

            $this->operationLogger->success($op, [
                'wallet_transaction_id' => $transaction->id,
                'agency_id' => $agency->id,
                'type' => $type,
                'amount' => $amount,
                'balance_after' => (float) $transaction->balance_after,
                'booking_id' => $metadata['booking_id'] ?? null,
            ], [
                'entity_type' => 'wallet_transaction',
                'entity_id' => $transaction->id,
            ]);

            return $transaction;
        } catch (\Throwable $e) {
            $this->operationLogger->fail($op, $e, [
                'agency_id' => $agency->id,
                'type' => $type,
                'amount' => $amount,
            ]);
            throw $e;
        }
    }

    /**
     * Stable financial reference for idempotent wallet writes.
     */
    private function resolveReference(string $type, array $metadata): ?string
    {
        if (! empty($metadata['reference']) && is_string($metadata['reference'])) {
            return $metadata['reference'];
        }

        if (! empty($metadata['booking_id'])) {
            if (! empty($metadata['refund'])) {
                return 'booking_refund:'.$metadata['booking_id'];
            }
            if ($type === 'debit') {
                return 'booking_debit:'.$metadata['booking_id'];
            }
        }

        if (! empty($metadata['topup_request_id']) && $type === 'credit') {
            return 'topup_credit:'.$metadata['topup_request_id'];
        }

        if (! empty($metadata['adjustment'])) {
            return 'adjustment:'.$metadata['agency_id'].':'.md5(json_encode($metadata).microtime(true));
        }

        return null;
    }

    /**
     * Validate debit limits
     */
    private function validateDebitLimits(Agency $agency, float $amount): void
    {
        // Check daily debit limit
        $dailyLimit = WalletLimit::getCurrentLimit($agency->id, 'daily_debit');
        if ($dailyLimit && !$dailyLimit->canProcessAmount($amount)) {
            throw new Exception('سقف برداشت روزانه شما تکمیل شده است');
        }

        // Check monthly debit limit
        $monthlyLimit = WalletLimit::getCurrentLimit($agency->id, 'monthly_debit');
        if ($monthlyLimit && !$monthlyLimit->canProcessAmount($amount)) {
            throw new Exception('سقف برداشت ماهانه شما تکمیل شده است');
        }
    }

    /**
     * Reverse a transaction
     */
    public function reverseTransaction(WalletTransaction $transaction, string $reason = null, Request $request = null): WalletTransaction
    {
        $op = $this->operationLogger->start('WalletService', 'reverseTransaction', [
            'agency_id' => $transaction->agency_id,
            'entity_type' => 'wallet_transaction',
            'entity_id' => $transaction->id,
            'request_meta' => [
                'original_transaction_id' => $transaction->id,
                'amount' => (float) $transaction->amount,
                'reason' => $reason,
            ],
        ]);

        try {
            if (!$transaction->isCompleted()) {
                throw new Exception('تنها تراکنش‌های تکمیل شده قابل بازگشت هستند');
            }

            $securityData = $this->securityService->collectSecurityData($request);

            $reversalTransaction = DB::transaction(function () use ($transaction, $reason, $securityData) {
                // Create reversal transaction
                $reversalTransaction = $transaction->reverse($reason);

                // Update agency balance
                $agency = Agency::lockForUpdate()->find($transaction->agency_id);
                $currentBalance = (float) $agency->wallet_balance;
                $reversalAmount = $transaction->isCredit() ? -$transaction->amount : $transaction->amount;
                $newBalance = $currentBalance + $reversalAmount;

                $agency->update(['wallet_balance' => $newBalance]);

                // Update reversal transaction balance
                $reversalTransaction->update(['balance_after' => $newBalance]);
                $reversalTransaction->markAsCompleted();

                // Log security event
                $this->logSecurityEvent($agency, 'transaction_reversed', 'wallet_transaction', $reversalTransaction->id, $securityData, [
                    'original_transaction_id' => $transaction->id,
                    'reversal_reason' => $reason,
                    'reversal_amount' => $reversalAmount,
                ]);

                return $reversalTransaction;
            });

            $this->operationLogger->success($op, [
                'original_transaction_id' => $transaction->id,
                'reversal_transaction_id' => $reversalTransaction->id,
                'agency_id' => $transaction->agency_id,
                'amount' => (float) $transaction->amount,
            ], [
                'entity_type' => 'wallet_transaction',
                'entity_id' => $reversalTransaction->id,
            ]);

            return $reversalTransaction;
        } catch (\Throwable $e) {
            $this->operationLogger->fail($op, $e, [
                'original_transaction_id' => $transaction->id,
            ]);
            throw $e;
        }
    }

    /**
     * Get transaction history with security filtering
     */
    public function getTransactionHistory(Agency $agency, int $limit = 50, int $offset = 0): array
    {
        $transactions = WalletTransaction::where('agency_id', $agency->id)
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->offset($offset)
            ->get();

        return $transactions->map(function ($transaction) {
            return [
                'id' => $transaction->id,
                'type' => $transaction->type,
                'amount' => $transaction->amount,
                'balance_after' => $transaction->balance_after,
                'description' => $transaction->description,
                'status' => $transaction->status,
                'created_at' => $transaction->created_at,
                'security_flags' => $transaction->getSecurityFlags(),
            ];
        })->toArray();
    }

    /**
     * Get wallet statistics
     */
    public function getWalletStats(Agency $agency): array
    {
        $stats = DB::table('wallet_transactions')
            ->where('agency_id', $agency->id)
            ->where('status', 'completed')
            ->selectRaw('
                COUNT(*) as total_transactions,
                SUM(CASE WHEN type = "credit" THEN amount ELSE 0 END) as total_credits,
                SUM(CASE WHEN type = "debit" THEN amount ELSE 0 END) as total_debits,
                AVG(CASE WHEN type = "credit" THEN amount ELSE NULL END) as avg_credit,
                AVG(CASE WHEN type = "debit" THEN amount ELSE NULL END) as avg_debit
            ')
            ->first();

        return [
            'current_balance' => $this->getBalance($agency),
            'total_transactions' => $stats->total_transactions,
            'total_credits' => (float) $stats->total_credits,
            'total_debits' => (float) $stats->total_debits,
            'avg_credit' => (float) $stats->avg_credit,
            'avg_debit' => (float) $stats->avg_debit,
        ];
    }

    /**
     * Log security event
     */
    private function logSecurityEvent(Agency $agency, string $action, string $entityType, int $entityId, array $securityData, array $additionalData = []): void
    {
        WalletSecurityLog::create([
            'agency_id' => $agency->id,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'ip_address' => $securityData['ip_address'],
            'user_agent' => $securityData['user_agent'],
            'request_data' => is_array($securityData) ? $securityData : [],
            'response_data' => is_array($additionalData) ? $additionalData : [],
            'risk_score' => $additionalData['risk_score'] ?? 0,
            'security_flags' => isset($additionalData['security_flags']) && is_array($additionalData['security_flags']) ? $additionalData['security_flags'] : [],
        ]);
    }
}

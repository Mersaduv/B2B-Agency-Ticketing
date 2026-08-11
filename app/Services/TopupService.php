<?php

namespace App\Services;

use App\Models\Agency;
use App\Models\TopupRequest;
use App\Models\WalletTransaction;
use App\Models\WalletApprovalWorkflow;
use App\Models\WalletLimit;
use App\Models\WalletSecurityLog;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Http\Request;
use Exception;

class TopupService
{
    private SecurityService $securityService;
    private FraudDetectionService $fraudDetectionService;
    private WalletService $walletService;
    private NotificationService $notificationService;

    public function __construct(
        SecurityService $securityService,
        FraudDetectionService $fraudDetectionService,
        WalletService $walletService,
        NotificationService $notificationService
    ) {
        $this->securityService = $securityService;
        $this->fraudDetectionService = $fraudDetectionService;
        $this->walletService = $walletService;
        $this->notificationService = $notificationService;
    }

    /**
     * Create a new topup request with security validation
     */
    public function createTopupRequest(Agency $agency, float $amount, string $notes = null, Request $request = null, string $priority = 'normal'): TopupRequest
    {
        // Validate amount (min 1 AFN, no upper limit per requirements)
        if ($amount < 1) {
            throw new Exception('Minimum topup amount is 1 AFN');
        }

        // Security validation
        $securityData = $this->securityService->collectSecurityData($request);
        $fraudCheck = $this->fraudDetectionService->checkTopupRequest($agency, $amount, $securityData);

        // Check limits
        $this->validateTopupLimits($agency, $amount);

        // Determine approval workflow
        $workflow = WalletApprovalWorkflow::getWorkflowForAmount($amount);
        if (!$workflow) {
            throw new Exception('No approval workflow found for this amount');
        }

        return DB::transaction(function () use ($agency, $amount, $notes, $securityData, $fraudCheck, $workflow, $priority, $request) {
            // Create topup request
            $topupRequest = TopupRequest::create([
                'agency_id' => $agency->id,
                'amount' => $amount,
                'status' => 'pending',
                'notes' => $notes,
                'ip_address' => $securityData['ip_address'],
                'user_agent' => $securityData['user_agent'],
                'security_metadata' => $securityData,
                'priority' => $priority, // Use user-selected priority instead of auto-calculation
                'requires_dual_approval' => $workflow->requires_dual_approval,
                'approval_chain' => $workflow->approval_chain,
                'expires_at' => $workflow->getApprovalTimeout(),
                'is_fraud_suspected' => $fraudCheck['risk_score'] >= 70,
                'payment_method' => $request?->input('payment_method', 'cash'),
                'bank_name' => $request?->input('bank_name'),
                'account_number' => $request?->input('account_number'),
                'reference_number' => $request?->input('reference_number'),
                'voucher_image_url' => $request?->input('voucher_image_url'),
            ]);

            // Generate tokens
            $topupRequest->generateApprovalToken();
            if ($workflow->requires_dual_approval) {
                $topupRequest->generateSecondApprovalToken();
            }

            // Generate transaction hash
            $topupRequest->generateTransactionHash();

            // Mark as fraud suspected if high risk
            if ($fraudCheck['risk_score'] >= 70) {
                $topupRequest->markAsFraudSuspected($fraudCheck['indicators']);
            }

            // Log security event
            $this->logSecurityEvent($agency, 'topup_request_created', 'topup_request', $topupRequest->id, $securityData, [
                'amount' => $amount,
                'risk_score' => $fraudCheck['risk_score'],
                'fraud_indicators' => $fraudCheck['indicators'],
                'workflow_id' => $workflow->id,
            ]);

            // Send notifications
            $this->notificationService->notifyTopupRequestCreated($topupRequest);

            return $topupRequest;
        });
    }

    /**
     * Approve a topup request
     */
    public function approveTopupRequest(TopupRequest $topupRequest, int $approverId, string $token = null): bool
    {
        if (!$topupRequest->isPending()) {
            throw new Exception('Only pending topup requests can be approved');
        }

        if ($topupRequest->isExpired()) {
            throw new Exception('Topup request has expired');
        }

        if ($topupRequest->is_fraud_suspected) {
            throw new Exception('Cannot approve fraud suspected requests');
        }

        $approver = \App\Models\User::findOrFail($approverId);

        return DB::transaction(function () use ($topupRequest, $approver, $token) {
            // First approval
            if (!$topupRequest->isApproved()) {
                if (!$topupRequest->approve($approver, $token)) {
                    throw new Exception('Invalid approval token or request expired');
                }

                // Log security event
                $this->logSecurityEvent($topupRequest->agency, 'topup_request_approved', 'topup_request', $topupRequest->id, [], [
                    'approver_id' => $approver->id,
                    'approval_level' => 'first',
                    'security_flags' => [],
                ]);

                // Send notification
                $this->notificationService->notifyTopupRequestApproved($topupRequest, $approver);

                // If no dual approval required, process the topup
                if (!$topupRequest->requiresSecondApproval()) {
                    $this->processApprovedTopup($topupRequest);
                }

                return true;
            }

            // Second approval (if required)
            if ($topupRequest->requiresSecondApproval()) {
                if (!$topupRequest->secondApprove($approver, $token)) {
                    throw new Exception('Invalid second approval token or request expired');
                }

                // Log security event
                $this->logSecurityEvent($topupRequest->agency, 'topup_request_approved', 'topup_request', $topupRequest->id, [], [
                    'approver_id' => $approver->id,
                    'approval_level' => 'second',
                    'security_flags' => [],
                ]);

                // Send notification
                $this->notificationService->notifyTopupRequestSecondApproved($topupRequest, $approver);

                // Process the topup
                $this->processApprovedTopup($topupRequest);

                return true;
            }

            return false;
        });
    }

    /**
     * Reject a topup request
     */
    public function rejectTopupRequest(TopupRequest $topupRequest, int $rejectorId, string $reason): void
    {
        if (!$topupRequest->isPending()) {
            throw new Exception('Only pending topup requests can be rejected');
        }

        $rejector = \App\Models\User::findOrFail($rejectorId);

        DB::transaction(function () use ($topupRequest, $rejector, $reason) {
            $topupRequest->reject($rejector, $reason);

            // Log security event
            $this->logSecurityEvent($topupRequest->agency, 'topup_request_rejected', 'topup_request', $topupRequest->id, [], [
                'rejector_id' => $rejector->id,
                'rejection_reason' => $reason,
                'security_flags' => [],
            ]);

            // Send notification
            $this->notificationService->notifyTopupRequestRejected($topupRequest, $rejector, $reason);
        });
    }

    /**
     * Process approved topup request
     */
    private function processApprovedTopup(TopupRequest $topupRequest): void
    {
        if (!$topupRequest->canBeProcessed()) {
            // Log the issue for debugging
            Log::error('Topup request cannot be processed', [
                'topup_request_id' => $topupRequest->id,
                'status' => $topupRequest->status,
                'requires_dual_approval' => $topupRequest->requires_dual_approval,
                'second_approved_at' => $topupRequest->second_approved_at,
                'is_approved' => $topupRequest->isApproved(),
                'is_fully_approved' => $topupRequest->isFullyApproved(),
                'is_expired' => $topupRequest->isExpired(),
            ]);
            throw new Exception('Topup request cannot be processed');
        }

        DB::transaction(function () use ($topupRequest) {
            // Credit the wallet
            $transaction = $this->walletService->credit(
                $topupRequest->agency,
                (float) $topupRequest->amount,
                "Topup request #{$topupRequest->id}",
                [
                    'topup_request_id' => $topupRequest->id,
                    'approval_chain' => $topupRequest->approval_chain,
                ]
            );

            // Update limits
            $this->updateTopupLimits($topupRequest->agency, (float) $topupRequest->amount);

            // Log security event
            $this->logSecurityEvent($topupRequest->agency, 'topup_processed', 'topup_request', $topupRequest->id, [], [
                'amount' => $topupRequest->amount,
                'wallet_transaction_id' => $transaction->id,
                'security_flags' => [],
            ]);

            // Send notification
            $this->notificationService->notifyTopupProcessed($topupRequest, $transaction);
        });
    }

    /**
     * Validate topup limits
     */
    private function validateTopupLimits(Agency $agency, float $amount): void
    {
        // Check daily topup limit
        $dailyLimit = WalletLimit::getCurrentLimit($agency->id, 'daily_topup');
        if ($dailyLimit && !$dailyLimit->canProcessAmount($amount)) {
            throw new Exception('Daily topup limit exceeded');
        }

        // Check monthly topup limit
        $monthlyLimit = WalletLimit::getCurrentLimit($agency->id, 'monthly_topup');
        if ($monthlyLimit && !$monthlyLimit->canProcessAmount($amount)) {
            throw new Exception('Monthly topup limit exceeded');
        }

        // Check single transaction limit
        $singleLimit = WalletLimit::getCurrentLimit($agency->id, 'single_topup');
        if ($singleLimit && $amount > $singleLimit->limit_amount) {
            throw new Exception('Single transaction limit exceeded');
        }
    }

    /**
     * Update topup limits after successful topup
     */
    private function updateTopupLimits(Agency $agency, float $amount): void
    {
        // Update daily limit
        $dailyLimit = WalletLimit::getCurrentLimit($agency->id, 'daily_topup');
        if ($dailyLimit) {
            $dailyLimit->addUsage($amount);
        }

        // Update monthly limit
        $monthlyLimit = WalletLimit::getCurrentLimit($agency->id, 'monthly_topup');
        if ($monthlyLimit) {
            $monthlyLimit->addUsage($amount);
        }
    }

    /**
     * Determine request priority based on amount and risk
     */
    private function determinePriority(float $amount, int $riskScore): string
    {
        if ($riskScore >= 70) return 'urgent';
        if ($amount >= 500000) return 'high';
        if ($amount >= 100000) return 'normal';
        return 'low';
    }

    /**
     * Get topup request statistics
     */
    public function getTopupStats(Agency $agency): array
    {
        $stats = DB::table('topup_requests')
            ->where('agency_id', $agency->id)
            ->selectRaw('
                COUNT(*) as total_requests,
                SUM(CASE WHEN status = "approved" THEN amount ELSE 0 END) as total_approved,
                SUM(CASE WHEN status = "pending" THEN amount ELSE 0 END) as total_pending,
                SUM(CASE WHEN status = "rejected" THEN amount ELSE 0 END) as total_rejected,
                AVG(amount) as avg_amount
            ')
            ->first();

        return [
            'total_requests' => $stats->total_requests,
            'total_approved' => (float) $stats->total_approved,
            'total_pending' => (float) $stats->total_pending,
            'total_rejected' => (float) $stats->total_rejected,
            'avg_amount' => (float) $stats->avg_amount,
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
            'ip_address' => $securityData['ip_address'] ?? request()->ip(),
            'user_agent' => $securityData['user_agent'] ?? request()->userAgent(),
            'request_data' => is_array($securityData) ? $securityData : [],
            'response_data' => is_array($additionalData) ? $additionalData : [],
            'risk_score' => $additionalData['risk_score'] ?? 0,
            'security_flags' => isset($additionalData['security_flags']) && is_array($additionalData['security_flags']) ? $additionalData['security_flags'] : [],
        ]);
    }
}

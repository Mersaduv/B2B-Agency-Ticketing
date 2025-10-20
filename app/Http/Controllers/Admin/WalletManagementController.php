<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\WalletService;
use App\Services\TopupService;
use App\Models\Agency;
use App\Models\TopupRequest;
use App\Models\WalletTransaction;
use App\Models\WalletApprovalWorkflow;
use App\Models\WalletLimit;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class WalletManagementController extends Controller
{
    private WalletService $walletService;
    private TopupService $topupService;

    public function __construct(WalletService $walletService, TopupService $topupService)
    {
        $this->walletService = $walletService;
        $this->topupService = $topupService;
    }

    /**
     * Get all topup requests for admin review
     */
    public function topupRequests(Request $request): JsonResponse
    {
        $status = $request->get('status');
        $priority = $request->get('priority');
        $agencyId = $request->get('agency_id');
        $limit = min($request->get('limit', 20), 50);
        $offset = max($request->get('offset', 0), 0);

        $query = TopupRequest::with(['agency', 'processedBy', 'secondApprover'])
            ->orderBy('created_at', 'desc');

        if ($status) {
            $query->where('status', $status);
        }

        if ($priority) {
            $query->where('priority', $priority);
        }

        if ($agencyId) {
            $query->where('agency_id', $agencyId);
        }

        $topupRequests = $query->limit($limit)->offset($offset)->get();

        return response()->json([
            'topup_requests' => $topupRequests->map(function ($request) {
                return [
                    'id' => $request->id,
                    'agency' => [
                        'id' => $request->agency->id,
                        'name' => $request->agency->name,
                        'license_number' => $request->agency->license_number,
                    ],
                    'amount' => $request->amount,
                    'status' => $request->status,
                    'priority' => $request->priority,
                    'notes' => $request->notes,
                    'created_at' => $request->created_at,
                    'processed_at' => $request->processed_at,
                    'expires_at' => $request->expires_at,
                    'rejection_reason' => $request->rejection_reason,
                    'requires_dual_approval' => $request->requires_dual_approval,
                    'is_expired' => $request->isExpired(),
                    'can_be_processed' => $request->canBeProcessed(),
                    'processed_by' => $request->processedBy ? [
                        'id' => $request->processedBy->id,
                        'name' => $request->processedBy->name,
                    ] : null,
                    'second_approver' => $request->secondApprover ? [
                        'id' => $request->secondApprover->id,
                        'name' => $request->secondApprover->name,
                    ] : null,
                ];
            }),
            'pagination' => [
                'limit' => $limit,
                'offset' => $offset,
            ]
        ]);
    }

    /**
     * Get specific topup request for admin review
     */
    public function getTopupRequest(int $id): JsonResponse
    {
        $topupRequest = TopupRequest::with(['agency', 'processedBy', 'secondApprover', 'securityLogs'])
            ->find($id);

        if (!$topupRequest) {
            return response()->json(['error' => 'Topup request not found'], 404);
        }

        return response()->json([
            'topup_request' => [
                'id' => $topupRequest->id,
                'agency' => [
                    'id' => $topupRequest->agency->id,
                    'name' => $topupRequest->agency->name,
                    'license_number' => $topupRequest->agency->license_number,
                    'status' => $topupRequest->agency->status,
                    'kyc_status' => $topupRequest->agency->kyc_status,
                    'wallet_balance' => $topupRequest->agency->wallet_balance,
                ],
                'amount' => $topupRequest->amount,
                'status' => $topupRequest->status,
                'priority' => $topupRequest->priority,
                'notes' => $topupRequest->notes,
                'created_at' => $topupRequest->created_at,
                'processed_at' => $topupRequest->processed_at,
                'expires_at' => $topupRequest->expires_at,
                'rejection_reason' => $topupRequest->rejection_reason,
                'requires_dual_approval' => $topupRequest->requires_dual_approval,
                'is_expired' => $topupRequest->isExpired(),
                'can_be_processed' => $topupRequest->canBeProcessed(),
                'is_fraud_suspected' => $topupRequest->is_fraud_suspected,
                'fraud_indicators' => $topupRequest->fraud_indicators,
                'risk_score' => $topupRequest->getRiskScore(),
                'processed_by' => $topupRequest->processedBy ? [
                    'id' => $topupRequest->processedBy->id,
                    'name' => $topupRequest->processedBy->name,
                ] : null,
                'second_approver' => $topupRequest->secondApprover ? [
                    'id' => $topupRequest->secondApprover->id,
                    'name' => $topupRequest->secondApprover->name,
                ] : null,
                'security_logs' => $topupRequest->securityLogs->map(function ($log) {
                    return [
                        'action' => $log->action,
                        'created_at' => $log->created_at,
                        'risk_score' => $log->risk_score,
                        'security_flags' => $log->security_flags,
                    ];
                }),
            ]
        ]);
    }

    /**
     * Approve topup request
     */
    public function approveTopupRequest(Request $request, int $id): JsonResponse
    {
        try {
            $validated = $request->validate([
                'token' => 'nullable|string',
            ]);

            $topupRequest = TopupRequest::find($id);

            if (!$topupRequest) {
                return response()->json(['error' => 'Topup request not found'], 404);
            }

            $approver = Auth::user();
            $success = $this->topupService->approveTopupRequest(
                $topupRequest,
                $approver->id,
                $validated['token'] ?? null
            );

            if ($success) {
                return response()->json([
                    'message' => 'Topup request approved successfully'
                ]);
            } else {
                return response()->json([
                    'error' => 'Failed to approve topup request'
                ], 400);
            }

        } catch (ValidationException $e) {
            return response()->json([
                'error' => 'Validation failed',
                'details' => $e->errors()
            ], 422);

        } catch (\Exception $e) {
            return response()->json([
                'error' => $e->getMessage()
            ], 400);
        }
    }

    /**
     * Reject topup request
     */
    public function rejectTopupRequest(Request $request, int $id): JsonResponse
    {
        try {
            $validated = $request->validate([
                'reason' => 'required|string|max:1000',
            ]);

            $topupRequest = TopupRequest::find($id);

            if (!$topupRequest) {
                return response()->json(['error' => 'Topup request not found'], 404);
            }

            $rejector = Auth::user();
            $this->topupService->rejectTopupRequest(
                $topupRequest,
                $rejector->id,
                $validated['reason']
            );

            return response()->json([
                'message' => 'Topup request rejected successfully'
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                'error' => 'Validation failed',
                'details' => $e->errors()
            ], 422);

        } catch (\Exception $e) {
            return response()->json([
                'error' => $e->getMessage()
            ], 400);
        }
    }

    /**
     * Get wallet statistics for admin dashboard
     */
    public function walletStats(): JsonResponse
    {
        $stats = [
            'total_agencies' => Agency::count(),
            'total_wallet_balance' => Agency::sum('wallet_balance'),
            'pending_topup_requests' => TopupRequest::where('status', 'pending')->count(),
            'pending_topup_amount' => TopupRequest::where('status', 'pending')->sum('amount'),
            'approved_topup_requests_today' => TopupRequest::where('status', 'approved')
                ->whereDate('processed_at', today())
                ->count(),
            'approved_topup_amount_today' => TopupRequest::where('status', 'approved')
                ->whereDate('processed_at', today())
                ->sum('amount'),
            'fraud_suspected_requests' => TopupRequest::where('is_fraud_suspected', true)->count(),
        ];

        return response()->json(['stats' => $stats]);
    }

    /**
     * Get transaction history for admin
     */
    public function transactions(Request $request): JsonResponse
    {
        $agencyId = $request->get('agency_id');
        $type = $request->get('type');
        $limit = min($request->get('limit', 50), 100);
        $offset = max($request->get('offset', 0), 0);

        $query = WalletTransaction::with(['agency', 'processedBy'])
            ->orderBy('created_at', 'desc');

        if ($agencyId) {
            $query->where('agency_id', $agencyId);
        }

        if ($type) {
            $query->where('type', $type);
        }

        $transactions = $query->limit($limit)->offset($offset)->get();

        return response()->json([
            'transactions' => $transactions->map(function ($transaction) {
                return [
                    'id' => $transaction->id,
                    'agency' => [
                        'id' => $transaction->agency->id,
                        'name' => $transaction->agency->name,
                        'license_number' => $transaction->agency->license_number,
                    ],
                    'type' => $transaction->type,
                    'amount' => $transaction->amount,
                    'balance_after' => $transaction->balance_after,
                    'description' => $transaction->description,
                    'status' => $transaction->status,
                    'created_at' => $transaction->created_at,
                    'security_flags' => $transaction->getSecurityFlags(),
                    'processed_by' => $transaction->processedBy ? [
                        'id' => $transaction->processedBy->id,
                        'name' => $transaction->processedBy->name,
                    ] : null,
                ];
            }),
            'pagination' => [
                'limit' => $limit,
                'offset' => $offset,
            ]
        ]);
    }

    /**
     * Reverse a transaction
     */
    public function reverseTransaction(Request $request, int $id): JsonResponse
    {
        try {
            $validated = $request->validate([
                'reason' => 'required|string|max:1000',
            ]);

            $transaction = WalletTransaction::find($id);

            if (!$transaction) {
                return response()->json(['error' => 'Transaction not found'], 404);
            }

            $reversalTransaction = $this->walletService->reverseTransaction(
                $transaction,
                $validated['reason'],
                $request
            );

            return response()->json([
                'message' => 'Transaction reversed successfully',
                'reversal_transaction_id' => $reversalTransaction->id
            ]);

        } catch (ValidationException $e) {
            return response()->json([
                'error' => 'Validation failed',
                'details' => $e->errors()
            ], 422);

        } catch (\Exception $e) {
            return response()->json([
                'error' => $e->getMessage()
            ], 400);
        }
    }
}

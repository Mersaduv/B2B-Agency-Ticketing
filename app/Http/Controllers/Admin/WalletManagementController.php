<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\WalletService;
use App\Services\TopupService;
use App\Services\Excel\WalletExcelExportService;
use App\Models\Agency;
use App\Models\TopupRequest;
use App\Models\WalletTransaction;
use App\Models\WalletApprovalWorkflow;
use App\Models\WalletLimit;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class WalletManagementController extends Controller
{
    private WalletService $walletService;
    private TopupService $topupService;
    private WalletExcelExportService $walletExcelExportService;

    public function __construct(
        WalletService $walletService,
        TopupService $topupService,
        WalletExcelExportService $walletExcelExportService
    ) {
        $this->walletService = $walletService;
        $this->topupService = $topupService;
        $this->walletExcelExportService = $walletExcelExportService;
    }

    /**
     * Get all topup requests for admin review
     */
    public function topupRequests(Request $request): Response
    {
        $status = $request->get('status');
        $priority = $request->get('priority');
        $agencyId = $request->get('agency_id');
        $search = $request->get('search');
        $perPage = $request->get('per_page', 10); // Default to 10 items per page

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

        if ($search) {
            $query->where('id', 'LIKE', '%' . $search . '%');
        }

        $topupRequests = $query->paginate($perPage);

        // Get stats
        $stats = [
            'total' => TopupRequest::count(),
            'pending' => TopupRequest::where('status', 'pending')->count(),
            'approved' => TopupRequest::where('status', 'approved')->count(),
            'rejected' => TopupRequest::where('status', 'rejected')->count(),
            'cancelled' => TopupRequest::where('status', 'cancelled')->count(),
            'processing' => TopupRequest::where('status', 'processing')->count(),
            'pending_amount' => TopupRequest::where('status', 'pending')->sum('amount'),
        ];

        // Get all agencies for filter (same as UserController)
        $agencies = Agency::select('id', 'name', 'license_number')
            ->orderBy('name')
            ->get();

        return Inertia::render('Admin/Wallet/TopupRequests', [
            'agencies' => $agencies,
            'topupRequests' => $topupRequests,
            'stats' => $stats,
            'filters' => [
                'status' => $status,
                'priority' => $priority,
                'agency_id' => $agencyId,
                'search' => $search,
            ],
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
                'reason' => 'nullable|string',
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
    public function transactions(Request $request): Response
    {
        $perPage = min($request->get('per_page', 20), 100);
        $agencyId = $request->get('agency_id');
        $type = $request->get('type');
        $status = $request->get('status');
        $search = $request->get('search');
        $dateRange = $request->get('date_range');

        $query = WalletTransaction::with(['agency', 'processedBy'])
            ->orderBy('created_at', 'desc');

        if ($agencyId) {
            $query->where('agency_id', $agencyId);
        }

        if ($type) {
            $query->where('type', $type);
        }

        if ($status) {
            $query->where('status', $status);
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('description', 'like', "%{$search}%")
                  ->orWhere('reference', 'like', "%{$search}%")
                  ->orWhere('id', 'like', "%{$search}%")
                  ->orWhereHas('agency', function ($agencyQuery) use ($search) {
                      $agencyQuery->where('name', 'like', "%{$search}%")
                                 ->orWhere('license_number', 'like', "%{$search}%");
                  });
            });
        }

        if ($dateRange) {
            $now = now();
            switch ($dateRange) {
                case 'today':
                    $query->whereDate('created_at', $now->toDateString());
                    break;
                case 'week':
                    $query->whereBetween('created_at', [$now->startOfWeek(), $now->endOfWeek()]);
                    break;
                case 'month':
                    $query->whereMonth('created_at', $now->month)
                          ->whereYear('created_at', $now->year);
                    break;
                case 'quarter':
                    $query->whereBetween('created_at', [$now->startOfQuarter(), $now->endOfQuarter()]);
                    break;
                case 'year':
                    $query->whereYear('created_at', $now->year);
                    break;
            }
        }

        $transactions = $query->paginate($perPage);

        // Calculate stats
        $stats = [
            'total' => WalletTransaction::count(),
            'credits' => WalletTransaction::where('type', 'credit')->count(),
            'debits' => WalletTransaction::where('type', 'debit')->count(),
            'pending' => WalletTransaction::where('status', 'pending')->count(),
            'total_amount' => WalletTransaction::where('type', 'credit')->sum('amount'),
        ];

        // Get all agencies for filter
        $agencies = \App\Models\Agency::select('id', 'name', 'license_number')->get();

        return Inertia::render('Admin/Wallet/Transactions', [
            'transactions' => $transactions,
            'filters' => [
                'agency_id' => $agencyId,
                'type' => $type,
                'status' => $status,
                'search' => $search,
                'date_range' => $dateRange,
                'per_page' => $perPage,
            ],
            'stats' => $stats,
            'agencies' => $agencies,
        ]);
    }

    public function exportTransactions(Request $request)
    {
        return $this->walletExcelExportService->exportAdmin($request);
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

    /**
     * Log security event
     */
    private function logSecurityEvent(Agency $agency, string $action, string $entityType, int $entityId, array $securityData, array $additionalData = []): void
    {
        \App\Models\WalletSecurityLog::create([
            'agency_id' => $agency->id,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'ip_address' => $securityData['ip_address'] ?? request()->ip(),
            'user_agent' => $securityData['user_agent'] ?? request()->userAgent(),
            'request_data' => $securityData,
            'response_data' => $additionalData,
            'risk_score' => $additionalData['risk_score'] ?? 0,
            'security_flags' => $additionalData['security_flags'] ?? [],
            'user_id' => Auth::id(),
        ]);
    }
}

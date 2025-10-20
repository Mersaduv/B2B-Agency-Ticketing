<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Services\WalletService;
use App\Services\TopupService;
use App\Models\Agency;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class WalletController extends Controller
{
    private WalletService $walletService;
    private TopupService $topupService;

    public function __construct(WalletService $walletService, TopupService $topupService)
    {
        $this->walletService = $walletService;
        $this->topupService = $topupService;
    }

    /**
     * Get wallet balance and basic info
     */
    public function index(): Response
    {
        $agency = Auth::user()->agency;

        if (!$agency) {
            abort(404, 'Agency not found');
        }

        $balance = $this->walletService->getBalance($agency);
        $stats = $this->walletService->getWalletStats($agency);
        $topupStats = $this->topupService->getTopupStats($agency);

        return Inertia::render('Agency/Wallet/Index', [
            'balance' => $balance,
            'wallet_stats' => $stats,
            'topup_stats' => $topupStats,
            'agency' => [
                'id' => $agency->id,
                'name' => $agency->name,
                'status' => $agency->status,
                'kyc_status' => $agency->kyc_status,
            ]
        ]);
    }

    /**
     * Get transaction history
     */
    public function transactions(Request $request): Response
    {
        $agency = Auth::user()->agency;

        if (!$agency) {
            abort(404, 'Agency not found');
        }

        $limit = min($request->get('limit', 50), 100);
        $offset = max($request->get('offset', 0), 0);

        $transactions = $this->walletService->getTransactionHistory($agency, $limit, $offset);

        return Inertia::render('Agency/Wallet/Transactions', [
            'transactions' => $transactions,
            'pagination' => [
                'limit' => $limit,
                'offset' => $offset,
            ]
        ]);
    }

    /**
     * Show create topup request form
     */
    public function createTopupRequestForm(): Response
    {
        $agency = Auth::user()->agency;

        if (!$agency) {
            abort(404, 'Agency not found');
        }

        return Inertia::render('Agency/Wallet/CreateTopupRequest', [
            'agency' => [
                'id' => $agency->id,
                'name' => $agency->name,
                'status' => $agency->status,
                'kyc_status' => $agency->kyc_status,
            ]
        ]);
    }

    /**
     * Create topup request
     */
    public function createTopupRequest(Request $request): JsonResponse
    {
        $agency = Auth::user()->agency;

        if (!$agency) {
            return response()->json(['error' => 'Agency not found'], 404);
        }

        if (!$agency->canOperate()) {
            return response()->json(['error' => 'Agency is not approved for operations'], 403);
        }

        try {
            $validated = $request->validate([
                'amount' => 'required|numeric|min:100|max:1000000',
                'notes' => 'nullable|string|max:1000',
            ]);

            $topupRequest = $this->topupService->createTopupRequest(
                $agency,
                $validated['amount'],
                $validated['notes'] ?? null,
                $request
            );

            return response()->json([
                'message' => 'Topup request created successfully',
                'topup_request' => [
                    'id' => $topupRequest->id,
                    'amount' => $topupRequest->amount,
                    'status' => $topupRequest->status,
                    'priority' => $topupRequest->priority,
                    'created_at' => $topupRequest->created_at,
                    'expires_at' => $topupRequest->expires_at,
                ]
            ], 201);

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
     * Get topup requests
     */
    public function topupRequests(Request $request): Response
    {
        $agency = Auth::user()->agency;

        if (!$agency) {
            abort(404, 'Agency not found');
        }

        $status = $request->get('status');
        $limit = min($request->get('limit', 20), 50);
        $offset = max($request->get('offset', 0), 0);

        $query = $agency->topupRequests()->orderBy('created_at', 'desc');

        if ($status) {
            $query->where('status', $status);
        }

        $topupRequests = $query->limit($limit)->offset($offset)->get();

        return Inertia::render('Agency/Wallet/TopupRequests', [
            'topup_requests' => $topupRequests->map(function ($request) {
                return [
                    'id' => $request->id,
                    'amount' => $request->amount,
                    'status' => $request->status,
                    'priority' => $request->priority,
                    'notes' => $request->notes,
                    'created_at' => $request->created_at,
                    'processed_at' => $request->processed_at,
                    'expires_at' => $request->expires_at,
                    'rejection_reason' => $request->rejection_reason,
                ];
            }),
            'pagination' => [
                'limit' => $limit,
                'offset' => $offset,
            ]
        ]);
    }

    /**
     * Get specific topup request
     */
    public function getTopupRequest($id): Response
    {
        $agency = Auth::user()->agency;

        if (!$agency) {
            abort(404, 'Agency not found');
        }

        $topupRequest = $agency->topupRequests()->find($id);

        if (!$topupRequest) {
            abort(404, 'Topup request not found');
        }

        return Inertia::render('Agency/Wallet/TopupRequestDetails', [
            'topup_request' => [
                'id' => $topupRequest->id,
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
            ]
        ]);
    }

    /**
     * Cancel topup request (only if pending)
     */
    public function cancelTopupRequest($id): JsonResponse
    {
        $agency = Auth::user()->agency;

        if (!$agency) {
            return response()->json(['error' => 'Agency not found'], 404);
        }

        $topupRequest = $agency->topupRequests()->find($id);

        if (!$topupRequest) {
            return response()->json(['error' => 'Topup request not found'], 404);
        }

        if (!$topupRequest->isPending()) {
            return response()->json(['error' => 'Only pending requests can be cancelled'], 400);
        }

        if ($topupRequest->isExpired()) {
            return response()->json(['error' => 'Expired requests cannot be cancelled'], 400);
        }

        try {
            $topupRequest->update([
                'status' => 'cancelled',
                'processed_at' => now(),
                'rejection_reason' => 'Cancelled by user',
            ]);

            return response()->json([
                'message' => 'Topup request cancelled successfully'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'error' => 'Failed to cancel topup request'
            ], 500);
        }
    }
}

<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Http\Requests\CreateTopupRequestRequest;
use App\Services\WalletService;
use App\Services\TopupService;
use App\Services\Excel\WalletExcelExportService;
use App\Models\Agency;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class WalletController extends Controller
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

    private function resolveAgency(): Agency
    {
        $agencyId = Auth::user()?->agency_id;
        abort_unless($agencyId, 404, 'Agency not found');

        return Agency::query()->findOrFail($agencyId);
    }

    /**
     * Get wallet balance and basic info
     */
    public function index(): Response
    {
        $agency = $this->resolveAgency();

        $balance = $this->walletService->getBalance($agency);
        $stats = $this->walletService->getWalletStats($agency);
        $topupStats = $this->topupService->getTopupStats($agency);

        // Get recent transactions and requests for tabs
        $recentTransactions = $agency->walletTransactions()
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get();

        $recentRequests = $agency->topupRequests()
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get();

        return Inertia::render('Agency/Wallet/Index', [
            'balance' => $balance,
            'wallet_stats' => $stats,
            'topup_stats' => $topupStats,
            'recent_transactions' => $recentTransactions,
            'recent_requests' => $recentRequests,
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
        $agency = $this->resolveAgency();

        if (!$agency) {
            abort(404, 'Agency not found');
        }

        $perPage = min($request->get('per_page', 20), 100);
        $type = $request->get('type'); // credit, debit
        $status = $request->get('status');
        $search = $request->get('search');
        $dateRange = $request->get('date_range');

        $query = $agency->walletTransactions()->orderBy('created_at', 'desc');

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
                  ->orWhere('id', 'like', "%{$search}%");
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
            'total' => $agency->walletTransactions()->count(),
            'credits' => $agency->walletTransactions()->where('type', 'credit')->count(),
            'debits' => $agency->walletTransactions()->where('type', 'debit')->count(),
            'pending' => $agency->walletTransactions()->where('status', 'pending')->count(),
        ];

        return Inertia::render('Agency/Wallet/Transactions', [
            'transactions' => $transactions,
            'filters' => [
                'type' => $type,
                'status' => $status,
                'search' => $search,
                'date_range' => $dateRange,
                'per_page' => $perPage,
            ],
            'stats' => $stats,
        ]);
    }

    public function exportTransactions(Request $request)
    {
        $agency = $this->resolveAgency();

        if (! $agency) {
            abort(404, 'Agency not found');
        }

        return $this->walletExcelExportService->exportAgency($request, $agency->id);
    }

    /**
     * Show create topup request form
     */
    public function createTopupRequestForm(): Response
    {
        $agency = $this->resolveAgency();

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
    public function createTopupRequest(CreateTopupRequestRequest $request): RedirectResponse
    {
        $agency = $this->resolveAgency();

        if (!$agency) {
            return redirect()->route('agency.dashboard')
                ->with('error', 'آژانس یافت نشد');
        }

        try {
            $validated = $request->validated();

            // Log the attempt for debugging
            Log::info('Creating topup request', [
                'agency_id' => $agency->id,
                'amount' => $validated['amount'],
                'priority' => $validated['priority'] ?? 'normal'
            ]);

            $topupRequest = $this->topupService->createTopupRequest(
                $agency,
                $validated['amount'],
                $validated['notes'] ?? null,
                $request,
                $validated['priority'] ?? 'normal'
            );

            Log::info('Topup request created successfully', ['request_id' => $topupRequest->id]);

            return redirect()
                ->route('agency.wallet.topup-requests.index')
                ->with('success', 'درخواست کریدیت با موفقیت ثبت شد. شماره پیگیری: #' . $topupRequest->id);
        } catch (ValidationException $e) {
            Log::error('Topup request validation failed', ['errors' => $e->errors()]);
            return back()
                ->withErrors($e->validator)
                ->withInput();
        } catch (\Exception $e) {
            Log::error('Topup request creation failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'agency_id' => $agency->id,
                'amount' => $validated['amount'] ?? null
            ]);
            return redirect()
                ->route('agency.wallet.index')
                ->with('error', 'خطایی در ثبت درخواست رخ داد: ' . $e->getMessage());
        }
    }

    /**
     * Get topup requests
     */
    public function topupRequests(Request $request): Response
    {
        $agency = $this->resolveAgency();

        if (!$agency) {
            abort(404, 'Agency not found');
        }

        $status = $request->get('status');
        $perPage = min($request->get('per_page', 20), 100);

        $query = $agency->topupRequests()->orderBy('created_at', 'desc');

        if ($status) {
            $query->where('status', $status);
        }

        $topupRequests = $query->paginate($perPage);

        // Get overall stats (not just current page)
        $stats = [
            'total' => $agency->topupRequests()->count(),
            'pending' => $agency->topupRequests()->where('status', 'pending')->count(),
            'approved' => $agency->topupRequests()->where('status', 'approved')->count(),
            'rejected' => $agency->topupRequests()->where('status', 'rejected')->count(),
            'cancelled' => $agency->topupRequests()->where('status', 'cancelled')->count(),
            'totalAmount' => $agency->topupRequests()->where('status', 'approved')->sum('amount'),
        ];

        return Inertia::render('Agency/Wallet/TopupRequests', [
            'topup_requests' => $topupRequests,
            'stats' => $stats,
            'filters' => [
                'status' => $status,
                'per_page' => $perPage,
            ],
        ]);
    }

    /**
     * Get specific topup request
     */
    public function getTopupRequest($id): Response
    {
        $agency = $this->resolveAgency();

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
                'payment_method' => $topupRequest->payment_method,
                'bank_name' => $topupRequest->bank_name,
                'account_number' => $topupRequest->account_number,
                'reference_number' => $topupRequest->reference_number,
                'voucher_image_url' => $topupRequest->voucher_image_url,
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
    public function cancelTopupRequest($id)
    {
        try {
            $agency = $this->resolveAgency();

            if (!$agency) {
                return redirect()->route('agency.wallet.topup-requests.index')
                    ->with('error', 'آژانس یافت نشد');
            }

            $topupRequest = $agency->topupRequests()->find($id);

            if (!$topupRequest) {
                return redirect()->route('agency.wallet.topup-requests.index')
                    ->with('error', 'درخواست یافت نشد');
            }

            if (!$topupRequest->isPending()) {
                return redirect()->route('agency.wallet.topup-requests.show', $id)
                    ->with('error', 'فقط درخواست‌های در انتظار قابل لغو هستند');
            }

            if ($topupRequest->isExpired()) {
                return redirect()->route('agency.wallet.topup-requests.show', $id)
                    ->with('error', 'درخواست‌های منقضی شده قابل لغو نیستند');
            }

            try {
                $topupRequest->update([
                    'status' => 'cancelled',
                    'processed_at' => now(),
                    'rejection_reason' => 'Cancelled by user',
                ]);

                return redirect()->route('agency.wallet.topup-requests.index')
                    ->with('success', 'درخواست با موفقیت لغو شد');

            } catch (\Exception $e) {
                return redirect()->route('agency.wallet.topup-requests.show', $id)
                    ->with('error', 'خطا در لغو درخواست');
            }
        } catch (\TypeError $e) {
            // Handle hash_equals session errors
            if (str_contains($e->getMessage(), 'hash_equals')) {
                // Clear session and redirect with error
                request()->session()->flush();
                request()->session()->regenerate();

                return redirect()->route('agency.wallet.topup-requests.index')
                    ->with('error', 'خطا در session. لطفا صفحه را refresh کنید و دوباره تلاش نمایید.');
            }
            throw $e;
        }
    }
}

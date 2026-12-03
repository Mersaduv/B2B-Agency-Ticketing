<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Agency;
use App\Models\Booking;
use App\Models\ReconciliationCase;
use App\Models\SettlementRun;
use App\Models\User;
use App\Services\ReconciliationService;
use App\Services\SettlementService;
use App\Support\PageLoadPolicy;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class FinanceController extends Controller
{
    public function settlements(Request $request)
    {
        $status = $request->input('status');

        $query = SettlementRun::query()
            ->with(['company:id,name', 'createdByUser:id,name', 'approvedByUser:id,name', 'paidByUser:id,name'])
            ->latest();

        if ($status) {
            $query->where('status', $status);
        }

        $runs = $query->paginate(25)->withQueryString();

        $unsettledRows = collect(\App\Support\MetricsDbRoutines::unsettledByOperator());
        $page = max(1, (int) $request->input('unsettled_page', 1));
        $perPage = \App\Support\PageLoadPolicy::LIST_PAGE_SIZE;
        $companyNames = \App\Models\Company::query()
            ->whereIn('id', $unsettledRows->pluck('operator_id')->all())
            ->pluck('name', 'id');

        $unsettledMapped = $unsettledRows->map(function ($row) use ($companyNames) {
            return [
                'company_id' => $row->operator_id,
                'name' => $companyNames[$row->operator_id] ?? 'نامشخص',
                'tickets' => (int) $row->tickets,
                'amount' => (float) $row->amount,
                'commission' => (float) $row->commission,
                'net' => round((float) $row->amount - (float) $row->commission, 2),
            ];
        });

        $unsettled = new \Illuminate\Pagination\LengthAwarePaginator(
            $unsettledMapped->forPage($page, $perPage)->values(),
            $unsettledMapped->count(),
            $perPage,
            $page,
            [
                'path' => $request->url(),
                'query' => $request->query(),
                'pageName' => 'unsettled_page',
            ]
        );

        return Inertia::render('Admin/Finance/Settlements', [
            'runs' => $runs,
            'unsettled' => $unsettled,
            'filters' => ['status' => $status],
            'stats' => [
                'closed' => SettlementRun::where('status', 'closed')->count(),
                'approved' => SettlementRun::where('status', 'approved')->count(),
                'paid' => SettlementRun::where('status', 'paid')->count(),
                'paid_amount' => (float) SettlementRun::where('status', 'paid')->sum('net_amount'),
            ],
        ]);
    }

    public function showSettlement(Request $request, int $id)
    {
        $run = SettlementRun::with(['company', 'createdByUser', 'approvedByUser', 'paidByUser'])->findOrFail($id);
        $bookings = app(SettlementService::class)
            ->runBookings($run, (int) $request->input('per_page', 50))
            ->through(fn (Booking $b) => [
                'id' => $b->id,
                'pnr' => $b->pnr_code ?: $b->pnr,
                'agency' => $b->agency?->name,
                'status' => $b->status,
                'amount' => (float) $b->final_amount,
                'commission' => (float) $b->agency_commission,
                'refund' => (float) $b->refund_amount,
            ]);

        return Inertia::render('Admin/Finance/SettlementShow', [
            'run' => $run,
            'bookings' => $bookings,
        ]);
    }

    public function approveSettlement(int $id)
    {
        $run = SettlementRun::findOrFail($id);

        try {
            app(SettlementService::class)->approve($run, Auth::id());
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'تسویه تأیید شد.');
    }

    public function markSettlementPaid(Request $request, int $id)
    {
        $data = $request->validate([
            'paid_reference' => 'nullable|string|max:120',
        ]);

        $run = SettlementRun::findOrFail($id);

        try {
            app(SettlementService::class)->markPaid($run, $data['paid_reference'] ?? null, Auth::id());
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'پرداخت تسویه ثبت شد.');
    }

    public function reconciliation(Request $request)
    {
        $service = app(ReconciliationService::class);
        $filter = $request->input('filter', 'all'); // all|gaps|open_cases
        $perPage = PageLoadPolicy::LIST_PAGE_SIZE;
        $page = max(1, (int) $request->input('page', 1));

        // Default path: paginate agencies first, then batch-summarize only this page.
        if ($filter === 'all') {
            $paginator = Agency::query()
                ->orderBy('name')
                ->paginate($perPage, ['id', 'name', 'wallet_balance'], 'page', $page)
                ->withQueryString();

            $summaries = collect($service->summarizeAgenciesBatch($paginator->getCollection()));
            $paginator->setCollection($summaries->values());

            $openCases = ReconciliationCase::query()->whereIn('status', ['open', 'investigating'])->count();

            return Inertia::render('Admin/Finance/Reconciliation', [
                'agencies' => $paginator,
                'filters' => ['filter' => $filter],
                'stats' => [
                    'agencies' => Agency::count(),
                    'wallet_total' => round((float) Agency::sum('wallet_balance'), 2),
                    'gap_count' => null,
                    'open_cases' => $openCases,
                    'open_holds' => null,
                ],
            ]);
        }

        // Filtered views still need full scan for gap/open_case matching.
        $allAgencies = Agency::query()
            ->orderBy('name')
            ->get(['id', 'name', 'wallet_balance']);

        $allSummaries = collect($service->summarizeAgenciesBatch($allAgencies));

        $filtered = $filter === 'gaps'
            ? $allSummaries->filter(fn ($row) => ! ($row['matched'] ?? false))->values()
            : $allSummaries->filter(fn ($row) => ! empty($row['case']))->values();

        $agencies = new \Illuminate\Pagination\LengthAwarePaginator(
            $filtered->forPage($page, $perPage)->values(),
            $filtered->count(),
            $perPage,
            $page,
            ['path' => $request->url(), 'query' => $request->query()]
        );

        return Inertia::render('Admin/Finance/Reconciliation', [
            'agencies' => $agencies,
            'filters' => ['filter' => $filter],
            'stats' => [
                'agencies' => $allSummaries->count(),
                'wallet_total' => round($allSummaries->sum('wallet_balance'), 2),
                'gap_count' => $allSummaries->filter(fn ($row) => ! ($row['matched'] ?? false))->count(),
                'open_cases' => ReconciliationCase::query()->whereIn('status', ['open', 'investigating'])->count(),
                'open_holds' => (int) $allSummaries->sum('open_holds'),
            ],
        ]);
    }

    public function showReconciliation(int $agency)
    {
        $agency = Agency::findOrFail($agency);
        $service = app(ReconciliationService::class);
        $diagnosis = $service->diagnose($agency);

        $cases = ReconciliationCase::query()
            ->where('agency_id', $agency->id)
            ->with(['assignee:id,name', 'opener:id,name', 'resolver:id,name'])
            ->latest('id')
            ->limit(20)
            ->get();

        $activeCase = $cases->first(fn (ReconciliationCase $c) => $c->isOpen());
        $events = $activeCase
            ? $activeCase->events()->with('actor:id,name')->limit(50)->get()
            : collect();

        return Inertia::render('Admin/Finance/ReconciliationShow', [
            'agency' => [
                'id' => $agency->id,
                'name' => $agency->name,
                'email' => $agency->email,
                'phone' => $agency->phone,
                'status' => $agency->status,
            ],
            'diagnosis' => $diagnosis,
            'cases' => $cases,
            'activeCase' => $activeCase,
            'events' => $events,
            'assignees' => $this->financeAssignees(),
            'currentUserId' => Auth::id(),
        ]);
    }

    /**
     * Platform finance operators only — never agency/transport users.
     */
    private function financeAssignees()
    {
        return User::query()
            ->whereNull('agency_id')
            ->whereNull('company_id')
            ->where(function ($q) {
                $q->whereHas('roles', function ($roles) {
                    $roles->whereIn('display_name', ['مدیر کل سیستم', 'مدیر سیستم']);
                })->orWhereHas('roles.permissions', function ($perms) {
                    $perms->whereIn('name', [
                        'admin.wallet.manage',
                        'admin.bookings.manage',
                        'reports.view',
                    ]);
                });
            })
            ->orderBy('name')
            ->get(['id', 'name', 'email'])
            ->values();
    }

    public function openReconciliationCase(Request $request, int $agency)
    {
        $data = $request->validate([
            'notes' => 'nullable|string|max:2000',
        ]);

        try {
            app(ReconciliationService::class)->openOrRefreshCase(
                Agency::findOrFail($agency),
                Auth::user(),
                $data['notes'] ?? null
            );
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'پرونده تطبیق باز/به‌روز شد.');
    }

    public function commentReconciliationCase(Request $request, int $case)
    {
        $data = $request->validate([
            'message' => 'required|string|min:2|max:2000',
        ]);

        try {
            $caseModel = ReconciliationCase::findOrFail($case);
            app(ReconciliationService::class)->addComment($caseModel, $data['message'], Auth::user());
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'یادداشت ثبت شد.');
    }

    public function assignReconciliationCase(Request $request, int $case)
    {
        $data = $request->validate([
            'assigned_to' => 'nullable|exists:users,id',
        ]);

        try {
            $assigneeId = $data['assigned_to'] ?? null;
            if ($assigneeId) {
                $allowed = $this->financeAssignees()->pluck('id')->all();
                if (! in_array((int) $assigneeId, array_map('intval', $allowed), true)) {
                    return back()->with('error', 'مسئول انتخاب‌شده مجاز به پیگیری مالی پلتفرم نیست.');
                }
            }

            $caseModel = ReconciliationCase::findOrFail($case);
            app(ReconciliationService::class)->assignCase(
                $caseModel,
                $assigneeId ? (int) $assigneeId : null,
                Auth::user()
            );
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'مسئول پرونده به‌روز شد.');
    }

    public function updateReconciliationCaseStatus(Request $request, int $case)
    {
        $data = $request->validate([
            'status' => 'required|in:open,investigating,resolved,written_off',
            'message' => 'nullable|string|max:1000',
        ]);

        try {
            $caseModel = ReconciliationCase::findOrFail($case);
            app(ReconciliationService::class)->updateCaseStatus(
                $caseModel,
                $data['status'],
                Auth::user(),
                $data['message'] ?? null
            );
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'وضعیت پرونده به‌روز شد.');
    }

    public function rebuildReconciliation(Request $request, int $agency)
    {
        $data = $request->validate([
            'reason' => 'nullable|string|max:1000',
        ]);

        try {
            $result = app(ReconciliationService::class)->rebuildFromLedger(
                Agency::findOrFail($agency),
                Auth::user(),
                $data['reason'] ?? null
            );
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'موجودی از لجر بازسازی شد. قبل: '.$result['balance_before'].' → بعد: '.$result['balance_after']);
    }

    public function adjustReconciliation(Request $request, int $agency)
    {
        $data = $request->validate([
            'reason' => 'required|string|min:8|max:1000',
        ]);

        try {
            $result = app(ReconciliationService::class)->postAdjustment(
                Agency::findOrFail($agency),
                $data['reason'],
                Auth::user(),
                $request
            );
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with(
            'success',
            'Adjustment '.$result['type'].' به مبلغ '.$result['amount'].' ثبت شد.'
        );
    }

    public function writeOffReconciliation(Request $request, int $agency)
    {
        $data = $request->validate([
            'reason' => 'required|string|min:8|max:1000',
        ]);

        try {
            app(ReconciliationService::class)->writeOff(
                Agency::findOrFail($agency),
                $data['reason'],
                Auth::user()
            );
        } catch (\Throwable $e) {
            return back()->with('error', $e->getMessage());
        }

        return back()->with('success', 'پرونده با Write-off بسته شد.');
    }
}

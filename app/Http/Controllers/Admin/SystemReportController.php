<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Agency;
use App\Models\Company;
use App\Models\OperationLog;
use App\Models\User;
use App\Services\OperationLogger;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SystemReportController extends Controller
{
    public function __construct(private OperationLogger $operationLogger)
    {
    }

    public function index(Request $request)
    {
        // عملیات نیمه‌تمام قدیمی را به failed علامت بزن (قطع شبکه / کرش)
        $this->operationLogger->markStaleStarted(5);

        $filters = $request->only([
            'search', 'panel', 'service', 'operation', 'status',
            'agency_id', 'company_id', 'user_id',
            'entity_type', 'entity_id', 'correlation_id',
            'date_from', 'date_to', 'incomplete_only',
        ]);

        $query = OperationLog::query()
            ->with(['user:id,name,email', 'agency:id,name', 'company:id,name'])
            ->when($filters['search'] ?? null, function ($q, $search) {
                $q->where(function ($q) use ($search) {
                    $q->where('service', 'like', "%{$search}%")
                        ->orWhere('operation', 'like', "%{$search}%")
                        ->orWhere('error_message', 'like', "%{$search}%")
                        ->orWhere('correlation_id', 'like', "%{$search}%")
                        ->orWhere('entity_type', 'like', "%{$search}%");
                });
            })
            ->when($filters['panel'] ?? null, fn ($q, $v) => $q->where('panel', $v))
            ->when($filters['service'] ?? null, fn ($q, $v) => $q->where('service', $v))
            ->when($filters['operation'] ?? null, fn ($q, $v) => $q->where('operation', $v))
            ->when($filters['status'] ?? null, fn ($q, $v) => $q->where('status', $v))
            ->when($filters['agency_id'] ?? null, fn ($q, $v) => $q->where('agency_id', $v))
            ->when($filters['company_id'] ?? null, fn ($q, $v) => $q->where('company_id', $v))
            ->when($filters['user_id'] ?? null, fn ($q, $v) => $q->where('user_id', $v))
            ->when($filters['entity_type'] ?? null, fn ($q, $v) => $q->where('entity_type', $v))
            ->when($filters['entity_id'] ?? null, fn ($q, $v) => $q->where('entity_id', $v))
            ->when($filters['correlation_id'] ?? null, fn ($q, $v) => $q->where('correlation_id', $v))
            ->when($filters['date_from'] ?? null, fn ($q, $v) => $q->whereDate('started_at', '>=', $v))
            ->when($filters['date_to'] ?? null, fn ($q, $v) => $q->whereDate('started_at', '<=', $v))
            ->when(($filters['incomplete_only'] ?? null) === '1', fn ($q) => $q->where('status', 'started'));

        $statsBase = (clone $query)->toBase();
        $stats = [
            'total' => (clone $statsBase)->count(),
            'success' => (clone $statsBase)->where('status', 'success')->count(),
            'failed' => (clone $statsBase)->where('status', 'failed')->count(),
            'started' => (clone $statsBase)->where('status', 'started')->count(),
            'partial' => (clone $statsBase)->where('status', 'partial')->count(),
            'cancelled' => (clone $statsBase)->where('status', 'cancelled')->count(),
        ];

        $logs = $query
            ->orderByDesc('id')
            ->paginate(30)
            ->withQueryString()
            ->through(fn (OperationLog $log) => $this->transformLog($log));

        return Inertia::render('Admin/SystemReports/Index', [
            'logs' => $logs,
            'stats' => $stats,
            'filters' => $filters,
            'options' => [
                'panels' => OperationLog::PANELS,
                'statuses' => OperationLog::STATUSES,
                'services' => OperationLog::query()->distinct()->orderBy('service')->pluck('service'),
                'operations' => OperationLog::query()->distinct()->orderBy('operation')->pluck('operation'),
                'agencies' => Agency::query()->orderBy('name')->get(['id', 'name']),
                'companies' => Company::query()->orderBy('name')->get(['id', 'name']),
                'users' => User::query()->orderBy('name')->limit(200)->get(['id', 'name', 'email']),
            ],
        ]);
    }

    public function show(OperationLog $operationLog)
    {
        $operationLog->load(['user:id,name,email', 'agency:id,name', 'company:id,name', 'children', 'parent']);

        $related = OperationLog::query()
            ->where('correlation_id', $operationLog->correlation_id)
            ->where('id', '!=', $operationLog->id)
            ->orderBy('id')
            ->limit(50)
            ->get()
            ->map(fn (OperationLog $log) => $this->transformLog($log));

        return Inertia::render('Admin/SystemReports/Show', [
            'log' => array_merge($this->transformLog($operationLog), [
                'request_meta' => $operationLog->request_meta,
                'financial_side_effects' => $operationLog->financial_side_effects,
                'parent_id' => $operationLog->parent_id,
                'children_count' => $operationLog->children->count(),
            ]),
            'related' => $related,
        ]);
    }

    private function transformLog(OperationLog $log): array
    {
        return [
            'id' => $log->id,
            'correlation_id' => $log->correlation_id,
            'panel' => $log->panel,
            'service' => $log->service,
            'operation' => $log->operation,
            'status' => $log->status,
            'user' => $log->user ? [
                'id' => $log->user->id,
                'name' => $log->user->name,
                'email' => $log->user->email,
            ] : null,
            'agency' => $log->agency ? [
                'id' => $log->agency->id,
                'name' => $log->agency->name,
            ] : null,
            'company' => $log->company ? [
                'id' => $log->company->id,
                'name' => $log->company->name,
            ] : null,
            'entity_type' => $log->entity_type,
            'entity_id' => $log->entity_id,
            'error_message' => $log->error_message,
            'duration_ms' => $log->duration_ms,
            'started_at' => optional($log->started_at)->toIso8601String(),
            'finished_at' => optional($log->finished_at)->toIso8601String(),
            'created_at' => optional($log->created_at)->toIso8601String(),
            'has_financial_effects' => ! empty($log->financial_side_effects),
            'is_incomplete' => $log->isIncomplete(),
        ];
    }
}

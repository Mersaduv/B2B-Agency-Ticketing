<?php

namespace App\Services;

use App\Models\OperationLog;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

/**
 * لاگر یکپارچه عملیات‌های سه پنل — برای رصد موفقیت/شکست/نیمه‌تمام و مغایرت مالی.
 */
class OperationLogger
{
    public function start(
        string $service,
        string $operation,
        array $context = []
    ): ?OperationLog {
        try {
            $startedAt = now();

            return OperationLog::create([
                'correlation_id' => $context['correlation_id'] ?? $this->correlationId(),
                'parent_id' => $context['parent_id'] ?? null,
                'panel' => $context['panel'] ?? $this->detectPanel(),
                'service' => $service,
                'operation' => $operation,
                'status' => 'started',
                'user_id' => $context['user_id'] ?? Auth::id(),
                'agency_id' => $context['agency_id'] ?? Auth::user()?->agency_id,
                'company_id' => $context['company_id'] ?? Auth::user()?->company_id,
                'entity_type' => $context['entity_type'] ?? null,
                'entity_id' => $context['entity_id'] ?? null,
                'request_meta' => $this->sanitizeMeta($context['request_meta'] ?? $this->defaultRequestMeta()),
                'started_at' => $startedAt,
            ]);
        } catch (Throwable $e) {
            Log::warning('OperationLogger::start failed', ['error' => $e->getMessage()]);

            return null;
        }
    }

    public function success(?OperationLog $log, array $sideEffects = [], array $extra = []): void
    {
        $this->finish($log, 'success', null, $sideEffects, $extra);
    }

    public function fail(?OperationLog $log, string|Throwable $error, array $sideEffects = [], array $extra = []): void
    {
        $message = $error instanceof Throwable ? $error->getMessage() : $error;
        $this->finish($log, 'failed', $message, $sideEffects, $extra);
    }

    public function partial(?OperationLog $log, string $message = null, array $sideEffects = [], array $extra = []): void
    {
        $this->finish($log, 'partial', $message, $sideEffects, $extra);
    }

    public function cancel(?OperationLog $log, string $message = null, array $sideEffects = [], array $extra = []): void
    {
        $this->finish($log, 'cancelled', $message, $sideEffects, $extra);
    }

    /**
     * اجرای عملیات با ثبت خودکار started/success/failed.
     *
     * @template T
     * @param  callable(OperationLog|null):T  $callback
     * @return T
     */
    public function run(string $service, string $operation, callable $callback, array $context = [])
    {
        $log = $this->start($service, $operation, $context);

        try {
            $result = $callback($log);

            $sideEffects = is_array($result) && array_key_exists('_side_effects', $result)
                ? ($result['_side_effects'] ?? [])
                : ($context['side_effects'] ?? []);

            if (is_array($result) && array_key_exists('_side_effects', $result)) {
                unset($result['_side_effects']);
            }

            $entityType = $context['entity_type'] ?? null;
            $entityId = $context['entity_id'] ?? null;
            if (is_object($result) && method_exists($result, 'getKey')) {
                $entityType = $entityType ?: class_basename($result);
                $entityId = $entityId ?: $result->getKey();
            }

            $this->success($log, $sideEffects, [
                'entity_type' => $entityType,
                'entity_id' => $entityId,
            ]);

            return $result;
        } catch (Throwable $e) {
            $this->fail($log, $e);
            throw $e;
        }
    }

    public function correlationId(): string
    {
        $existing = request()?->headers?->get('X-Correlation-Id')
            ?? request()?->attributes?->get('operation_correlation_id');

        if (is_string($existing) && $existing !== '') {
            return $existing;
        }

        $id = (string) Str::uuid();
        if (request()) {
            request()->attributes->set('operation_correlation_id', $id);
        }

        return $id;
    }

    /**
     * عملیات‌هایی که به خاطر قطع شبکه/باگ نیمه‌تمام مانده‌اند را به failed تبدیل می‌کند.
     */
    public function markStaleStarted(int $olderThanMinutes = 5): int
    {
        $cutoff = now()->subMinutes($olderThanMinutes);
        $count = 0;

        OperationLog::query()
            ->where('status', 'started')
            ->where('started_at', '<', $cutoff)
            ->orderBy('id')
            ->chunkById(100, function ($logs) use (&$count) {
                foreach ($logs as $log) {
                    $this->fail($log, 'عملیات نیمه‌تمام — احتمالاً قطع شبکه، خطای کلاینت، یا کرش قبل از اتمام');
                    $count++;
                }
            });

        return $count;
    }

    private function finish(
        ?OperationLog $log,
        string $status,
        ?string $errorMessage = null,
        array $sideEffects = [],
        array $extra = []
    ): void {
        if (! $log) {
            return;
        }

        try {
            $finishedAt = now();
            $startedAt = $log->started_at ?: $log->created_at;
            $duration = $startedAt ? (int) $startedAt->diffInMilliseconds($finishedAt) : null;

            $log->fill([
                'status' => $status,
                'error_message' => $errorMessage,
                'financial_side_effects' => $sideEffects ?: $log->financial_side_effects,
                'entity_type' => $extra['entity_type'] ?? $log->entity_type,
                'entity_id' => $extra['entity_id'] ?? $log->entity_id,
                'duration_ms' => $duration,
                'finished_at' => $finishedAt,
            ])->save();
        } catch (Throwable $e) {
            Log::warning('OperationLogger::finish failed', ['error' => $e->getMessage()]);
        }
    }

    private function detectPanel(): string
    {
        if (app()->runningInConsole()) {
            return 'console';
        }

        $path = (string) (request()?->path() ?? '');
        if (str_starts_with($path, 'admin')) {
            return 'admin';
        }
        if (str_starts_with($path, 'transport')) {
            return 'transport';
        }
        if (str_starts_with($path, 'agency') || $path === 'dashboard' || str_starts_with($path, 'dashboard')) {
            return 'agency';
        }

        $user = Auth::user();
        if ($user?->isSuperAdmin() || $user?->isAdmin()) {
            return 'admin';
        }
        if ($user?->company_id) {
            return 'transport';
        }
        if ($user?->agency_id) {
            return 'agency';
        }

        return 'system';
    }

    private function defaultRequestMeta(): array
    {
        $request = request();
        if (! $request) {
            return ['source' => 'console'];
        }

        return [
            'method' => $request->method(),
            'path' => '/'.$request->path(),
            'ip' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 255),
            'route' => optional($request->route())->getName(),
        ];
    }

    private function sanitizeMeta(array $meta): array
    {
        $deny = ['password', 'password_confirmation', 'token', 'authorization', 'card', 'cvv', 'secret'];
        foreach ($deny as $key) {
            unset($meta[$key]);
        }

        return $meta;
    }
}

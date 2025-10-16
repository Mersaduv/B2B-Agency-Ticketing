<?php

namespace App\Http\Middleware;

use App\Models\AuditLog;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class LogUserActivity
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // Only log for authenticated users
        if (Auth::check()) {
            $this->logActivity($request);
        }

        return $response;
    }

    protected function logActivity(Request $request)
    {
        $user = Auth::user();
        $action = $this->determineAction($request);

        if ($action) {
            AuditLog::create([
                'model_type' => 'App\\Models\\User',
                'model_id' => $user->id,
                'action' => $action,
                'old_values' => null,
                'new_values' => [
                    'login_time' => now()->toDateTimeString(),
                    'ip_address' => $request->ip(),
                    'user_agent' => $request->userAgent(),
                ],
                'user_id' => $user->id,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);
        }
    }

    protected function determineAction(Request $request): ?string
    {
        $route = $request->route();
        $routeName = $route ? $route->getName() : null;

        // Login actions
        if ($routeName === 'login' && $request->isMethod('post')) {
            return 'login';
        }

        // Logout actions
        if ($routeName === 'logout' && $request->isMethod('post')) {
            return 'logout';
        }

        // Impersonation actions
        if (str_contains($request->path(), 'impersonation/start')) {
            return 'impersonation_start';
        }

        if (str_contains($request->path(), 'impersonation/stop')) {
            return 'impersonation_stop';
        }

        return null;
    }
}

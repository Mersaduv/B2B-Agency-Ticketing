<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Services\SecurityService;
use App\Services\FraudDetectionService;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class WalletSecurityMiddleware
{
    private SecurityService $securityService;
    private FraudDetectionService $fraudDetectionService;

    public function __construct(
        SecurityService $securityService,
        FraudDetectionService $fraudDetectionService
    ) {
        $this->securityService = $securityService;
        $this->fraudDetectionService = $fraudDetectionService;
    }

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Only skip in local env — never gate on APP_DEBUG (dangerous in production).
        if (config('app.env') === 'local') {
            return $next($request);
        }

        // Check for suspicious request patterns
        $suspiciousCheck = $this->securityService->isSuspiciousRequest($request);

        if ($suspiciousCheck['is_suspicious']) {
            $this->logSecurityEvent('suspicious_request_blocked', $request, [
                'risk_score' => $suspiciousCheck['risk_score'],
                'flags' => $suspiciousCheck['flags'],
            ]);

            return response()->json([
                'error' => 'Request blocked due to security concerns',
                'code' => 'SECURITY_BLOCKED'
            ], 403);
        }

        // Check rate limiting
        // $ip = $this->securityService->collectSecurityData($request)['ip_address'];
        // if (!$this->securityService->checkRateLimit($ip, 'wallet_operations', 20, 60)) {
        //     $this->logSecurityEvent('rate_limit_exceeded', $request, [
        //         'ip_address' => $ip,
        //     ]);

        //     return response()->json([
        //         'error' => 'Too many requests. Please try again later.',
        //         'code' => 'RATE_LIMIT_EXCEEDED'
        //     ], 429);
        // }

        // CSRF validation is disabled globally
        // Skip CSRF validation since CSRF middleware is disabled globally
        // if (in_array($request->method(), ['POST', 'PUT', 'PATCH']) && $request->hasHeader('x-csrf-token')) {
        //     if (!$this->securityService->validateCsrfToken($request)) {
        //         $this->logSecurityEvent('csrf_token_invalid', $request, []);

        //         return response()->json([
        //             'error' => 'Invalid security token',
        //             'code' => 'CSRF_TOKEN_INVALID'
        //         ], 403);
        //     }
        // }

        // Sanitize input data
        $this->sanitizeRequestData($request);

        // Check for SQL injection and XSS attempts
        if ($this->detectMaliciousInput($request)) {
            $this->logSecurityEvent('malicious_input_detected', $request, []);

            return response()->json([
                'error' => 'Invalid input detected',
                'code' => 'MALICIOUS_INPUT'
            ], 400);
        }

        $response = $next($request);

        // Log successful request
        $this->logSecurityEvent('request_processed', $request, [
            'response_status' => $response->getStatusCode(),
        ]);

        return $response;
    }

    /**
     * Sanitize request data
     */
    private function sanitizeRequestData(Request $request): void
    {
        $input = $request->all();

        array_walk_recursive($input, function (&$value) {
            if (is_string($value)) {
                $value = $this->securityService->sanitizeInput($value);
            }
        });

        $request->merge($input);
    }

    /**
     * Detect malicious input
     */
    private function detectMaliciousInput(Request $request): bool
    {
        $input = $request->all();

        foreach ($input as $key => $value) {
            if (is_string($value)) {
                if ($this->securityService->detectSqlInjection($value)) {
                    return true;
                }

                if ($this->securityService->detectXss($value)) {
                    return true;
                }
            }
        }

        return false;
    }

    /**
     * Log security event
     */
    private function logSecurityEvent(string $action, Request $request, array $context = []): void
    {
        $securityData = $this->securityService->collectSecurityData($request);

        Log::channel('security')->warning($action, array_merge([
            'action' => $action,
            'ip_address' => $securityData['ip_address'],
            'user_agent' => $securityData['user_agent'],
            'url' => $request->fullUrl(),
            'method' => $request->method(),
            'user_id' => auth()->id(),
        ], $context));
    }
}

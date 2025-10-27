<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class SecurityService
{
    /**
     * Collect comprehensive security data from request
     */
    public function collectSecurityData(Request $request = null): array
    {
        $request = $request ?? request();

        return [
            'ip_address' => $this->getClientIp($request),
            'user_agent' => $request->userAgent(),
            'referer' => $request->header('referer'),
            'accept_language' => $request->header('accept-language'),
            'accept_encoding' => $request->header('accept-encoding'),
            'connection' => $request->header('connection'),
            'x_forwarded_for' => $request->header('x-forwarded-for'),
            'x_real_ip' => $request->header('x-real-ip'),
            'timestamp' => now()->toISOString(),
            'session_id' => $request->hasSession() ? $request->session()->getId() : null,
            'csrf_token' => $request->header('x-csrf-token'),
        ];
    }

    /**
     * Get real client IP address
     */
    private function getClientIp(Request $request): string
    {
        $ipKeys = [
            'HTTP_CF_CONNECTING_IP',     // Cloudflare
            'HTTP_CLIENT_IP',
            'HTTP_X_FORWARDED_FOR',
            'HTTP_X_FORWARDED',
            'HTTP_X_CLUSTER_CLIENT_IP',
            'HTTP_FORWARDED_FOR',
            'HTTP_FORWARDED',
            'REMOTE_ADDR'
        ];

        foreach ($ipKeys as $key) {
            if (array_key_exists($key, $_SERVER) === true) {
                $ip = $_SERVER[$key];
                if (strpos($ip, ',') !== false) {
                    $ip = explode(',', $ip)[0];
                }
                $ip = trim($ip);
                if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE)) {
                    return $ip;
                }
            }
        }

        return $request->ip();
    }

    /**
     * Check if IP is blacklisted
     */
    public function isIpBlacklisted(string $ip): bool
    {
        $blacklistedIps = Cache::get('blacklisted_ips', []);
        return in_array($ip, $blacklistedIps);
    }

    /**
     * Check rate limiting for IP
     */
    public function checkRateLimit(string $ip, string $action, int $maxAttempts = 10, int $decayMinutes = 60): bool
    {
        $key = "rate_limit:{$action}:{$ip}";
        $attempts = Cache::get($key, 0);

        if ($attempts >= $maxAttempts) {
            return false;
        }

        Cache::put($key, $attempts + 1, now()->addMinutes($decayMinutes));
        return true;
    }

    /**
     * Check if request is suspicious
     */
    public function isSuspiciousRequest(Request $request): array
    {
        $flags = [];
        $riskScore = 0;

        // Check for missing or suspicious headers
        if (!$request->userAgent()) {
            $flags[] = 'missing_user_agent';
            $riskScore += 20;
        }

        if (!$request->header('accept')) {
            $flags[] = 'missing_accept_header';
            $riskScore += 10;
        }

        // Check for bot-like user agents
        $userAgent = $request->userAgent();
        $botPatterns = [
            '/bot/i', '/crawler/i', '/spider/i', '/scraper/i',
            '/curl/i', '/wget/i', '/python/i', '/java/i'
        ];

        foreach ($botPatterns as $pattern) {
            if (preg_match($pattern, $userAgent)) {
                $flags[] = 'bot_user_agent';
                $riskScore += 30;
                break;
            }
        }

        // Check for suspicious IP patterns
        $ip = $this->getClientIp($request);
        if ($this->isIpBlacklisted($ip)) {
            $flags[] = 'blacklisted_ip';
            $riskScore += 50;
        }

        // Check for rapid requests
        // if (!$this->checkRateLimit($ip, 'general', 100, 60)) {
        //     $flags[] = 'rate_limit_exceeded';
        //     $riskScore += 40;
        // }

        // Check for suspicious referer
        $referer = $request->header('referer');
        if ($referer && !$this->isValidReferer($referer)) {
            $flags[] = 'suspicious_referer';
            $riskScore += 15;
        }

        return [
            'is_suspicious' => $riskScore >= 50,
            'risk_score' => min($riskScore, 100),
            'flags' => $flags,
        ];
    }

    /**
     * Validate referer
     */
    private function isValidReferer(string $referer): bool
    {
        $validDomains = [
            config('app.url'),
            'localhost',
            '127.0.0.1',
        ];

        $parsedUrl = parse_url($referer);
        if (!$parsedUrl || !isset($parsedUrl['host'])) {
            return false;
        }

        foreach ($validDomains as $domain) {
            if (str_contains($parsedUrl['host'], $domain)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Generate secure token
     */
    public function generateSecureToken(int $length = 64): string
    {
        return bin2hex(random_bytes($length / 2));
    }

    /**
     * Validate CSRF token
     */
    public function validateCsrfToken(Request $request): bool
    {
        $token = $request->header('x-csrf-token') ?? $request->input('_token');
        $sessionToken = session()->token();
        
        // Both tokens must be strings for hash_equals
        if (!$sessionToken || !$token) {
            return false;
        }
        
        return hash_equals($sessionToken, $token);
    }

    /**
     * Log security event
     */
    public function logSecurityEvent(string $level, string $message, array $context = []): void
    {
        Log::channel('security')->{$level}($message, $context);
    }

    /**
     * Check for SQL injection patterns
     */
    public function detectSqlInjection(string $input): bool
    {
        $patterns = [
            '/(\bunion\b.*\bselect\b)/i',
            '/(\bselect\b.*\bfrom\b)/i',
            '/(\binsert\b.*\binto\b)/i',
            '/(\bupdate\b.*\bset\b)/i',
            '/(\bdelete\b.*\bfrom\b)/i',
            '/(\bdrop\b.*\btable\b)/i',
            '/(\balter\b.*\btable\b)/i',
            '/(\bexec\b|\bexecute\b)/i',
            '/(\bscript\b)/i',
            '/(\bjavascript\b)/i',
            '/(\bonload\b|\bonerror\b)/i',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $input)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Check for XSS patterns
     */
    public function detectXss(string $input): bool
    {
        $patterns = [
            '/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/i',
            '/<iframe\b[^>]*>/i',
            '/<object\b[^>]*>/i',
            '/<embed\b[^>]*>/i',
            '/<link\b[^>]*>/i',
            '/<meta\b[^>]*>/i',
            '/javascript:/i',
            '/vbscript:/i',
            '/onload\s*=/i',
            '/onerror\s*=/i',
            '/onclick\s*=/i',
        ];

        foreach ($patterns as $pattern) {
            if (preg_match($pattern, $input)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Sanitize input
     */
    public function sanitizeInput(string $input): string
    {
        // Remove null bytes
        $input = str_replace("\0", '', $input);

        // Remove control characters except newlines and tabs
        $input = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', '', $input);

        // Trim whitespace
        $input = trim($input);

        return $input;
    }
}

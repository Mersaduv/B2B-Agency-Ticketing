<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class CheckTransportVerification
{
    /**
     * Paths that require company verification before access.
     */
    private array $verificationRequiredPrefixes = [
        'transport/terminals',
        'transport/fleet',
        'transport/routes',
        'transport/trips',
        'transport/schedules',
        'transport/planning',
        'transport/inventory',
        'transport/pricing',
        'transport/integration',
        'transport/operations',
        'transport/finance',
        'transport/reports',
        'transport/compliance',
        'transport/staff',
        'transport/settings',
    ];

    /**
     * Exact paths always allowed (dashboard + verification flow).
     */
    private array $verificationExemptExactPaths = [
        'transport',
        'transport/staff/verification',
        'transport/verification',
        'profile',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        if (! Auth::check()) {
            return redirect()->route('login');
        }

        $user = Auth::user();
        $user->loadMissing(['roles', 'company']);

        if (! $user->isTransportUser()) {
            return $next($request);
        }

        $company = $user->company;

        if (! $company) {
            Auth::logout();

            return redirect()->route('login')->withErrors([
                'email' => 'شرکت یافت نشد.',
            ]);
        }

        $currentPath = trim($request->path(), '/');

        if (in_array($currentPath, $this->verificationExemptExactPaths, true)) {
            return $next($request);
        }

        $requiresVerification = false;
        foreach ($this->verificationRequiredPrefixes as $prefix) {
            if ($currentPath === $prefix || str_starts_with($currentPath, $prefix.'/')) {
                $requiresVerification = true;
                break;
            }
        }

        if ($requiresVerification && ! $company->isVerificationApproved()) {
            return redirect()->route('transport.staff.verification')->with([
                'warning' => 'برای دسترسی به این بخش، ابتدا باید مدارک احراز هویت خود را ارسال کنید.',
                'verification_status' => $company->verification_status,
            ]);
        }

        return $next($request);
    }
}

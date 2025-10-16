<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class CheckTransportVerification
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (!Auth::check()) {
            return redirect()->route('login');
        }

        $user = Auth::user();

        // Only apply to transport users
        if (!$user->isTransportUser()) {
            return $next($request);
        }

        $company = $user->company;

        if (!$company) {
            Auth::logout();
            return redirect()->route('login')->withErrors([
                'email' => 'شرکت یافت نشد.'
            ]);
        }

        // Check verification status for transport operations
        $currentPath = $request->path();
        $verificationRequiredPaths = [
            'transport/fleet',
            'transport/routes',
            'transport/trips',
            'transport/bookings',
            'transport/reports',
            'transport/compliance',
            'transport/settings'
        ];

        // Allow access to verification page and dashboard even if verification is not approved
        $verificationExemptPaths = [
            'transport/staff/verification',
            'transport/verification', // backward compatibility
            'transport',
            'profile'
        ];

        $isVerificationRequired = false;
        foreach ($verificationRequiredPaths as $path) {
            if (str_starts_with($currentPath, $path)) {
                $isVerificationRequired = true;
                break;
            }
        }

        $isVerificationExempt = false;
        foreach ($verificationExemptPaths as $path) {
            if (str_starts_with($currentPath, $path)) {
                $isVerificationExempt = true;
                break;
            }
        }

        // If verification is required and not approved, redirect to verification page
        if ($isVerificationRequired && !$isVerificationExempt && !$company->isVerificationApproved()) {
            return redirect()->route('transport.staff.verification')->with([
                'warning' => 'برای دسترسی به این بخش، ابتدا باید مدارک احراز هویت خود را ارسال کنید.',
                'verification_status' => $company->verification_status
            ]);
        }

        return $next($request);
    }
}

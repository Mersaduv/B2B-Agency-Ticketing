<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class CheckAgencyVerification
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

        // Only apply to agency users
        if (!$user->isAgencyUser()) {
            return $next($request);
        }

        $agency = $user->agency;

        if (!$agency) {
            Auth::logout();
            return redirect()->route('login')->withErrors([
                'email' => 'آژانس یافت نشد.'
            ]);
        }

        // Check KYC status for agency operations
        $currentPath = $request->path();
        $kycRequiredPaths = [
            'agency/bookings',
            'agency/wallet',
            'agency/trips',
            'agency/users',
            'agency/staff',
            'agency/permissions',
            'agency/reports',
            'agency/support',
            'agency/settings'
        ];

        // Allow access to KYC page and dashboard even if KYC is not approved
        $kycExemptPaths = [
            'agency/kyc',
            'agency/profile',
            'dashboard',
            'profile'
        ];

        $isKycRequired = false;
        foreach ($kycRequiredPaths as $path) {
            if (str_starts_with($currentPath, $path)) {
                $isKycRequired = true;
                break;
            }
        }

        $isKycExempt = $currentPath === 'agency';
        foreach ($kycExemptPaths as $path) {
            if ($currentPath === $path || str_starts_with($currentPath, $path.'/')) {
                $isKycExempt = true;
                break;
            }
        }

        // If KYC is required and not approved, redirect to KYC page
        if ($isKycRequired && !$isKycExempt && !$agency->isKycApproved()) {
            return redirect()->route('agency.kyc.index')->with([
                'warning' => 'برای دسترسی به این بخش، ابتدا باید مدارک احراز هویت خود را ارسال کنید.',
                'kyc_status' => $agency->kyc_status
            ]);
        }

        return $next($request);
    }
}

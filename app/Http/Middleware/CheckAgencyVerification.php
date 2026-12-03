<?php

namespace App\Http\Middleware;

use App\Support\AgencyAccess;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class CheckAgencyVerification
{
    /**
     * Enforce agency panel security:
     * - rejected/suspended → logout
     * - KYC not approved → only allowlist (dashboard/kyc/profile/logout + KYC uploads/cities)
     * - JSON/XHR gets 403 instead of HTML redirect
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! Auth::check()) {
            return redirect()->route('login');
        }

        $user = Auth::user();

        if (! $user->isAgencyUser()) {
            return $next($request);
        }

        $agency = $user->agency;

        if (! $agency) {
            Auth::logout();

            return redirect()->route('login')->withErrors([
                'email' => 'آژانس یافت نشد.',
            ]);
        }

        if (! AgencyAccess::canEnterPanel($agency)) {
            Auth::logout();

            $message = $agency->status === 'suspended'
                ? 'آژانس شما تعلیق شده است. با پشتیبانی تماس بگیرید.'
                : 'آژانس شما رد شده است. با پشتیبانی تماس بگیرید.';

            return redirect()->route('login')->withErrors([
                'email' => $message,
            ]);
        }

        if (AgencyAccess::canOperate($agency)) {
            return $next($request);
        }

        // Locked: only allowlisted endpoints.
        if (AgencyAccess::isRequestAllowedWithoutKyc($request)) {
            return $next($request);
        }

        $message = 'پنل در حالت «'.AgencyAccess::kycStatusLabel($agency).'» قفل است. ابتدا احراز هویت را تکمیل کنید.';

        if ($request->expectsJson() || $request->header('X-Inertia') || $request->ajax()) {
            if ($request->header('X-Inertia')) {
                return redirect()->route('agency.kyc.index')->with([
                    'warning' => $message,
                    'kyc_status' => $agency->kyc_status,
                ]);
            }

            return response()->json([
                'message' => $message,
                'code' => 'AGENCY_KYC_LOCKED',
                'kyc_status' => $agency->kyc_status,
            ], 403);
        }

        return redirect()->route('agency.kyc.index')->with([
            'warning' => $message,
            'kyc_status' => $agency->kyc_status,
        ]);
    }
}

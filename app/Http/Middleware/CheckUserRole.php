<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class CheckUserRole
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        if (!Auth::check()) {
            return redirect()->route('login');
        }

        $user = Auth::user();

        // Check if user is active
        if (!$user->isActive()) {
            Auth::logout();
            return redirect()->route('login')->withErrors([
                'email' => 'حساب کاربری شما غیرفعال است.'
            ]);
        }

        // Check if user has required role (check both old role field and new roles system)
        $hasRole = false;

        // Check old role field for backward compatibility
        if (in_array($user->role, $roles)) {
            $hasRole = true;
        }

        // Check new roles system
        foreach ($roles as $role) {
            // Map English role names to Persian display names
            $roleMapping = [
                'admin' => 'مدیر سیستم',
                'super_admin' => 'مدیر کل سیستم',
                'agency_manager' => 'مدیر آژانس',
                'agency_agent' => 'کارمند آژانس',
                'agency_counter' => 'صندوق‌دار',
                'transport_admin' => 'مدیر شرکت حمل‌ونقل',
                'transport_manager' => 'مدیر عملیات حمل‌ونقل',
            ];

            $roleDisplayName = $roleMapping[$role] ?? $role;

            if ($user->hasRole($roleDisplayName)) {
                $hasRole = true;
                break;
            }
        }

        // Special case: super_admin has access to admin routes
        if ($user->hasRole('مدیر کل سیستم') && in_array('admin', $roles)) {
            $hasRole = true;
        }

        // Special case: super_admin has access to all routes
        if ($user->hasRole('مدیر کل سیستم')) {
            $hasRole = true;
        }

        if (!$hasRole) {
            abort(403, 'شما دسترسی لازم برای این صفحه را ندارید.');
        }

        // For agency users, check if their agency is approved
        if ($user->isAgencyUser() && !$user->canAccessAgency()) {
            Auth::logout();
            return redirect()->route('login')->withErrors([
                'email' => 'آژانس شما هنوز تایید نشده است.'
            ]);
        }

        return $next($request);
    }
}

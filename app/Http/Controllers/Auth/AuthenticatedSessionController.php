<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Display the login view.
     */
    public function create(): Response
    {
        return Inertia::render('Auth/Login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => session('status'),
        ]);
    }

    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): RedirectResponse
    {
        $request->authenticate();

        $request->session()->regenerate();

        // Check user role and redirect accordingly
        $user = Auth::user();

        // Update last login time
        $user->updateLastLogin();

        // Check if user is active
        if (!$user->isActive()) {
            Auth::logout();
            return redirect()->route('login')->withErrors([
                'email' => 'حساب کاربری شما غیرفعال است.'
            ]);
        }

        // Redirect based on role
        if ($user->isSuperAdmin() || $user->isAdmin()) {
            return redirect()->intended(route('admin.dashboard', absolute: false));
        } elseif ($user->isAgencyUser()) {
            return redirect()->intended(route('dashboard', absolute: false));
        } elseif ($user->isTransportUser()) {
            return redirect()->intended(route('transport.dashboard', absolute: false));
        } else {
            // Logout user if they don't have proper role
            Auth::logout();
            return redirect()->route('login')->withErrors([
                'email' => 'شما دسترسی لازم برای ورود به سیستم را ندارید.'
            ]);
        }
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return redirect('/');
    }
}

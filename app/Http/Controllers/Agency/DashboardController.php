<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        $agency = $user->agency;

        $bookingQuery = $agency
            ? Booking::query()->where('agency_id', $agency->id)
            : Booking::query()->whereRaw('1 = 0');

        $stats = [
            'totalUsers' => $agency ? $agency->users()->count() : 0,
            'activeUsers' => $agency ? $agency->users()->where('status', 'active')->count() : 0,
            'totalStaff' => $agency ? $agency->users()->count() : 0,
            'totalTickets' => (clone $bookingQuery)->where('status', '!=', 'cancelled')->count(),
            'todayTickets' => (clone $bookingQuery)->whereDate('created_at', today())->where('status', '!=', 'cancelled')->count(),
            'walletBalance' => $agency?->wallet_balance ?? 0,
        ];

        return Inertia::render('Agency/Dashboard', [
            'agency' => $agency,
            'stats' => $stats,
        ]);
    }
}

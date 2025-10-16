<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        $agency = $user->agency;

        // Get basic stats
        $stats = [
            'totalUsers' => $user->agency ? $user->agency->users()->count() : 0,
            'activeUsers' => $user->agency ? $user->agency->users()->where('status', 'active')->count() : 0,
            'totalStaff' => 0, // You can implement this based on your staff model
            'totalTickets' => 0, // You can implement this based on your booking model
            'recentUsers' => $user->agency ? $user->agency->users()->latest()->limit(5)->get() : [],
        ];

        return Inertia::render('Agency/Dashboard', [
            'agency' => $agency,
            'stats' => $stats,
        ]);
    }
}

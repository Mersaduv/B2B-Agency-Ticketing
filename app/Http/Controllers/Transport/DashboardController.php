<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        $company = $user->company;

        // Get basic stats
        $stats = [
            'activeTrips' => 0, // You can implement this based on your trip model
            'occupancyRate' => 0, // You can implement this based on your booking model
            'todayRevenue' => 0, // You can implement this based on your booking model
            'totalTickets' => 0, // You can implement this based on your booking model
        ];

        return Inertia::render('Transport/Dashboard', [
            'company' => $company,
            'stats' => $stats,
        ]);
    }
}

<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Agency;
use App\Models\Booking;
use App\Models\Company;
use App\Models\TopupRequest;
use App\Models\Trip;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $pendingKyc = Agency::query()
            ->whereIn('kyc_status', ['pending', 'under_review'])
            ->count();

        $pendingVerification = Company::query()
            ->where('type', 'transport')
            ->whereIn('verification_status', ['pending', 'under_review'])
            ->count();

        $pendingTopups = TopupRequest::query()
            ->where('status', 'pending')
            ->count();

        $todayBookings = Booking::query()
            ->whereDate('created_at', today())
            ->where('status', '!=', 'cancelled')
            ->count();

        $upcomingTrips = Trip::query()
            ->whereDate('departure_date', '>=', today())
            ->where('status', '!=', 'cancelled')
            ->count();

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'agencies' => Agency::count(),
                'pendingKyc' => $pendingKyc,
                'companies' => Company::where('type', 'transport')->count(),
                'pendingVerification' => $pendingVerification,
                'pendingTopups' => $pendingTopups,
                'todayBookings' => $todayBookings,
                'upcomingTrips' => $upcomingTrips,
            ],
        ]);
    }
}

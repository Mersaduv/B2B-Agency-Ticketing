<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use App\Models\Trip;
use App\Models\Vehicle;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        $company = $user->company;
        $companyId = $user->company_id;

        $activeTrips = Trip::query()
            ->where('company_id', $companyId)
            ->whereDate('departure_date', '>=', today())
            ->where('status', '!=', 'cancelled')
            ->count();

        $capacity = Trip::query()
            ->where('company_id', $companyId)
            ->whereDate('departure_date', '>=', today())
            ->sum('total_seats');

        $available = Trip::query()
            ->where('company_id', $companyId)
            ->whereDate('departure_date', '>=', today())
            ->sum('available_seats');

        $occupancyRate = $capacity > 0
            ? round((($capacity - $available) / $capacity) * 100, 1)
            : 0;

        $todayRevenue = Booking::query()
            ->whereHas('trip', fn ($q) => $q->where('company_id', $companyId))
            ->whereDate('created_at', today())
            ->where('status', '!=', 'cancelled')
            ->sum('final_amount');

        $totalTickets = Booking::query()
            ->whereHas('trip', fn ($q) => $q->where('company_id', $companyId))
            ->where('status', '!=', 'cancelled')
            ->count();

        $upcomingTrips = Trip::query()
            ->with(['route.originCity', 'route.destinationCity', 'vehicle'])
            ->where('company_id', $companyId)
            ->whereDate('departure_date', '>=', today())
            ->where('status', '!=', 'cancelled')
            ->orderBy('departure_date')
            ->orderBy('departure_time')
            ->limit(8)
            ->get();

        return Inertia::render('Transport/Dashboard', [
            'company' => $company,
            'stats' => [
                'activeTrips' => $activeTrips,
                'occupancyRate' => $occupancyRate,
                'todayRevenue' => $todayRevenue,
                'totalTickets' => $totalTickets,
                'vehicles' => Vehicle::where('company_id', $companyId)->count(),
            ],
            'upcomingTrips' => $upcomingTrips,
        ]);
    }
}

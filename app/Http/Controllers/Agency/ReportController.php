<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\Booking;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class ReportController extends Controller
{
    public function index(Request $request)
    {
        $agencyId = Auth::user()->agency_id;
        $dateFrom = $request->input('date_from', today()->subDays(13)->toDateString());
        $dateTo = $request->input('date_to', today()->toDateString());

        $query = Booking::query()
            ->where('agency_id', $agencyId)
            ->whereDate('booking_date', '>=', $dateFrom)
            ->whereDate('booking_date', '<=', $dateTo);

        $stats = [
            'total' => (clone $query)->count(),
            'confirmed' => (clone $query)->where('status', 'confirmed')->count(),
            'cancelled' => (clone $query)->where('status', 'cancelled')->count(),
            'completed' => (clone $query)->where('status', 'completed')->count(),
            'pending' => (clone $query)->where('status', 'pending')->count(),
            'revenue' => (clone $query)->where('status', '!=', 'cancelled')->sum('final_amount'),
            'today' => Booking::where('agency_id', $agencyId)->whereDate('booking_date', today())->count(),
        ];

        $dailyRevenue = [];
        $start = \Carbon\Carbon::parse($dateFrom);
        $end = \Carbon\Carbon::parse($dateTo);
        for ($date = $start->copy(); $date->lte($end); $date->addDay()) {
            $dayQuery = Booking::where('agency_id', $agencyId)->whereDate('booking_date', $date);
            $dailyRevenue[] = [
                'date' => $date->toDateString(),
                'amount' => (float) (clone $dayQuery)->where('status', '!=', 'cancelled')->sum('final_amount'),
                'count' => (clone $dayQuery)->count(),
            ];
        }

        $statusBreakdown = Booking::query()
            ->select('status', DB::raw('COUNT(*) as count'))
            ->where('agency_id', $agencyId)
            ->whereDate('booking_date', '>=', $dateFrom)
            ->whereDate('booking_date', '<=', $dateTo)
            ->groupBy('status')
            ->pluck('count', 'status');

        $recent = Booking::with(['trip.route.originCity', 'trip.route.destinationCity'])
            ->where('agency_id', $agencyId)
            ->whereDate('booking_date', '>=', $dateFrom)
            ->whereDate('booking_date', '<=', $dateTo)
            ->latest('booking_date')
            ->limit(25)
            ->get();

        return Inertia::render('Agency/Reports/Index', [
            'stats' => $stats,
            'recent' => $recent,
            'dailyRevenue' => $dailyRevenue,
            'statusBreakdown' => $statusBreakdown,
            'filters' => [
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
            ],
        ]);
    }
}

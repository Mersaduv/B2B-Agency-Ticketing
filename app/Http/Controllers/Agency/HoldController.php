<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\TripSeat;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class HoldController extends Controller
{
    public function index()
    {
        $agencyId = Auth::user()->agency_id;

        $holds = TripSeat::with(['trip.route.originCity', 'trip.route.destinationCity'])
            ->where('held_by_agency_id', $agencyId)
            ->where('status', 'hold')
            ->orderBy('hold_expires_at')
            ->get();

        return Inertia::render('Agency/Bookings/Holds', [
            'holds' => $holds,
        ]);
    }
}

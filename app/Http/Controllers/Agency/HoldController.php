<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\TripSeat;
use App\Support\PageLoadPolicy;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class HoldController extends Controller
{
    public function index(Request $request)
    {
        $agencyId = Auth::user()->agency_id;

        $holds = TripSeat::query()
            ->select([
                'id', 'trip_id', 'seat_no', 'status', 'hold_token', 'hold_expires_at',
                'held_by_agency_id', 'booking_id',
            ])
            ->with([
                'trip:id,route_id,departure_date,departure_time',
                'trip.route:id,origin_city_id,destination_city_id',
                'trip.route.originCity:id,name',
                'trip.route.destinationCity:id,name',
            ])
            ->where('held_by_agency_id', $agencyId)
            ->where('status', 'hold')
            ->whereNull('booking_id')
            ->orderBy('hold_expires_at')
            ->paginate(PageLoadPolicy::LIST_PAGE_SIZE)
            ->withQueryString();

        return Inertia::render('Agency/Bookings/Holds', [
            'holds' => $holds,
        ]);
    }
}

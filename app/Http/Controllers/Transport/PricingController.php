<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\TripSchedule;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class PricingController extends Controller
{
    public function baseFares()
    {
        $schedules = TripSchedule::with(['route.originCity', 'route.destinationCity'])
            ->where('operator_id', Auth::user()->company_id)
            ->orderByDesc('id')
            ->get();

        return Inertia::render('Transport/Pricing/BaseFares', ['schedules' => $schedules]);
    }

    public function dynamic()
    {
        return $this->baseFares();
    }

    public function discounts()
    {
        return $this->baseFares();
    }

    public function commission()
    {
        return $this->baseFares();
    }
}

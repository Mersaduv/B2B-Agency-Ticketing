<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PricingController extends Controller
{
    public function baseFares()
    {
        return Inertia::render('Transport/Pricing/BaseFares');
    }

    public function dynamic()
    {
        return Inertia::render('Transport/Pricing/Dynamic');
    }

    public function discounts()
    {
        return Inertia::render('Transport/Pricing/Discounts');
    }

    public function commission()
    {
        return Inertia::render('Transport/Pricing/Commission');
    }
}

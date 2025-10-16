<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ReportController extends Controller
{
    public function occupancy()
    {
        return Inertia::render('Transport/Reports/Occupancy');
    }

    public function revenue()
    {
        return Inertia::render('Transport/Reports/Revenue');
    }

    public function driverPerformance()
    {
        return Inertia::render('Transport/Reports/DriverPerformance');
    }

    public function export()
    {
        return Inertia::render('Transport/Reports/Export');
    }
}

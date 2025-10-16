<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;

class OperationsController extends Controller
{
    public function checkin()
    {
        return Inertia::render('Transport/Operations/Checkin');
    }

    public function delays()
    {
        return Inertia::render('Transport/Operations/Delays');
    }

    public function incidents()
    {
        return Inertia::render('Transport/Operations/Incidents');
    }

    public function mobileApp()
    {
        return Inertia::render('Transport/Operations/MobileApp');
    }
}

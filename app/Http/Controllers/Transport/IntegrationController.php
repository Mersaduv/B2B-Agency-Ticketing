<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;

class IntegrationController extends Controller
{
    public function apiKeys()
    {
        return Inertia::render('Transport/Integration/ApiKeys');
    }

    public function channels()
    {
        return Inertia::render('Transport/Integration/Channels');
    }

    public function syncLogs()
    {
        return Inertia::render('Transport/Integration/SyncLogs');
    }
}

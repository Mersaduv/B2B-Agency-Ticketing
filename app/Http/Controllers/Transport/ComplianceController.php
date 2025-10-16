<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ComplianceController extends Controller
{
    public function certificates()
    {
        return Inertia::render('Transport/Compliance/Certificates');
    }

    public function auditTrail()
    {
        return Inertia::render('Transport/Compliance/AuditTrail');
    }
}

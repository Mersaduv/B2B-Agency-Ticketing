<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FinanceController extends Controller
{
    public function salesDashboard()
    {
        return Inertia::render('Transport/Finance/SalesDashboard');
    }

    public function payouts()
    {
        return Inertia::render('Transport/Finance/Payouts');
    }

    public function invoices()
    {
        return Inertia::render('Transport/Finance/Invoices');
    }

    public function refunds()
    {
        return Inertia::render('Transport/Finance/Refunds');
    }
}

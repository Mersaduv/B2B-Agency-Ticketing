<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Agency;
use App\Models\Booking;
use App\Models\Company;
use Inertia\Inertia;

class FinanceController extends Controller
{
    public function settlements()
    {
        $rows = Booking::query()
            ->where('status', '!=', 'cancelled')
            ->whereNotNull('operator_id')
            ->selectRaw('operator_id, COUNT(*) as tickets, SUM(final_amount) as amount')
            ->groupBy('operator_id')
            ->get()
            ->map(function ($row) {
                $company = Company::find($row->operator_id);

                return [
                    'company_id' => $row->operator_id,
                    'name' => $company?->name ?? 'نامشخص',
                    'tickets' => $row->tickets,
                    'amount' => $row->amount,
                ];
            });

        return Inertia::render('Admin/Finance/Settlements', [
            'rows' => $rows,
        ]);
    }

    public function reconciliation()
    {
        $agencies = Agency::query()->get()->map(function (Agency $agency) {
            $credits = $agency->walletTransactions()->where('type', 'credit')->where('status', 'completed')->sum('amount');
            $debits = $agency->walletTransactions()->where('type', 'debit')->where('status', 'completed')->sum('amount');

            return [
                'id' => $agency->id,
                'name' => $agency->name,
                'wallet_balance' => (float) $agency->wallet_balance,
                'calculated' => (float) $credits - (float) $debits,
            ];
        });

        return Inertia::render('Admin/Finance/Reconciliation', [
            'agencies' => $agencies,
        ]);
    }
}

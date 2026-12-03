<?php

require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use App\Models\Agency;
use App\Models\Booking;
use App\Models\Company;
use App\Models\Manifest;
use App\Models\SettlementRun;
use App\Models\TopupRequest;
use App\Models\Trip;
use App\Models\WalletTransaction;
use Database\Seeders\Coordinated\IntegrityVerifier;
use Illuminate\Support\Facades\DB;

$errors = [];
$verifier = new IntegrityVerifier;

$agencies = Agency::whereIn('email', [
    'agency@test.com',
    'herat-agency@test.com',
    'mazar-agency@test.com',
])->get();

$errors = array_merge($errors, $verifier->verifyWallets($agencies));
$errors = array_merge($errors, $verifier->verifyGlobal());

for ($o = -14; $o <= 14; $o++) {
    $day = today()->addDays($o)->toDateString();
    $errors = array_merge($errors, array_map(fn ($e) => "{$day}: {$e}", $verifier->verifyDay($day)));
}

// Settlement math — همان فرمول SettlementService
foreach (SettlementRun::all() as $run) {
    $linked = Booking::where('settlement_run_id', $run->id)->get();
    $paid = $linked->filter(fn ($b) => $b->payment_status === 'completed'
        && in_array($b->status, ['confirmed', 'completed'], true));
    $refunded = $linked->filter(fn ($b) => $b->status === 'cancelled'
        && in_array($b->payment_status, ['completed', 'refunded'], true)
        && (float) $b->refund_amount > 0);

    $gross = round((float) $paid->sum('final_amount'), 2);
    $commission = round((float) $paid->sum('agency_commission'), 2);
    $refunds = round((float) $refunded->sum('refund_amount'), 2);
    $net = round($gross - $commission - $refunds, 2);

    if ((int) $run->tickets !== $paid->count()) {
        $errors[] = "settlement {$run->id}: tickets mismatch {$run->tickets} vs {$paid->count()}";
    }
    if (abs($gross - (float) $run->gross_amount) > 0.01) {
        $errors[] = "settlement {$run->id}: gross mismatch {$gross} vs {$run->gross_amount}";
    }
    if (abs($commission - (float) $run->commission_amount) > 0.01) {
        $errors[] = "settlement {$run->id}: commission mismatch";
    }
    if (abs($refunds - (float) $run->refund_amount) > 0.01) {
        $errors[] = "settlement {$run->id}: refund mismatch {$refunds} vs {$run->refund_amount}";
    }
    if (abs($net - (float) $run->net_amount) > 0.01) {
        $errors[] = "settlement {$run->id}: net mismatch";
    }
}

// Commission identity on paid bookings
$badCommission = Booking::query()
    ->whereIn('status', ['confirmed', 'completed'])
    ->where('payment_status', 'completed')
    ->whereRaw('ABS((agency_commission + company_commission) - final_amount) > 0.02')
    ->count();
if ($badCommission > 0) {
    $errors[] = "commission split mismatch on {$badCommission} bookings";
}

$company = Company::where('email', 'transport@test.com')->first();
$summary = [
    'users' => DB::table('users')->count(),
    'agencies' => Agency::count(),
    'companies' => Company::count(),
    'cities' => DB::table('cities')->count(),
    'perf_cities' => DB::table('cities')->where('name', 'like', 'PerfCity%')->count(),
    'trips' => Trip::where('company_id', $company?->id)->count(),
    'future_trips' => Trip::where('company_id', $company?->id)->whereDate('departure_date', '>=', today())->count(),
    'past_trips' => Trip::where('company_id', $company?->id)->whereDate('departure_date', '<', today())->count(),
    'bookings' => Booking::count(),
    'wallet_tx' => WalletTransaction::count(),
    'topups' => TopupRequest::count(),
    'settlements' => SettlementRun::count(),
    'manifests' => Manifest::count(),
    'main_wallet' => Agency::where('email', 'agency@test.com')->value('wallet_balance'),
];

echo "SUMMARY\n";
foreach ($summary as $k => $v) {
    echo "{$k}\t{$v}\n";
}

echo "\nERRORS: ".count($errors)."\n";
foreach ($errors as $e) {
    echo " - {$e}\n";
}

exit(count($errors) ? 1 : 0);

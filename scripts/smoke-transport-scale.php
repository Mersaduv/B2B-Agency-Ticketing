<?php

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$u = App\Models\User::query()->whereNotNull('company_id')->where('status', 'active')
    ->whereHas('company', fn ($q) => $q->where('verification_status', 'approved'))->first();

if (! $u) {
    echo "NO USER\n";
    exit(1);
}

auth()->login($u);
$cid = (int) $u->company_id;
$from = now()->subDays(30)->toDateString();
$to = now()->toDateString();

$t0 = microtime(true);
$s = App\Support\TransportDbRoutines::bookingSummary($cid, $from, $to);
echo 'summary tickets='.$s['tickets'].' revenue='.$s['gross_revenue'].' in '.round((microtime(true) - $t0) * 1000)."ms\n";

$t0 = microtime(true);
$d = App\Support\TransportDbRoutines::dailyRevenue($cid, now()->subDays(13)->toDateString(), $to);
echo 'daily rows='.count($d).' in '.round((microtime(true) - $t0) * 1000)."ms\n";

$t0 = microtime(true);
$a = App\Support\TransportDbRoutines::agencyPerformance($cid, $from, $to);
echo 'agencies='.count($a).' in '.round((microtime(true) - $t0) * 1000)."ms\n";

$t0 = microtime(true);
$seat = App\Support\TransportDbRoutines::upcomingSeatStatusCounts($cid);
echo 'seat statuses='.json_encode($seat).' in '.round((microtime(true) - $t0) * 1000)."ms\n";

$req = Illuminate\Http\Request::create('/transport/pricing/commission', 'GET');
$req->setUserResolver(fn () => $u);
app()->instance('request', $req);

$controllers = [
    'commission' => [App\Http\Controllers\Transport\PricingController::class, 'commission'],
    'occupancy' => [App\Http\Controllers\Transport\ReportController::class, 'occupancy'],
    'crm' => [App\Http\Controllers\Transport\CrmController::class, 'agencies'],
    'terminals' => [App\Http\Controllers\Transport\TerminalController::class, 'index'],
    'vehicles' => [App\Http\Controllers\Transport\FleetController::class, 'vehicles'],
    'drivers' => [App\Http\Controllers\Transport\FleetController::class, 'drivers'],
    'staff' => [App\Http\Controllers\Transport\StaffController::class, 'index'],
    'holds' => [App\Http\Controllers\Transport\InventoryController::class, 'holdRules'],
    'blocked' => [App\Http\Controllers\Transport\InventoryController::class, 'blockedSeats'],
    'sales' => [App\Http\Controllers\Transport\FinanceController::class, 'salesDashboard'],
    'dash' => [App\Http\Controllers\Transport\DashboardController::class, 'index'],
    'revenue' => [App\Http\Controllers\Transport\ReportController::class, 'revenue'],
    'reportAgencies' => [App\Http\Controllers\Transport\ReportController::class, 'agencies'],
];

foreach ($controllers as $name => [$class, $method]) {
    $t0 = microtime(true);
    try {
        app($class)->{$method}($req);
        echo 'OK '.$name.' '.round((microtime(true) - $t0) * 1000)."ms\n";
    } catch (Throwable $e) {
        echo 'FAIL '.$name.' '.$e->getMessage().' at '.basename($e->getFile()).':'.$e->getLine()."\n";
    }
}

<?php

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$admin = App\Models\User::query()
    ->where('status', 'active')
    ->where(function ($q) {
        $q->whereIn('role', ['super_admin', 'admin', 'platform_admin'])
            ->orWhere('email', 'like', '%admin%');
    })
    ->first();

$agencyUser = App\Models\User::query()->whereNotNull('agency_id')->where('status', 'active')->first();

echo 'admin='.($admin?->id ?: 'none').' agencyUser='.($agencyUser?->id ?: 'none')."\n";

$from = now()->subDays(30)->toDateString();
$to = now()->toDateString();

$t0 = microtime(true);
$s = App\Support\MetricsDbRoutines::platformBookingSummary($from, $to);
echo 'platform summary tickets='.$s['tickets'].' in '.round((microtime(true) - $t0) * 1000)."ms\n";

if ($agencyUser?->agency_id) {
    $t0 = microtime(true);
    $a = App\Support\MetricsDbRoutines::agencyBookingSummary((int) $agencyUser->agency_id, $from, $to);
    echo 'agency summary tickets='.$a['tickets'].' in '.round((microtime(true) - $t0) * 1000)."ms\n";
}

$controllers = [];
if ($admin) {
    auth()->login($admin);
    $req = Illuminate\Http\Request::create('/admin/dashboard', 'GET');
    $req->setUserResolver(fn () => $admin);
    app()->instance('request', $req);
    $controllers = array_merge($controllers, [
        'admin.dash' => [App\Http\Controllers\Admin\DashboardController::class, 'index'],
        'admin.reports' => [App\Http\Controllers\Admin\ReportController::class, 'index'],
        'admin.analytics' => [App\Http\Controllers\Admin\TripController::class, 'analytics'],
        'admin.settlements' => [App\Http\Controllers\Admin\FinanceController::class, 'settlements'],
        'admin.recon' => [App\Http\Controllers\Admin\FinanceController::class, 'reconciliation'],
        'admin.impersonation' => [App\Http\Controllers\Admin\ImpersonationController::class, 'index'],
    ]);
}

if ($agencyUser) {
    auth()->login($agencyUser);
    $req = Illuminate\Http\Request::create('/agency/dashboard', 'GET');
    $req->setUserResolver(fn () => $agencyUser);
    app()->instance('request', $req);
    $controllers = array_merge($controllers, [
        'agency.dash' => [App\Http\Controllers\Agency\DashboardController::class, 'index'],
        'agency.reports' => [App\Http\Controllers\Agency\ReportController::class, 'index'],
        'agency.holds' => [App\Http\Controllers\Agency\HoldController::class, 'index'],
        'agency.staff' => [App\Http\Controllers\Agency\StaffController::class, 'index'],
        'agency.users' => [App\Http\Controllers\Agency\UserController::class, 'index'],
        'agency.userMgmt' => [App\Http\Controllers\Agency\UserManagementController::class, 'index'],
    ]);
}

foreach ($controllers as $name => [$class, $method]) {
    $t0 = microtime(true);
    try {
        app($class)->{$method}(app('request'));
        echo 'OK '.$name.' '.round((microtime(true) - $t0) * 1000)."ms\n";
    } catch (Throwable $e) {
        echo 'FAIL '.$name.' '.$e->getMessage().' at '.basename($e->getFile()).':'.$e->getLine()."\n";
    }
}

<?php

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$u = App\Models\User::where('email', 'agency@test.com')->first();
if (! $u) {
    echo "NO USER\n";
    exit(1);
}

echo "user id={$u->id} status={$u->status} role={$u->role} agency_id={$u->agency_id}\n";

try {
    $u->loadMissing(['agency:id,name,kyc_status', 'roles:id,display_name']);
    echo "loadMissing OK roles=".json_encode($u->roles->pluck('display_name'))."\n";
} catch (Throwable $e) {
    echo "loadMissing FAIL: ".$e->getMessage()."\n";
}

try {
    echo "getRoleNames=".json_encode($u->getRoleNames())."\n";
} catch (Throwable $e) {
    echo "getRoleNames FAIL: ".$e->getMessage()."\n";
}

$ag = $u->agency;
if ($ag) {
    echo "agency id={$ag->id} status={$ag->status} kyc={$ag->kyc_status}\n";
} else {
    echo "NO AGENCY\n";
}

// Simulate login redirect / middleware
auth()->login($u);
try {
    $mw = app(App\Http\Middleware\HandleInertiaRequests::class);
    $req = Illuminate\Http\Request::create('/agency/dashboard', 'GET');
    $req->setUserResolver(fn () => $u);
    $shared = $mw->share($req);
    echo "shareAuth OK\n";
} catch (Throwable $e) {
    echo "shareAuth FAIL: ".$e->getMessage()."\n".$e->getFile().':'.$e->getLine()."\n";
}

try {
    $roleMw = app(App\Http\Middleware\CheckUserRole::class);
    $req = Illuminate\Http\Request::create('/agency/dashboard', 'GET');
    $req->setUserResolver(fn () => $u);
    $resp = $roleMw->handle($req, fn () => response('ok'), 'agency_manager', 'agency_agent', 'agency_counter');
    echo "CheckUserRole status=".$resp->getStatusCode()."\n";
    if ($resp->isRedirection()) {
        echo "redirect=".$resp->headers->get('Location')."\n";
    }
} catch (Throwable $e) {
    echo "CheckUserRole FAIL: ".$e->getMessage()."\n";
}

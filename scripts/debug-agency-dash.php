<?php

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);

$u = App\Models\User::where('email', 'agency@test.com')->first();
auth()->login($u);

$req = Illuminate\Http\Request::create('/dashboard', 'GET');
$req->setUserResolver(fn () => auth()->user());
$req->headers->set('Accept', 'text/html,application/xhtml+xml');

// Run through middleware stack via route dispatch
$response = $kernel->handle($req);
echo "DASH status=".$response->getStatusCode()."\n";
echo "Location=".$response->headers->get('Location')."\n";
$content = $response->getContent();
if ($response->getStatusCode() >= 400) {
    echo substr(strip_tags($content), 0, 1000)."\n";
} elseif ($response->getStatusCode() === 200) {
    echo "OK page length=".strlen($content)."\n";
    if (str_contains($content, 'roles.name') || str_contains($content, 'Column not found')) {
        echo "HAS SQL ERROR IN PAGE\n";
    }
}

// Agency home
$req2 = Illuminate\Http\Request::create('/agency', 'GET');
$req2->setUserResolver(fn () => auth()->user());
$req2->headers->set('Accept', 'text/html');
$response2 = $kernel->handle($req2);
echo "AGENCY status=".$response2->getStatusCode()."\n";
echo "Location=".$response2->headers->get('Location')."\n";
if ($response2->getStatusCode() >= 500) {
    echo substr(strip_tags($response2->getContent()), 0, 800)."\n";
}

$kernel->terminate($req, $response);

<?php

use App\Models\User;
use Illuminate\Contracts\Http\Kernel as HttpKernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$failures = [];
function fail(array &$failures, string $message): void { $failures[] = $message; fwrite(STDERR, "FAIL: {$message}\n"); }
function pass(string $message): void { fwrite(STDOUT, "PASS: {$message}\n"); }

$user = User::query()->where('email', 'transport@test.com')->first();
if (! $user) {
    fwrite(STDERR, "FAIL: transport@test.com not found\n");
    exit(1);
}

$version = (new \App\Http\Middleware\HandleInertiaRequests())->version(Request::create('/'));
Auth::guard('web')->setUser($user);

$pages = [
    '/transport/finance/settlements' => 'Transport/Finance/Settlements',
    '/transport/reports/agencies' => 'Transport/Reports/Agencies',
    '/transport/reports/routes' => 'Transport/Reports/Routes',
    '/transport/reports/occupancy' => 'Transport/Reports/Occupancy',
    '/transport/inventory/seat-availability' => 'Transport/Inventory/SeatAvailability',
    '/transport/communications/passengers' => 'Transport/Communications/Passengers',
    '/transport/marketing/ads' => 'Transport/Marketing/Ads',
    '/transport/pricing/commission' => 'Transport/Pricing/BaseFares',
    '/transport' => 'Transport/Dashboard',
];

$kernel = $app->make(HttpKernel::class);

foreach ($pages as $uri => $component) {
    $server = [
        'HTTP_X_INERTIA' => 'true',
        'HTTP_ACCEPT' => 'text/html, application/xhtml+xml',
        'HTTP_X_REQUESTED_WITH' => 'XMLHttpRequest',
    ];
    if ($version) {
        $server['HTTP_X_INERTIA_VERSION'] = $version;
    }

    $request = Request::create($uri, 'GET', [], [], [], $server);
    $request->setUserResolver(fn () => $user);
    Auth::guard('web')->setUser($user);

    try {
        $response = $kernel->handle($request);
        $status = $response->getStatusCode();
        $body = $response->getContent();
        $decoded = json_decode($body, true);

        if ($status !== 200) {
            fail($failures, "{$uri} returned {$status}");
            $kernel->terminate($request, $response);
            continue;
        }

        $found = $decoded['component'] ?? null;
        if ($found === $component) {
            pass("{$uri} renders {$component}");
        } else {
            fail($failures, "{$uri} rendered ".($found ?: substr($body, 0, 120))." expected {$component}");
        }

        $kernel->terminate($request, $response);
    } catch (Throwable $e) {
        fail($failures, "{$uri} exception: ".$e->getMessage());
    }
}

if ($failures) {
    fwrite(STDERR, "\nTransport page verification failed.\n");
    exit(1);
}
fwrite(STDOUT, "\nTransport page verification passed.\n");
exit(0);

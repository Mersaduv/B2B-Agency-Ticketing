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

$pages = [
    ['email' => 'superadmin@example.com', 'uri' => '/admin', 'component' => 'Admin/Dashboard', 'chartKey' => 'dailyPaid'],
    ['email' => 'transport@test.com', 'uri' => '/transport', 'component' => 'Transport/Dashboard', 'chartKey' => 'dailyPaid'],
    ['email' => 'agency@test.com', 'uri' => '/dashboard', 'component' => 'Agency/Dashboard', 'chartKey' => 'dailyPaid'],
];

$version = (new App\Http\Middleware\HandleInertiaRequests())->version(Request::create('/'));
$kernel = $app->make(HttpKernel::class);

foreach ($pages as $page) {
    $user = User::query()->where('email', $page['email'])->first();
    if (! $user) {
        fail($failures, $page['email'].' not found');
        continue;
    }

    Auth::guard('web')->setUser($user);
    $server = [
        'HTTP_X_INERTIA' => 'true',
        'HTTP_ACCEPT' => 'text/html, application/xhtml+xml',
        'HTTP_X_REQUESTED_WITH' => 'XMLHttpRequest',
    ];
    if ($version) {
        $server['HTTP_X_INERTIA_VERSION'] = $version;
    }

    $request = Request::create($page['uri'], 'GET', [], [], [], $server);
    $request->setUserResolver(fn () => $user);

    try {
        $response = $kernel->handle($request);
        $status = $response->getStatusCode();
        $decoded = json_decode($response->getContent(), true);
        if ($status !== 200) {
            $snippet = substr(strip_tags($response->getContent()), 0, 400);
            fail($failures, "{$page['uri']} returned {$status}: {$snippet}");
            $kernel->terminate($request, $response);
            continue;
        }
        if (($decoded['component'] ?? null) !== $page['component']) {
            fail($failures, "{$page['uri']} rendered ".($decoded['component'] ?? 'unknown'));
            $kernel->terminate($request, $response);
            continue;
        }
        $charts = $decoded['props']['charts'] ?? [];
        if (! array_key_exists($page['chartKey'], $charts)) {
            fail($failures, "{$page['uri']} missing charts.{$page['chartKey']}");
        } else {
            pass("{$page['uri']} renders {$page['component']} with charts");
        }
        $kernel->terminate($request, $response);
    } catch (Throwable $e) {
        fail($failures, $page['uri'].' '.$e->getMessage());
    }
}

if ($failures) {
    fwrite(STDERR, "\nDashboard verification failed.\n");
    exit(1);
}
fwrite(STDOUT, "\nDashboard verification passed.\n");
exit(0);

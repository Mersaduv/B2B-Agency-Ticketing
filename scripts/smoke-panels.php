<?php

/**
 * Hits menu and key GET pages as each test role against the running app.
 * Usage: php scripts/smoke-panels.php [http://127.0.0.1:8000]
 */

$base = rtrim($argv[1] ?? 'http://127.0.0.1:8000', '/');

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

$tripId = App\Models\Trip::query()->value('id');
$bookingId = App\Models\Booking::query()->value('id');
$agencyId = App\Models\Agency::query()->value('id');
$companyId = App\Models\Company::query()->where('type', 'transport')->value('id')
    ?? App\Models\Company::query()->value('id');
$roleId = App\Models\Role::query()->value('id');
$userId = App\Models\User::query()->value('id');
$routeId = App\Models\Route::query()->value('id');
$vehicleId = App\Models\Vehicle::query()->value('id');
$scheduleId = class_exists(App\Models\TripSchedule::class) ? App\Models\TripSchedule::query()->value('id') : null;
$agencyBookingId = App\Models\Booking::query()->whereNotNull('agency_id')->value('id');

$accounts = [
    'admin' => ['email' => 'superadmin@example.com', 'password' => 'password'],
    'agency' => ['email' => 'agency@test.com', 'password' => 'password'],
    'transport' => ['email' => 'transport@test.com', 'password' => 'password'],
];

$paths = [
    'guest' => [
        '/',
        '/login',
        '/agency/register',
        '/transport/register',
        '/register/select',
        '/api/cities',
        '/api/provinces',
    ],
    'admin' => [
        '/admin',
        '/admin/agencies',
        '/admin/agencies/users',
        '/admin/wallet/topup-requests',
        '/admin/wallet/transactions',
        '/admin/approval-workflows',
        '/admin/approval-workflows/create',
        '/admin/finance/settlements',
        '/admin/finance/reconciliation',
        '/admin/users',
        '/admin/users/create',
        '/admin/roles',
        '/admin/roles/create',
        '/admin/audit-logs',
        '/admin/impersonation',
        '/admin/transport-companies',
        '/admin/transport-companies/users',
        '/admin/transport-companies/verification/review',
        '/admin/trips',
        '/admin/trips/analytics',
        '/admin/cities',
        '/admin/bookings',
        '/admin/bookings/export/data',
        '/admin/manifests',
        '/admin/support/tickets',
    ],
    'agency' => [
        '/dashboard',
        '/agency',
        '/agency/staff',
        '/agency/staff/permissions',
        '/agency/bookings',
        '/agency/bookings/create',
        '/agency/bookings/holds',
        '/agency/wallet',
        '/agency/wallet/topup-requests',
        '/agency/wallet/transactions',
        '/agency/kyc',
        '/agency/reports',
        '/agency/support',
    ],
    'transport' => [
        '/transport',
        '/transport/fleet/vehicles',
        '/transport/fleet/vehicles/create',
        '/transport/fleet/maintenance',
        '/transport/fleet/drivers',
        '/transport/fleet/drivers/create',
        '/transport/staff',
        '/transport/staff/verification',
        '/transport/staff/company-profile',
        '/transport/routes',
        '/transport/routes/create',
        '/transport/routes/analytics',
        '/transport/terminals',
        '/transport/terminals/create',
        '/transport/schedules',
        '/transport/schedules/create',
        '/transport/planning',
        '/transport/planning/routes',
        '/transport/planning/vehicles',
        '/transport/planning/drivers',
        '/transport/planning/capacity',
        '/transport/planning/revenue',
        '/transport/planning/report',
        '/transport/trips/upcoming',
        '/transport/trips/cancelled',
        '/transport/trips/status',
        '/transport/trips/create',
        '/transport/inventory/seat-availability',
        '/transport/inventory/blocked-seats',
        '/transport/inventory/hold-rules',
        '/transport/pricing/base-fares',
        '/transport/finance/sales-dashboard',
        '/transport/finance/refunds',
        '/transport/reports/occupancy',
        '/transport/reports/revenue',
    ],
];

if ($tripId) {
    $paths['admin'][] = "/admin/trips/{$tripId}";
    $paths['admin'][] = "/admin/manifests/{$tripId}";
    $paths['transport'][] = "/transport/trips/{$tripId}";
    $paths['transport'][] = "/transport/trips/{$tripId}/edit";
    $paths['transport'][] = "/transport/trips/{$tripId}/manifest";
    $paths['transport'][] = "/transport/trips/{$tripId}/seat-map";
    $paths['transport'][] = "/transport/trips/status/{$tripId}";
}
if ($bookingId) {
    $paths['admin'][] = "/admin/bookings/{$bookingId}";
}
if ($agencyBookingId) {
    $paths['agency'][] = "/agency/bookings/{$agencyBookingId}";
}
if ($agencyId) {
    $paths['admin'][] = "/admin/agencies/{$agencyId}";
}
if ($companyId) {
    $paths['admin'][] = "/admin/transport-companies/{$companyId}";
}
if ($roleId) {
    $paths['admin'][] = "/admin/roles/{$roleId}";
    $paths['admin'][] = "/admin/roles/{$roleId}/edit";
}
if ($userId) {
    $paths['admin'][] = "/admin/users/{$userId}";
}
if ($routeId) {
    $paths['transport'][] = "/transport/routes/{$routeId}";
    $paths['transport'][] = "/transport/routes/{$routeId}/edit";
}
if ($vehicleId) {
    $paths['transport'][] = "/transport/fleet/vehicles/{$vehicleId}";
    $paths['transport'][] = "/transport/fleet/vehicles/{$vehicleId}/edit";
}
if ($scheduleId) {
    $paths['transport'][] = "/transport/schedules/{$scheduleId}";
    $paths['transport'][] = "/transport/schedules/{$scheduleId}/edit";
}

function http(string $method, string $url, array $cookieJar, array $headers = [], ?string $body = null, string $contentType = ''): array
{
    $ch = curl_init($url);
    $headerLines = [];
    foreach ($headers as $k => $v) {
        $headerLines[] = "$k: $v";
    }
    if ($contentType) {
        $headerLines[] = "Content-Type: $contentType";
    }
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_HEADER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_COOKIEFILE => $cookieJar['file'],
        CURLOPT_COOKIEJAR => $cookieJar['file'],
        CURLOPT_TIMEOUT => 60,
        CURLOPT_HTTPHEADER => $headerLines ?: ['Accept: text/html,application/json'],
    ]);
    if ($body !== null) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $body);
    }
    $raw = curl_exec($ch);
    $err = curl_error($ch);
    $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $headerSize = (int) curl_getinfo($ch, CURLINFO_HEADER_SIZE);
    curl_close($ch);
    $respHeaders = substr((string) $raw, 0, $headerSize);
    $respBody = substr((string) $raw, $headerSize);
    $location = null;
    if (preg_match('/^Location:\s*(.+)$/mi', $respHeaders, $m)) {
        $location = trim($m[1]);
    }

    return ['code' => $code, 'body' => $respBody, 'err' => $err, 'location' => $location];
}

function extractCsrf(string $html): ?string
{
    if (preg_match('/name="csrf-token"\s+content="([^"]+)"/', $html, $m)) {
        return $m[1];
    }
    if (preg_match('/name="_token"\s+value="([^"]+)"/', $html, $m)) {
        return $m[1];
    }

    return null;
}

function login(string $base, array $account): array
{
    $jar = ['file' => sys_get_temp_dir().DIRECTORY_SEPARATOR.'smoke-'.bin2hex(random_bytes(4)).'.txt'];
    $loginGet = http('GET', $base.'/login', $jar);
    $token = extractCsrf($loginGet['body'] ?? '');
    if (! $token) {
        return ['ok' => false, 'jar' => $jar, 'error' => 'no csrf on login ('.$loginGet['code'].')'];
    }
    $post = http(
        'POST',
        $base.'/login',
        $jar,
        ['Accept' => 'text/html'],
        http_build_query([
            '_token' => $token,
            'email' => $account['email'],
            'password' => $account['password'],
        ]),
        'application/x-www-form-urlencoded'
    );
    $ok = in_array($post['code'], [302, 303], true);
    return ['ok' => $ok, 'jar' => $jar, 'code' => $post['code'], 'location' => $post['location']];
}

function follow(string $base, string $path, array $jar, int $hops = 4): array
{
    $url = str_starts_with($path, 'http') ? $path : $base.$path;
    $res = http('GET', $url, $jar);
    $n = 0;
    while ($n < $hops && in_array($res['code'], [301, 302, 303, 307, 308], true) && $res['location']) {
        $loc = $res['location'];
        if (! str_starts_with($loc, 'http')) {
            $loc = $base.'/'.ltrim($loc, '/');
        }
        if (str_contains($loc, '/login')) {
            return $res;
        }
        $res = http('GET', $loc, $jar);
        $n++;
    }

    return $res;
}

$failures = [];
$okCount = 0;

echo "Guest pages...\n";
$guestJar = ['file' => sys_get_temp_dir().DIRECTORY_SEPARATOR.'smoke-guest.txt'];
foreach ($paths['guest'] as $path) {
    $res = follow($base, $path, $guestJar);
    $ok = $res['code'] >= 200 && $res['code'] < 400;
    $line = sprintf("  [%d] %s", $res['code'], $path);
    if (! $ok) {
        echo $line." FAIL\n";
        $failures[] = "guest $path => {$res['code']}";
        if ($res['code'] >= 500) {
            echo "    ".substr(preg_replace('/\s+/', ' ', strip_tags($res['body'])), 0, 220)."\n";
        }
    } else {
        echo $line."\n";
        $okCount++;
    }
}

foreach (['admin', 'agency', 'transport'] as $role) {
    echo "\nLogin as {$role}...\n";
    $auth = login($base, $accounts[$role]);
    if (! $auth['ok']) {
        echo "  LOGIN FAILED {$auth['code']} {$auth['location']} {$auth['error']}\n";
        $failures[] = "login $role";
        continue;
    }
    echo "  logged in -> {$auth['location']}\n";
    foreach ($paths[$role] as $path) {
        $res = follow($base, $path, $auth['jar']);
        $ok = $res['code'] >= 200 && $res['code'] < 400;
        $line = sprintf("  [%d] %s", $res['code'], $path);
        if (! $ok) {
            echo $line." FAIL\n";
            $failures[] = "$role $path => {$res['code']}";
            $snippet = substr(preg_replace('/\s+/', ' ', strip_tags($res['body'])), 0, 280);
            if ($snippet) {
                echo "    $snippet\n";
            }
        } else {
            echo $line."\n";
            $okCount++;
        }
    }
    @unlink($auth['jar']['file']);
}

echo "\n--- {$okCount} OK, ".count($failures)." FAIL ---\n";
foreach ($failures as $f) {
    echo "FAIL: $f\n";
}

exit(count($failures) ? 1 : 0);

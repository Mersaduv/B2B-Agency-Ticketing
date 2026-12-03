<?php

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);

// Clear any leftover session noise by using a fresh request cycle
$login = Illuminate\Http\Request::create('/login', 'POST', [
    'email' => 'agency@test.com',
    'password' => 'password',
    'remember' => false,
]);
$login->headers->set('Accept', 'text/html');

$response = $kernel->handle($login);
echo "LOGIN status=".$response->getStatusCode()."\n";
echo "Location=".$response->headers->get('Location')."\n";
if (method_exists($response, 'getContent')) {
    $c = $response->getContent();
    if (str_contains($c, 'errors') || str_contains($c, 'تایید')) {
        echo substr($c, 0, 500)."\n";
    }
}

// Follow redirect with session cookie
$cookies = $response->headers->getCookies();
$cookieHeader = [];
foreach ($cookies as $cookie) {
    $cookieHeader[] = $cookie->getName().'='.$cookie->getValue();
}

$dash = Illuminate\Http\Request::create('/dashboard', 'GET');
$dash->headers->set('Cookie', implode('; ', $cookieHeader));
$dash->headers->set('Accept', 'text/html');
// Also set session from previous
if (session()->isStarted()) {
    // continue
}

$response2 = $kernel->handle($dash);
echo "DASH status=".$response2->getStatusCode()."\n";
echo "Location=".$response2->headers->get('Location')."\n";
if ($response2->getStatusCode() >= 400) {
    echo substr($response2->getContent(), 0, 800)."\n";
}

$kernel->terminate($login, $response);

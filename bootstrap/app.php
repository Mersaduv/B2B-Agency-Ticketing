<?php

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withSchedule(function (Schedule $schedule): void {
        // Side-effects via database queue workers (not inline HTTP/cron heavy work).
        $schedule->job(new \App\Jobs\GenerateTripsJob(14))->dailyAt('00:10');
        $schedule->command('trips:cleanup-generated')->dailyAt('02:00');
        $schedule->job(new \App\Jobs\ReleaseExpiredHoldsJob)->everyMinute();
        $schedule->job(new \App\Jobs\ExpirePendingBookingsJob)->everyMinute();
        $schedule->job(new \App\Jobs\MarkStaleOperationLogsJob(5))->everyFiveMinutes();
    })
    ->withMiddleware(function (Middleware $middleware): void {
        // TEMPORARY: disable CSRF entirely (stops HTTP 419) for Windows/port deploy debugging.
        // Re-enable before real production hardening.
        $middleware->web(remove: [
            \Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class,
        ]);
        $middleware->validateCsrfTokens(except: [
            '*',
        ]);

        $middleware->web(append: [
            \App\Http\Middleware\HandleInertiaRequests::class,
            \Illuminate\Http\Middleware\AddLinkHeadersForPreloadedAssets::class,
            \App\Http\Middleware\SecurityHeaders::class,
        ]);

        $middleware->alias([
            'role' => \App\Http\Middleware\CheckUserRole::class,
            'permission' => \App\Http\Middleware\CheckPermission::class,
            'log.activity' => \App\Http\Middleware\LogUserActivity::class,
            'agency.verification' => \App\Http\Middleware\CheckAgencyVerification::class,
            'transport.verification' => \App\Http\Middleware\CheckTransportVerification::class,
            'wallet.security' => \App\Http\Middleware\WalletSecurityMiddleware::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        //
    })->create();

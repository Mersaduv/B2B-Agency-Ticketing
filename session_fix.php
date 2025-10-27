<?php

/**
 * Quick session fix script - run with: php session_fix.php
 */

require __DIR__.'/vendor/autoload.php';

$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Artisan;

echo "🔧 Session Fix Script\n";
echo "==================\n\n";

// Step 1: Clear all caches
echo "1. Clearing configuration cache...\n";
Artisan::call('config:clear');

echo "2. Clearing application cache...\n";
Artisan::call('cache:clear');

echo "3. Clearing route cache...\n";
Artisan::call('route:clear');

echo "4. Clearing view cache...\n";
Artisan::call('view:clear');

// Step 2: Clear all sessions
echo "5. Clearing all sessions...\n";
try {
    $driver = config('session.driver');
    if ($driver === 'database') {
        $table = config('session.table', 'sessions');
        $deleted = DB::table($table)->delete();
        echo "   ✅ Deleted {$deleted} sessions from database\n";
    }
} catch (Exception $e) {
    echo "   ⚠️ Could not clear sessions: " . $e->getMessage() . "\n";
}

// Step 3: Check current configuration
echo "\n6. Current session configuration:\n";
echo "   Driver: " . config('session.driver') . "\n";
echo "   Lifetime: " . config('session.lifetime') . " minutes\n";
echo "   Encrypt: " . (config('session.encrypt') ? 'ENABLED' : 'DISABLED') . "\n";
echo "   Same Site: " . config('session.same_site') . "\n";

// Step 4: Display .env recommendations
echo "\n7. Recommended .env settings:\n";
echo "   SESSION_DRIVER=database\n";
echo "   SESSION_LIFETIME=120\n";
echo "   SESSION_ENCRYPT=false  # ⚠️ IMPORTANT: Set this to false\n";
echo "   SESSION_SAME_SITE=lax\n";

echo "\n✅ Session fix completed!\n";
echo "\nNext steps:\n";
echo "1. Make sure SESSION_ENCRYPT=false in your .env file\n";
echo "2. Refresh your browser (Ctrl+F5)\n";
echo "3. Login again\n";
echo "4. Test the cancel operation\n\n";

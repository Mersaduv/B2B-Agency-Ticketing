<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use Inertia\Inertia;

class IntegrationController extends Controller
{
    private function soon(string $title)
    {
        return Inertia::render('Shared/ComingSoon', [
            'title' => $title,
            'description' => 'ادغام کانال‌ها در فاز ۴ پیاده‌سازی می‌شود.',
            'panel' => 'transport',
            'backHref' => '/transport',
        ]);
    }

    public function apiKeys() { return $this->soon('کلیدهای API'); }
    public function channels() { return $this->soon('تنظیمات کانال'); }
    public function syncLogs() { return $this->soon('لاگ همگام‌سازی'); }
}

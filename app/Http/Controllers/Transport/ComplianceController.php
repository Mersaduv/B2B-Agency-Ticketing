<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use Inertia\Inertia;

class ComplianceController extends Controller
{
    private function soon(string $title)
    {
        return Inertia::render('Shared/ComingSoon', [
            'title' => $title,
            'description' => 'انطباق و مدارک جدا از احراز هویت، در فاز ۳ اضافه می‌شود.',
            'panel' => 'transport',
            'backHref' => '/transport/staff/verification',
        ]);
    }

    public function certificates() { return $this->soon('گواهینامه‌ها'); }
    public function auditTrail() { return $this->soon('ردیابی حسابرسی'); }
}

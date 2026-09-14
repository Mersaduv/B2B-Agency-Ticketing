<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use Inertia\Inertia;

class OperationsController extends Controller
{
    private function soon(string $title)
    {
        return Inertia::render('Shared/ComingSoon', [
            'title' => $title,
            'description' => 'عملیات میدانی در فاز ۲ تکمیل می‌شود.',
            'panel' => 'transport',
            'backHref' => '/transport',
        ]);
    }

    public function checkin() { return $this->soon('چک‌این'); }
    public function delays() { return $this->soon('تأخیر و لغو'); }
    public function incidents() { return $this->soon('حوادث'); }
    public function mobileApp() { return $this->soon('اپ موبایل'); }
}

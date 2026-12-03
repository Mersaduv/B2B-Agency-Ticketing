<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class SettingsController extends Controller
{
    public function companyProfile()
    {
        return Inertia::render('Transport/Staff/CompanyProfile', [
            'company' => Auth::user()->company,
        ]);
    }

    public function updateCompanyProfile(Request $request)
    {
        $company = Auth::user()->company;

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'phone' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:255',
            'address' => 'nullable|string|max:500',
            'city' => 'nullable|string|max:100',
            'description' => 'nullable|string|max:2000',
        ]);

        $company->update($validated);

        return redirect()->back()->with('success', 'پروفایل شرکت با موفقیت به‌روزرسانی شد.');
    }

    public function usersRoles()
    {
        return redirect()->route('transport.staff.index');
    }

    public function notifications()
    {
        return $this->passengerNotifications();
    }

    public function passengerNotifications()
    {
        return Inertia::render('Transport/Communications/Passengers', [
            'templates' => [
                ['id' => 'confirm', 'title' => 'تأیید بلیت', 'channel' => 'SMS', 'enabled' => false],
                ['id' => 'cancel', 'title' => 'لغو بلیت', 'channel' => 'SMS', 'enabled' => false],
                ['id' => 'reminder', 'title' => 'یادآوری حرکت', 'channel' => 'SMS', 'enabled' => false],
            ],
        ]);
    }

    public function advertising()
    {
        return Inertia::render('Transport/Marketing/Ads', [
            'campaigns' => [],
        ]);
    }

    public function auditLogs()
    {
        return Inertia::render('Shared/ComingSoon', [
            'title' => 'لاگ حسابرسی',
            'description' => 'لاگ حسابرسی شرکت در فاز ۳ اضافه می‌شود.',
            'panel' => 'transport',
            'backHref' => '/transport',
        ]);
    }
}

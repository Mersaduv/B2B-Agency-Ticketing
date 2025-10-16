<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SettingsController extends Controller
{
    public function companyProfile()
    {
        return Inertia::render('Transport/Staff/CompanyProfile');
    }

    public function updateCompanyProfile(Request $request)
    {
        // Add validation and update logic here
        // This is a placeholder for now
        $request->validate([
            // Add validation rules as needed
        ]);

        // Update company profile logic here

        return redirect()->back()->with('success', 'پروفایل شرکت با موفقیت به‌روزرسانی شد.');
    }

    public function usersRoles()
    {
        return Inertia::render('Transport/Staff/UsersRoles');
    }

    public function notifications()
    {
        return Inertia::render('Transport/Settings/Notifications');
    }

    public function auditLogs()
    {
        return Inertia::render('Transport/Settings/AuditLogs');
    }
}

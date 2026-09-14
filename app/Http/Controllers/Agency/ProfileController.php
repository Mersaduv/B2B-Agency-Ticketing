<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class ProfileController extends Controller
{
    public function company()
    {
        return Inertia::render('Agency/Profile/Company', [
            'agency' => Auth::user()->agency,
        ]);
    }

    public function updateCompany(Request $request)
    {
        $agency = Auth::user()->agency;

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'phone' => 'nullable|string|max:30',
            'email' => 'nullable|email|max:255',
            'address' => 'nullable|string|max:500',
            'city' => 'nullable|string|max:100',
        ]);

        $agency->update($validated);

        return back()->with('success', 'اطلاعات آژانس به‌روزرسانی شد.');
    }
}

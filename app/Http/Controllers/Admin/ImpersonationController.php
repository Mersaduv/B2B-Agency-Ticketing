<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Agency;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Session;
use Inertia\Inertia;

class ImpersonationController extends Controller
{
    public function index()
    {
        $agencies = Agency::with(['users' => function ($query) {
            $query->where('status', 'active');
        }])->get()->map(function ($agency) {
            return [
                'id' => $agency->id,
                'name' => $agency->name,
                'city' => $agency->city,
                'users' => $agency->users->map(function ($user) {
                    return [
                        'id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                        'roles' => $user->roles->pluck('display_name')->join(', '),
                    ];
                }),
            ];
        });

        return Inertia::render('Admin/Impersonation/Index', [
            'agencies' => $agencies,
        ]);
    }

    public function start(Request $request)
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
        ]);

        $targetUser = User::findOrFail($request->user_id);

        // Check if target user is active
        if ($targetUser->status !== 'active') {
            return redirect()->back()
                ->withErrors(['message' => 'کاربر مورد نظر غیرفعال است.']);
        }

        // Store original user ID in session
        Session::put('impersonator_id', Auth::id());

        // Login as target user
        Auth::login($targetUser);

        return redirect()->route('agency.dashboard')
            ->with('success', 'ورود به عنوان ' . $targetUser->name . ' انجام شد.');
    }

    public function stop()
    {
        $impersonatorId = Session::get('impersonator_id');

        if (!$impersonatorId) {
            return redirect()->route('admin.dashboard')
                ->withErrors(['message' => 'شما در حال حاضر به عنوان کاربر دیگری وارد نشده‌اید.']);
        }

        $impersonator = User::findOrFail($impersonatorId);

        // Remove impersonation session
        Session::forget('impersonator_id');

        // Login back as original user
        Auth::login($impersonator);

        return redirect()->route('admin.dashboard')
            ->with('success', 'بازگشت به حساب اصلی انجام شد.');
    }
}

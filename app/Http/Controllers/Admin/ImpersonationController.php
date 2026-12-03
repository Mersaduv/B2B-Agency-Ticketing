<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Agency;
use App\Support\PageLoadPolicy;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Session;
use Inertia\Inertia;

class ImpersonationController extends Controller
{
    public function index(Request $request)
    {
        $query = Agency::query()->orderBy('name');

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('city', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $agencies = $query
            ->with(['users' => function ($q) {
                $q->where('status', 'active')
                    ->select('id', 'agency_id', 'name', 'email', 'status')
                    ->with('roles:id,display_name');
            }])
            ->paginate(PageLoadPolicy::LIST_PAGE_SIZE)
            ->withQueryString()
            ->through(fn (Agency $agency) => [
                'id' => $agency->id,
                'name' => $agency->name,
                'city' => $agency->city,
                'users' => $agency->users->map(fn ($user) => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'roles' => $user->roles->pluck('display_name')->join(', '),
                ]),
            ]);

        return Inertia::render('Admin/Impersonation/Index', [
            'agencies' => $agencies,
            'filters' => $request->only(['search']),
        ]);
    }

    public function start(Request $request)
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
        ]);

        $targetUser = User::findOrFail($request->user_id);

        if ($targetUser->status !== 'active') {
            return redirect()->back()
                ->withErrors(['message' => 'کاربر مورد نظر غیرفعال است.']);
        }

        if (! $targetUser->agency_id || $targetUser->isAdmin() || $targetUser->isSuperAdmin()) {
            return redirect()->back()
                ->withErrors(['message' => 'فقط کاربران آژانس قابل ورود موقت هستند.']);
        }

        if (Session::has('impersonator_id')) {
            return redirect()->back()
                ->withErrors(['message' => 'قبلاً در حالت ورود موقت هستید. ابتدا خارج شوید.']);
        }

        Session::put('impersonator_id', Auth::id());
        Auth::login($targetUser);

        return redirect()->route('agency.dashboard')
            ->with('success', 'ورود به عنوان '.$targetUser->name.' انجام شد.');
    }

    public function stop()
    {
        $impersonatorId = Session::get('impersonator_id');

        if (! $impersonatorId) {
            return redirect()->route('admin.dashboard')
                ->withErrors(['message' => 'شما در حال حاضر به عنوان کاربر دیگری وارد نشده‌اید.']);
        }

        $impersonator = User::findOrFail($impersonatorId);
        Session::forget('impersonator_id');
        Auth::login($impersonator);

        return redirect()->route('admin.dashboard')
            ->with('success', 'بازگشت به حساب اصلی انجام شد.');
    }
}

<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\PageLoadPolicy;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class UserManagementController extends Controller
{
    public function index(Request $request)
    {
        $user = Auth::user();
        $agency = $user->agency;

        if (! $agency) {
            return redirect()->route('dashboard')->withErrors([
                'message' => 'آژانس یافت نشد.',
            ]);
        }

        $usersQuery = User::where('agency_id', $agency->id)
            ->where('id', '!=', $user->id)
            ->where('role', 'user')
            ->with(['roles:id,display_name']);

        if ($request->filled('search')) {
            $search = $request->search;
            $usersQuery->where(function ($q) use ($search) {
                $q->where('fullname', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $users = $usersQuery
            ->orderByDesc('created_at')
            ->paginate(PageLoadPolicy::LIST_PAGE_SIZE, ['*'], 'users_page')
            ->withQueryString()
            ->through(fn ($member) => [
                'id' => $member->id,
                'name' => $member->name,
                'fullname' => $member->fullname,
                'username' => $member->username,
                'email' => $member->email,
                'role' => $member->role,
                'status' => $member->status,
                'last_login_at' => $member->last_login_at,
                'created_at' => $member->created_at,
                'updated_at' => $member->updated_at,
                'roles' => $member->roles->map(fn ($role) => [
                    'id' => $role->id,
                    'display_name' => $role->display_name,
                ]),
                'effective_role' => $member->getEffectiveRole(),
                'role_display_name' => $member->getRoleDisplayName(),
            ]);

        $staff = User::where('agency_id', $agency->id)
            ->whereIn('role', ['agency_agent', 'agency_counter', 'agency_manager'])
            ->orderByDesc('created_at')
            ->paginate(PageLoadPolicy::LIST_PAGE_SIZE, ['*'], 'staff_page')
            ->withQueryString();

        return Inertia::render('Agency/UserManagement/Index', [
            'users' => $users,
            'staff' => $staff,
            'agency' => $agency->only(['id', 'name']),
            'filters' => $request->only(['search']),
        ]);
    }
}

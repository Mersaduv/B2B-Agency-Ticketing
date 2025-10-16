<?php

namespace App\Http\Controllers\Agency;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class UserManagementController extends Controller
{
    public function index()
    {
        $user = Auth::user();
        $agency = $user->agency;

        if (!$agency) {
            return redirect()->route('dashboard')->withErrors([
                'message' => 'آژانس یافت نشد.'
            ]);
        }

        // Get all users belonging to this agency (excluding current user)
        $users = User::where('agency_id', $agency->id)
            ->where('id', '!=', $user->id) // Exclude current user
            ->where('role', 'user') // Only regular users
            ->with(['roles'])
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($user) {
                return [
                    'id' => $user->id,
                    'name' => $user->name,
                    'fullname' => $user->fullname,
                    'username' => $user->username,
                    'email' => $user->email,
                    'role' => $user->role,
                    'status' => $user->status,
                    'last_login_at' => $user->last_login_at,
                    'created_at' => $user->created_at,
                    'updated_at' => $user->updated_at,
                    'roles' => $user->roles->map(function ($role) {
                        return [
                            'id' => $role->id,
                            'name' => $role->name,
                            'display_name' => $role->display_name,
                        ];
                    }),
                    'effective_role' => $user->getEffectiveRole(),
                    'role_display_name' => $user->getRoleDisplayName(),
                ];
            });

        // Get all staff belonging to this agency (including current user)
        $staff = User::where('agency_id', $agency->id)
            ->whereIn('role', ['agency_agent', 'agency_counter', 'agency_manager'])
            ->orderBy('created_at', 'desc')
            ->get();

        return Inertia::render('Agency/UserManagement/Index', [
            'users' => $users,
            'staff' => $staff,
            'agency' => $agency,
        ]);
    }
}

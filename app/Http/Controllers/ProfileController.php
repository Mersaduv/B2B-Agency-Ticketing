<?php

namespace App\Http\Controllers;

use App\Http\Requests\ProfileUpdateRequest;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Redirect;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function edit(Request $request): Response
    {
        $user = $request->user()->load([
            'agency:id,name,city,kyc_status',
            'company:id,name,city,verification_status',
            'roles:id,display_name',
        ]);

        $panel = 'admin';
        if ($user->company_id) {
            $panel = 'transport';
        } elseif ($user->agency_id) {
            $panel = 'agency';
        }

        return Inertia::render('Profile/Edit', [
            'mustVerifyEmail' => $user instanceof MustVerifyEmail,
            'status' => session('status'),
            'panel' => $panel,
            'profile' => [
                'fullname' => $user->fullname,
                'username' => $user->username,
                'phone_number' => $user->phone_number,
                'email' => $user->email,
                'role_label' => $user->roles->first()?->display_name ?? $user->role,
                'organization' => $user->agency?->name ?? $user->company?->name,
                'organization_city' => $user->agency?->city ?? $user->company?->city,
                'last_login_at' => $user->last_login_at?->toIso8601String(),
                'created_at' => $user->created_at?->toIso8601String(),
            ],
        ]);
    }

    public function update(ProfileUpdateRequest $request): RedirectResponse
    {
        $user = $request->user();
        $user->fill($request->validated());

        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        $user->save();

        return Redirect::route('profile.edit')->with('status', 'profile-updated');
    }

    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();

        Auth::logout();

        $user->delete();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return Redirect::to('/');
    }
}

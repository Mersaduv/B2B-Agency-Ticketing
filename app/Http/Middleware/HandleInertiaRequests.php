<?php

namespace App\Http\Middleware;

use App\Support\AgencyAccess;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function share(Request $request): array
    {
        $user = $request->user();

        $auth = $user ? $this->shareAuth($user) : [
            'user' => null,
            'permissions' => [],
            'roles' => [],
            'impersonator_id' => null,
        ];

        return [
            ...parent::share($request),
            'csrf_token' => csrf_token(),
            'auth' => $auth,
            'agency_access' => AgencyAccess::sharePayload($user),
            'flash' => [
                'success' => session('success'),
                'error' => session('error'),
                'warning' => session('warning'),
                'info' => session('info'),
            ],
        ];
    }

    /**
     * Shared auth for every Inertia response.
     * Permissions are not used by React layouts — omit to cut per-navigation queries.
     * Roles/display names are cached briefly; company/agency status stays fresh.
     *
     * @return array<string, mixed>
     */
    protected function shareAuth($user): array
    {
        $user->loadMissing([
            'agency:id,name,kyc_status,status',
            'company:id,name,verification_status',
            'roles:id,display_name',
        ]);

        $roleNames = Cache::remember(
            "inertia:auth:roles:{$user->id}",
            \App\Support\PageLoadPolicy::AUTH_CACHE_SECONDS,
            fn () => $user->getRoleNames()
        );

        return [
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'fullname' => $user->fullname,
                'username' => $user->username,
                'email' => $user->email,
                'agency_id' => $user->agency_id,
                'company_id' => $user->company_id,
                'role' => $user->role,
                'status' => $user->status,
                'agency' => $user->agency ? [
                    'id' => $user->agency->id,
                    'name' => $user->agency->name,
                    'kyc_status' => $user->agency->kyc_status,
                    'status' => $user->agency->status,
                ] : null,
                'company' => $user->company ? [
                    'id' => $user->company->id,
                    'name' => $user->company->name,
                    'verification_status' => $user->company->verification_status,
                ] : null,
            ],
            // Frontend does not consume permissions today; keep key for compatibility.
            'permissions' => [],
            'roles' => $roleNames,
            'impersonator_id' => session('impersonator_id'),
        ];
    }
}

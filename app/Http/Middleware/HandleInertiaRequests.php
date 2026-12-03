<?php

namespace App\Http\Middleware;

use App\Models\Agency;
use App\Models\Company;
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
        // IMPORTANT: never partial-load agency/company onto the auth user.
        // `loadMissing('agency:id,name,...')` sticks an incomplete model on the
        // relation for the rest of the request and zeroes money fields like
        // wallet_balance — breaking booking/topup in the same HTTP cycle.
        $agency = $user->agency_id
            ? Agency::query()->select('id', 'name', 'kyc_status', 'status')->find($user->agency_id)
            : null;
        $company = $user->company_id
            ? Company::query()->select('id', 'name', 'verification_status')->find($user->company_id)
            : null;

        $user->loadMissing(['roles:id,display_name']);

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
                'agency' => $agency ? [
                    'id' => $agency->id,
                    'name' => $agency->name,
                    'kyc_status' => $agency->kyc_status,
                    'status' => $agency->status,
                ] : null,
                'company' => $company ? [
                    'id' => $company->id,
                    'name' => $company->name,
                    'verification_status' => $company->verification_status,
                ] : null,
            ],
            // Frontend does not consume permissions today; keep key for compatibility.
            'permissions' => [],
            'roles' => $roleNames,
            'impersonator_id' => session('impersonator_id'),
        ];
    }
}

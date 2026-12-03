<?php

namespace App\Support;

use App\Models\Agency;
use App\Models\User;
use Illuminate\Http\Request;

/**
 * Canonical agency panel access rules.
 *
 * Security model:
 * - Login is allowed for pending KYC.
 * - Operational routes require kyc_status === approved.
 * - Rejected/suspended agency status cannot use the panel.
 * - Frontend lock is UX only; this class + middleware enforce access.
 */
final class AgencyAccess
{
    /** Route names always allowed without approved KYC. */
    public const ALLOWED_ROUTE_NAMES = [
        'dashboard',
        'agency.dashboard',
        'agency.kyc.index',
        'agency.kyc.store',
        'agency.kyc.update',
        'profile.edit',
        'profile.update',
        'logout',
        'api.upload-image',
        'api.delete-image',
        'api.cities',
        'api.cities.search',
        'api.provinces',
        'api.provinces.search',
    ];

    /** Path prefixes allowed without approved KYC (fallback when route has no name). */
    public const ALLOWED_PATH_PREFIXES = [
        'dashboard',
        'agency/kyc',
        'agency', // exact agency root only — handled separately
        'profile',
        'logout',
        'api/cities',
        'api/provinces',
        'api/upload-image',
        'api/delete-image',
    ];

    /** Upload types permitted while KYC is not approved. */
    public const KYC_UPLOAD_TYPES = [
        'agency_logo',
        'office_exterior',
        'owner_photo',
        'business_license',
        'tazkira_image',
    ];

    public static function canEnterPanel(?Agency $agency): bool
    {
        if (! $agency) {
            return false;
        }

        return ! in_array($agency->status, ['rejected', 'suspended'], true);
    }

    public static function canOperate(?Agency $agency): bool
    {
        return $agency
            && self::canEnterPanel($agency)
            && $agency->isKycApproved();
    }

    public static function isLocked(?Agency $agency): bool
    {
        return self::canEnterPanel($agency) && ! self::canOperate($agency);
    }

    public static function kycStatusLabel(?Agency $agency): string
    {
        return match ($agency?->kyc_status) {
            'approved' => 'تأیید شده',
            'under_review' => 'در حال بررسی',
            'rejected' => 'رد شده',
            'pending' => 'در انتظار احراز هویت',
            default => 'در انتظار احراز هویت',
        };
    }

    public static function isRequestAllowedWithoutKyc(Request $request): bool
    {
        $routeName = $request->route()?->getName();

        if ($routeName && in_array($routeName, self::ALLOWED_ROUTE_NAMES, true)) {
            if (in_array($routeName, ['api.upload-image', 'api.delete-image'], true)) {
                return self::isAllowedUploadWhileLocked($request);
            }

            return true;
        }

        $path = trim($request->path(), '/');

        if ($path === 'agency' || $path === 'dashboard' || $path === 'logout') {
            return true;
        }

        foreach (['agency/kyc', 'profile', 'api/cities', 'api/provinces'] as $prefix) {
            if ($path === $prefix || str_starts_with($path, $prefix.'/')) {
                return true;
            }
        }

        if ($path === 'api/upload-image' || $path === 'api/delete-image') {
            return self::isAllowedUploadWhileLocked($request);
        }

        return false;
    }

    public static function isAllowedUploadWhileLocked(Request $request): bool
    {
        $type = (string) $request->input('type', '');

        // DELETE may send type in body/query
        if ($type === '') {
            $type = (string) $request->query('type', '');
        }

        return in_array($type, self::KYC_UPLOAD_TYPES, true);
    }

    /**
     * @return array{locked: bool, can_operate: bool, can_enter: bool, kyc_status: ?string, kyc_label: string, status: ?string}
     */
    public static function sharePayload(?User $user): array
    {
        if (! $user || ! $user->isAgencyUser()) {
            return [
                'locked' => false,
                'can_operate' => true,
                'can_enter' => true,
                'kyc_status' => null,
                'kyc_label' => '',
                'status' => null,
            ];
        }

        $agency = $user->agency;

        return [
            'locked' => self::isLocked($agency),
            'can_operate' => self::canOperate($agency),
            'can_enter' => self::canEnterPanel($agency),
            'kyc_status' => $agency?->kyc_status,
            'kyc_label' => self::kycStatusLabel($agency),
            'status' => $agency?->status,
        ];
    }
}

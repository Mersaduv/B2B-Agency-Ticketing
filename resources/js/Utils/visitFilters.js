import { router } from '@inertiajs/react';

/**
 * Partial Inertia visit for list/filter pages — avoids full page remount.
 * Matches App\Support\PageLoadPolicy::filterVisit.
 */
export default function visitFilters(url, params = {}, only = []) {
    return router.get(url, params, {
        preserveState: true,
        preserveScroll: true,
        replace: true,
        ...(only.length ? { only } : {}),
    });
}

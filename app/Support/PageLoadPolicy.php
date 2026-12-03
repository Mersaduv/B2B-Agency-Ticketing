<?php

namespace App\Support;

/**
 * Canonical rules for scalable page data loading across Admin / Transport / Agency.
 *
 * Data path: Middleware (auth/tenant) → Controller query (indexed tenant scope)
 * → slim DTO / pagination → Inertia (defer heavy charts) → React (Deferred / only filters).
 */
final class PageLoadPolicy
{
    public const LIST_PAGE_SIZE = 20;

    public const DASHBOARD_LIST_LIMIT = 8;

    public const REPORT_ROW_LIMIT = 80;

    public const AUTH_CACHE_SECONDS = 300;

    /**
     * Inertia visit options for list/filter navigations (partial reload).
     *
     * @param  list<string>  $only
     * @return array<string, mixed>
     */
    public static function filterVisit(array $only): array
    {
        return [
            'preserveState' => true,
            'preserveScroll' => true,
            'replace' => true,
            'only' => $only,
        ];
    }
}

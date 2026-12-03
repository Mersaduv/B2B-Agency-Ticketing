/**
 * Normalize Inertia list props that may be:
 * - a plain array
 * - a Laravel paginator ({ data: [...] })
 * - a double-wrapped / keyed object
 */
export function asList(value) {
    if (Array.isArray(value)) {
        return value;
    }

    if (value == null) {
        return [];
    }

    if (typeof value !== 'object') {
        return [];
    }

    if (Array.isArray(value.data)) {
        return value.data;
    }

    // Double-wrapped paginator: { data: { data: [...] } }
    if (value.data && typeof value.data === 'object' && Array.isArray(value.data.data)) {
        return value.data.data;
    }

    // Array-like object / keyed dictionary of rows
    if (value.data && typeof value.data === 'object') {
        const nested = Object.values(value.data);
        if (nested.length > 0 && nested.every((item) => item && typeof item === 'object' && !Array.isArray(item))) {
            return nested;
        }
    }

    // Avoid treating paginator meta objects as rows
    if ('current_page' in value || 'next_page_url' in value || 'path' in value) {
        return [];
    }

    return [];
}

/**
 * Pagination meta compatible with ModernPagination.
 * Supports both Laravel flat paginator JSON and { meta, links } shape.
 */
export function paginationMeta(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return null;
    }

    if (value.meta && typeof value.meta === 'object') {
        return value.meta;
    }

    if ('current_page' in value || 'last_page' in value || 'total' in value) {
        return value;
    }

    return null;
}

export function paginationLinks(value) {
    if (!value || typeof value !== 'object') {
        return [];
    }

    if (Array.isArray(value.links)) {
        return value.links;
    }

    if (value.meta && Array.isArray(value.meta.links)) {
        return value.meta.links;
    }

    return [];
}

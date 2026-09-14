function getXsrfTokenFromCookie() {
    const match = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]*)/);
    return match ? decodeURIComponent(match[1]) : null;
}

export function getCsrfToken() {
    const metaToken = document
        .querySelector('meta[name="csrf-token"]')
        ?.getAttribute("content");

    return metaToken || getXsrfTokenFromCookie() || "";
}

export function syncCsrfToken(token) {
    if (!token) {
        return;
    }

    const meta = document.querySelector('meta[name="csrf-token"]');
    if (meta) {
        meta.setAttribute("content", token);
    }

    if (window.axios) {
        window.axios.defaults.headers.common["X-CSRF-TOKEN"] = token;
    }
}

export function csrfHeaders(extra = {}) {
    const metaToken = document
        .querySelector('meta[name="csrf-token"]')
        ?.getAttribute("content");
    const xsrfToken = getXsrfTokenFromCookie();

    const headers = {
        "X-Requested-With": "XMLHttpRequest",
        ...extra,
    };

    if (metaToken) {
        headers["X-CSRF-TOKEN"] = metaToken;
    } else if (xsrfToken) {
        headers["X-XSRF-TOKEN"] = xsrfToken;
    }

    return headers;
}

export function csrfFetch(url, options = {}) {
    const { headers = {}, ...rest } = options;

    return fetch(url, {
        credentials: "same-origin",
        ...rest,
        headers: csrfHeaders(headers),
    });
}

import { Deferred } from '@inertiajs/react';

function ChartFallback({ title = 'در حال بارگذاری نمودار…' }) {
    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 h-72 animate-pulse">
            <div className="h-4 bg-gray-200 rounded w-40 mb-6" />
            <div className="h-48 bg-gray-100 rounded-lg" />
            <p className="sr-only">{title}</p>
        </div>
    );
}

/**
 * Renders children after Inertia deferred props arrive.
 * data: prop name(s) that were wrapped with Inertia::defer().
 */
export default function DeferredBlock({ data, fallback, children }) {
    return (
        <Deferred data={data} fallback={fallback || <ChartFallback />}>
            {children}
        </Deferred>
    );
}

export { ChartFallback };

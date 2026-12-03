import SkeletonLoader from '@/Components/SkeletonLoader';
import SkeletonStats from '@/Components/SkeletonStats';

/**
 * Full-page content skeleton used during Inertia navigations.
 * variant: list | cards | dashboard | form | table
 */
export default function PageSkeleton({
    variant = 'list',
    stats = 4,
    className = '',
}) {
    return (
        <div className={`space-y-6 animate-pulse ${className}`} aria-busy="true" aria-live="polite">
            {/* Header skeleton */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="space-y-2">
                    <div className="h-7 bg-gray-200 rounded w-48" />
                    <div className="h-4 bg-gray-100 rounded w-72 max-w-full" />
                </div>
                <div className="flex gap-2">
                    <div className="h-10 bg-gray-200 rounded-lg w-28" />
                    <div className="h-10 bg-gray-200 rounded-lg w-32" />
                </div>
            </div>

            {(variant === 'list' || variant === 'dashboard' || variant === 'cards') && (
                <SkeletonStats cards={stats} />
            )}

            {/* Filter bar skeleton */}
            {(variant === 'list' || variant === 'table') && (
                <div className="bg-white rounded-xl border border-gray-200 p-4">
                    <div className="flex flex-wrap gap-3">
                        <div className="h-10 bg-gray-100 rounded-lg flex-1 min-w-[200px]" />
                        <div className="h-10 bg-gray-100 rounded-lg w-32" />
                        <div className="h-10 bg-gray-100 rounded-lg w-32" />
                        <div className="h-10 bg-gray-100 rounded-lg w-28" />
                    </div>
                </div>
            )}

            {variant === 'cards' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <SkeletonLoader key={i} type="card" />
                    ))}
                </div>
            )}

            {(variant === 'list' || variant === 'table') && (
                <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                    <SkeletonLoader type="table" columns={6} rows={8} showHeader />
                </div>
            )}

            {variant === 'dashboard' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white rounded-xl border border-gray-200 p-6 h-72">
                        <div className="h-5 bg-gray-200 rounded w-40 mb-6" />
                        <div className="h-48 bg-gray-100 rounded-lg" />
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 p-6 h-72">
                        <div className="h-5 bg-gray-200 rounded w-40 mb-6" />
                        <div className="h-48 bg-gray-100 rounded-lg" />
                    </div>
                    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden lg:col-span-2">
                        <SkeletonLoader type="table" columns={5} rows={5} showHeader />
                    </div>
                </div>
            )}

            {variant === 'form' && (
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                    <SkeletonLoader type="form" />
                </div>
            )}
        </div>
    );
}

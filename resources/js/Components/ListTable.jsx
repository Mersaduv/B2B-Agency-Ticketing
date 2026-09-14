import SkeletonLoader from '@/Components/SkeletonLoader';
import ModernPagination from '@/Components/ModernPagination';

export default function ListTable({
    children,
    isLoading = false,
    skeletonColumns = 6,
    skeletonRows = 8,
    pagination,
    className = '',
}) {
    return (
        <div className={`bg-white rounded-2xl shadow-lg border border-gray-200 relative overflow-hidden ${className}`}>
            {isLoading ? (
                <div className="p-4">
                    <SkeletonLoader type="table" columns={skeletonColumns} rows={skeletonRows} showHeader={false} />
                </div>
            ) : (
                <>
                    {children}
                    {pagination?.links && (
                        <div className="px-6 py-4 border-t border-gray-200">
                            <ModernPagination links={pagination.links} meta={pagination.meta} />
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

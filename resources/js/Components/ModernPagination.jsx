import { router } from '@inertiajs/react';
import { FaChevronLeft, FaChevronRight, FaEllipsisH, FaAngleDoubleRight, FaAngleDoubleLeft } from 'react-icons/fa';

export default function ModernPagination({ links, meta, className = '', onPageChange }) {
    if (!links || !meta) return null;

    // Convert links to array if it's an object
    const linksArray = Array.isArray(links) ? links : Object.values(links || {});
    if (linksArray.length === 0) return null;

    const currentPage = meta?.current_page || 1;
    const lastPage = meta?.last_page || 1;
    const total = meta?.total || 0;
    const perPage = meta?.per_page || 20;

    // Don't show pagination if only one page
    if (lastPage <= 1 && total <= perPage) return null;

    // Get current URL parameters to preserve filters
    const getCurrentParams = () => {
        const urlParams = new URLSearchParams(window.location.search);
        const params = {};
        for (const [key, value] of urlParams.entries()) {
            if (key !== 'page' && key !== 'per_page') {
                params[key] = value;
            }
        }
        return params;
    };

    const getPageNumbers = () => {
        const pages = [];
        const delta = 2; // Number of pages to show around current page

        // Calculate range
        const range = [];
        const rangeWithDots = [];

        for (let i = Math.max(2, currentPage - delta); i <= Math.min(lastPage - 1, currentPage + delta); i++) {
            range.push(i);
        }

        if (currentPage - delta > 2) {
            rangeWithDots.push(1, '...');
        } else {
            rangeWithDots.push(1);
        }

        rangeWithDots.push(...range);

        if (currentPage + delta < lastPage - 1) {
            rangeWithDots.push('...', lastPage);
        } else {
            rangeWithDots.push(lastPage);
        }

        return rangeWithDots;
    };

    const pageNumbers = getPageNumbers();

    return (
        <div className={`bg-white px-6 py-4 border-t border-gray-200 ${className}`}>
            <div className="flex items-center justify-between">
                {/* Mobile Navigation */}
                <div className="flex-1 flex justify-between sm:hidden">
                    {linksArray[0]?.url && (
                        <button
                            onClick={() => {
                                const currentParams = getCurrentParams();
                                router.get(window.location.pathname, {
                                    ...currentParams,
                                    page: currentPage - 1
                                }, {
                                    preserveState: true,
                                    replace: true
                                });
                            }}
                            className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors duration-200"
                        >
                            <FaChevronRight className="w-4 h-4 ml-2" />
                            قبلی
                        </button>
                    )}
                    {linksArray[linksArray.length - 1]?.url && (
                        <button
                            onClick={() => {
                                const currentParams = getCurrentParams();
                                router.get(window.location.pathname, {
                                    ...currentParams,
                                    page: currentPage + 1
                                }, {
                                    preserveState: true,
                                    replace: true
                                });
                            }}
                            className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-lg text-gray-700 bg-white hover:bg-gray-50 transition-colors duration-200"
                        >
                            بعدی
                            <FaChevronLeft className="w-4 h-4 mr-2" />
                        </button>
                    )}
                </div>

                {/* Desktop Navigation */}
                <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                    {/* Info */}
                    <div className="flex items-center space-x-4 space-x-reverse">
                        <div className="text-sm text-gray-700">
                            نمایش{' '}
                            <span className="font-medium text-gray-900">{meta?.from || 0}</span>
                            {' '}تا{' '}
                            <span className="font-medium text-gray-900">{meta?.to || 0}</span>
                            {' '}از{' '}
                            <span className="font-medium text-gray-900">{total}</span>
                            {' '}نتیجه
                        </div>

                        {/* Per Page Selector */}
                        <div className="flex items-center space-x-2 space-x-reverse">
                            <span className="text-sm text-gray-600">نمایش:</span>
                            <select
                                className="text-sm border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                value={perPage}
                                onChange={(e) => {
                                    // Handle per page change
                                    const newPerPage = e.target.value;
                                    const currentParams = getCurrentParams();
                                    router.get(window.location.pathname, {
                                        ...currentParams,
                                        per_page: newPerPage,
                                        page: 1 // Reset to first page
                                    }, {
                                        preserveState: true,
                                        replace: true
                                    });
                                }}
                            >
                                <option value="10">10</option>
                                <option value="20">20</option>
                                <option value="50">50</option>
                                <option value="100">100</option>
                            </select>
                        </div>
                    </div>

                    {/* Pagination */}
                    <nav className="flex items-center space-x-1 space-x-reverse">
                        {/* First Page */}
                        {currentPage > 1 && (
                            <button
                                onClick={() => {
                                    if (onPageChange) onPageChange();
                                    const currentParams = getCurrentParams();
                                    router.get(window.location.pathname, {
                                        ...currentParams,
                                        page: 1
                                    }, {
                                        preserveState: true,
                                        replace: true
                                    });
                                }}
                                className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:text-gray-700 transition-colors duration-200"
                                title="صفحه اول"
                            >
                                <FaAngleDoubleRight className="w-4 h-4" />
                            </button>
                        )}

                        {/* Previous */}
                        {linksArray[0]?.url && (
                            <button
                                onClick={() => {
                                    if (onPageChange) onPageChange();
                                    const currentParams = getCurrentParams();
                                    router.get(window.location.pathname, {
                                        ...currentParams,
                                        page: currentPage - 1
                                    }, {
                                        preserveState: true,
                                        replace: true
                                    });
                                }}
                                className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:text-gray-700 transition-colors duration-200"
                                title="صفحه قبلی"
                            >
                                <FaChevronRight className="w-4 h-4 ml-1" />
                            </button>
                        )}

                        {/* Page Numbers */}
                        <div className="flex items-center space-x-1 space-x-reverse">
                            {pageNumbers.map((page, index) => {
                                if (page === '...') {
                                    return (
                                        <span
                                            key={`ellipsis-${index}`}
                                            className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-400"
                                        >
                                            <FaEllipsisH className="w-4 h-4" />
                                        </span>
                                    );
                                }

                                const link = linksArray.find(l => l.label === page.toString());
                                const isActive = link?.active || false;

                                return (
                                    <button
                                        key={page}
                                        onClick={() => {
                                            if (onPageChange) onPageChange();
                                            const currentParams = getCurrentParams();
                                            router.get(window.location.pathname, {
                                                ...currentParams,
                                                page: page
                                            }, {
                                                preserveState: true,
                                                replace: true
                                            });
                                        }}
                                        className={`inline-flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200 ${
                                            isActive
                                                ? 'bg-blue-600 text-white shadow-sm'
                                                : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50 hover:text-gray-700'
                                        }`}
                                    >
                                        {page}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Next */}
                        {linksArray[linksArray.length - 1]?.url && (
                            <button
                                onClick={() => {
                                    if (onPageChange) onPageChange();
                                    const currentParams = getCurrentParams();
                                    router.get(window.location.pathname, {
                                        ...currentParams,
                                        page: currentPage + 1
                                    }, {
                                        preserveState: true,
                                        replace: true
                                    });
                                }}
                                className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:text-gray-700 transition-colors duration-200"
                                title="صفحه بعدی"
                            >
                                <FaChevronLeft className="w-4 h-4 mr-1" />
                            </button>
                        )}

                        {/* Last Page */}
                        {currentPage < lastPage && (
                            <button
                                onClick={() => {
                                    if (onPageChange) onPageChange();
                                    const currentParams = getCurrentParams();
                                    router.get(window.location.pathname, {
                                        ...currentParams,
                                        page: lastPage
                                    }, {
                                        preserveState: true,
                                        replace: true
                                    });
                                }}
                                className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:text-gray-700 transition-colors duration-200"
                                title="صفحه آخر"
                            >
                                <FaAngleDoubleLeft className="w-4 h-4" />
                            </button>
                        )}
                    </nav>
                </div>
            </div>
        </div>
    );
}

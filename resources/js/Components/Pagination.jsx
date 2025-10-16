import { Link } from '@inertiajs/react';
import { FaChevronLeft, FaChevronRight, FaEllipsisH } from 'react-icons/fa';

export default function Pagination({ links, meta, className = '' }) {
    if (!links || links.length <= 3) return null;

    const getPageNumbers = () => {
        const pages = [];
        const currentPage = meta?.current_page || 1;
        const lastPage = meta?.last_page || 1;

        // Always show first page
        if (currentPage > 3) {
            pages.push(1);
            if (currentPage > 4) {
                pages.push('ellipsis-start');
            }
        }

        // Show pages around current page
        const start = Math.max(1, currentPage - 2);
        const end = Math.min(lastPage, currentPage + 2);

        for (let i = start; i <= end; i++) {
            pages.push(i);
        }

        // Always show last page
        if (currentPage < lastPage - 2) {
            if (currentPage < lastPage - 3) {
                pages.push('ellipsis-end');
            }
            pages.push(lastPage);
        }

        return pages;
    };

    const pageNumbers = getPageNumbers();

    return (
        <div className={`flex items-center justify-between ${className}`}>
            {/* Info */}
            <div className="flex items-center space-x-2 space-x-reverse">
                <div className="text-sm text-gray-700">
                    نمایش{' '}
                    <span className="font-medium text-gray-900">{meta?.from || 0}</span>
                    {' '}تا{' '}
                    <span className="font-medium text-gray-900">{meta?.to || 0}</span>
                    {' '}از{' '}
                    <span className="font-medium text-gray-900">{meta?.total || 0}</span>
                    {' '}نتیجه
                </div>
            </div>

            {/* Pagination */}
            <nav className="flex items-center space-x-1 space-x-reverse">
                {/* Previous Button */}
                {links[0]?.url && (
                    <Link
                        href={links[0].url}
                        className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:text-gray-700 transition-colors duration-200"
                    >
                        <FaChevronRight className="w-4 h-4 ml-1" />
                        قبلی
                    </Link>
                )}

                {/* Page Numbers */}
                <div className="flex items-center space-x-1 space-x-reverse">
                    {pageNumbers.map((page, index) => {
                        if (page === 'ellipsis-start' || page === 'ellipsis-end') {
                            return (
                                <span
                                    key={`ellipsis-${index}`}
                                    className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-400"
                                >
                                    <FaEllipsisH className="w-4 h-4" />
                                </span>
                            );
                        }

                        const link = links.find(l => l.label === page.toString());
                        const isActive = link?.active || false;

                        return (
                            <Link
                                key={page}
                                href={link?.url || '#'}
                                className={`inline-flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200 ${
                                    isActive
                                        ? 'bg-blue-600 text-white shadow-sm'
                                        : 'text-gray-500 bg-white border border-gray-300 hover:bg-gray-50 hover:text-gray-700'
                                } ${!link?.url ? 'cursor-not-allowed opacity-50' : ''}`}
                            >
                                {page}
                            </Link>
                        );
                    })}
                </div>

                {/* Next Button */}
                {links[links.length - 1]?.url && (
                    <Link
                        href={links[links.length - 1].url}
                        className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:text-gray-700 transition-colors duration-200"
                    >
                        بعدی
                        <FaChevronLeft className="w-4 h-4 mr-1" />
                    </Link>
                )}
            </nav>
        </div>
    );
}

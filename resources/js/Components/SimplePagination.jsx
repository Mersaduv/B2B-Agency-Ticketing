import { Link } from '@inertiajs/react';
import { FaChevronLeft, FaChevronRight } from 'react-icons/fa';

export default function SimplePagination({ links, meta, className = '' }) {
    if (!links || links.length <= 3) return null;

    return (
        <div className={`flex items-center justify-between ${className}`}>
            {/* Info */}
            <div className="text-sm text-gray-700">
                نمایش{' '}
                <span className="font-medium text-gray-900">{meta?.from || 0}</span>
                {' '}تا{' '}
                <span className="font-medium text-gray-900">{meta?.to || 0}</span>
                {' '}از{' '}
                <span className="font-medium text-gray-900">{meta?.total || 0}</span>
                {' '}نتیجه
            </div>

            {/* Navigation */}
            <div className="flex items-center space-x-2 space-x-reverse">
                {/* Previous */}
                {links[0]?.url && (
                    <Link
                        href={links[0].url}
                        className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:text-gray-700 transition-colors duration-200"
                    >
                        <FaChevronRight className="w-4 h-4 ml-2" />
                        قبلی
                    </Link>
                )}

                {/* Page Info */}
                <div className="px-4 py-2 text-sm text-gray-600 bg-gray-50 rounded-lg">
                    صفحه {meta?.current_page || 1} از {meta?.last_page || 1}
                </div>

                {/* Next */}
                {links[links.length - 1]?.url && (
                    <Link
                        href={links[links.length - 1].url}
                        className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-500 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:text-gray-700 transition-colors duration-200"
                    >
                        بعدی
                        <FaChevronLeft className="w-4 h-4 mr-2" />
                    </Link>
                )}
            </div>
        </div>
    );
}

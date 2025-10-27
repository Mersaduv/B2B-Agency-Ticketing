import { useState } from 'react';
import { FaFilter, FaCog } from 'react-icons/fa';

/**
 * کامپوننت فیلتر پیشرفته قابل استفاده مجدد
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - محتوای فیلترها
 * @param {Function} props.onReset - تابع برای پاک کردن فیلترها
 * @param {number} props.resultCount - تعداد نتایج
 * @param {boolean} props.defaultOpen - باز بودن پیش‌فرض فیلتر
 */
export default function AdvancedFilter({
    children,
    onReset,
    resultCount = 0,
    defaultOpen = false
}) {
    const [showFilters, setShowFilters] = useState(defaultOpen);

    return (
        <>
            {/* Filter Toggle Button */}
            {!showFilters && (
                        <div className="mb-6 w-full">
                            <button
                                onClick={() => setShowFilters(true)}
                                className="inline-flex w-full items-center px-6 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl hover:from-blue-100 hover:to-indigo-100 hover:border-blue-300 transition-all duration-300 shadow-sm hover:shadow-md"
                            >
                                <div className="p-2 bg-blue-100 rounded-lg ml-3">
                                    <FaFilter className="h-5 w-5 text-blue-600" />
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-semibold text-gray-900">فیلترها</div>
                                </div>
                            </button>
                        </div>
                    )}

            {/* Advanced Filters */}
            <div className={`transition-all duration-700 ease-in-out overflow-hidden ${
                        showFilters
                            ? 'max-h-screen opacity-100 mb-6 transform scale-100'
                            : 'max-h-0 opacity-0 mb-0 transform scale-95'
                    }`}>
                <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-2xl border border-gray-200 shadow-lg transform transition-all duration-500">
                    {/* Filter Header */}
                    <div className="bg-white px-6 py-4 border-b border-gray-100">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3 space-x-reverse">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <FaFilter className="h-5 w-5 text-blue-600" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900">فیلترهای پیشرفته</h3>
                                </div>
                            </div>
                            <button
                                onClick={() => setShowFilters(!showFilters)}
                                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                title={showFilters ? 'بستن فیلترها' : 'باز کردن فیلترها'}
                            >
                                <FaCog className={`h-4 w-4 transition-transform duration-300 ${showFilters ? 'rotate-45' : 'rotate-0'}`} />
                            </button>
                        </div>
                    </div>

                    {/* Filter Content */}
                    <div className={`p-6 transition-all duration-500 delay-200 ${
                        showFilters
                            ? 'opacity-100 transform translate-y-0 scale-100'
                            : 'opacity-0 transform -translate-y-8 scale-95'
                    }`}>
                        {children}

                        {/* Filter Actions */}
                        <div className={`flex items-center justify-between mt-6 pt-6 border-t border-gray-200 transition-all duration-500 delay-600 ${
                            showFilters
                                ? 'opacity-100 transform translate-y-0'
                                : 'opacity-0 transform translate-y-4'
                        }`}>
                            <div className="flex items-center space-x-4 space-x-reverse">
                                <button
                                    onClick={onReset}
                                    className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200"
                                >
                                    <FaCog className="w-4 h-4 ml-2 rotate-180" />
                                    پاک کردن همه
                                </button>
                            </div>

                            <div className="flex items-center space-x-4 space-x-reverse">
                                <div className="flex items-center space-x-2 space-x-reverse">
                                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                                    <span className="text-sm font-medium text-gray-700">
                                        {resultCount || 0} نتیجه یافت شد
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}


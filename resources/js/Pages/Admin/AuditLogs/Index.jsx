import { Head, Link, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useState } from 'react';
import { FaEye, FaSearch, FaFilter, FaHistory, FaUser, FaClock, FaGlobe } from 'react-icons/fa';

export default function AuditLogsIndex({ auditLogs, users, actions, filters }) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [actionFilter, setActionFilter] = useState(filters.action || 'all');
    const [userFilter, setUserFilter] = useState(filters.user_id || 'all');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');

    const getActionBadge = (action) => {
        const actionColors = {
            'created': 'bg-green-100 text-green-800',
            'updated': 'bg-blue-100 text-blue-800',
            'deleted': 'bg-red-100 text-red-800',
            'login': 'bg-purple-100 text-purple-800',
            'logout': 'bg-gray-100 text-gray-800',
        };

        const actionLabels = {
            'created': 'ایجاد',
            'updated': 'ویرایش',
            'deleted': 'حذف',
            'login': 'ورود',
            'logout': 'خروج',
        };

        return (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                actionColors[action] || 'bg-gray-100 text-gray-800'
            }`}>
                {actionLabels[action] || action}
            </span>
        );
    };

    const getModelTypeLabel = (modelType) => {
        const modelLabels = {
            'App\\Models\\User': 'کاربر',
            'App\\Models\\Agency': 'آژانس',
            'App\\Models\\Role': 'نقش',
            'App\\Models\\Permission': 'مجوز',
        };

        return modelLabels[modelType] || modelType;
    };

    return (
        <AdminLayout>
            <Head title="گزارش فعالیت‌ها" />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                        <div className="p-6 text-gray-900">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-4 space-x-reverse">
                                    <div className="p-3 bg-purple-100 rounded-lg">
                                        <FaHistory className="h-6 w-6 text-purple-600" />
                                    </div>
                                    <div>
                                        <h1 className="text-2xl font-bold text-gray-900">
                                            گزارش فعالیت‌ها
                                        </h1>
                                        <p className="text-gray-600">
                                            مشاهده تمام فعالیت‌های انجام شده در سیستم
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Filters */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
                        <div className="p-6">
                            <div className="flex items-center mb-4">
                                <FaFilter className="h-5 w-5 text-gray-600 ml-2" />
                                <h3 className="text-lg font-medium text-gray-900">فیلترها</h3>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        جستجو
                                    </label>
                                    <div className="relative">
                                        <FaSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                                        <input
                                            type="text"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                            placeholder="جستجو در فعالیت‌ها..."
                                            className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        نوع فعالیت
                                    </label>
                                    <select
                                        value={actionFilter}
                                        onChange={(e) => setActionFilter(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="all">همه فعالیت‌ها</option>
                                        {actions.map(action => (
                                            <option key={action} value={action}>
                                                {action === 'created' ? 'ایجاد' :
                                                 action === 'updated' ? 'ویرایش' :
                                                 action === 'deleted' ? 'حذف' :
                                                 action === 'login' ? 'ورود' :
                                                 action === 'logout' ? 'خروج' : action}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        کاربر
                                    </label>
                                    <select
                                        value={userFilter}
                                        onChange={(e) => setUserFilter(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    >
                                        <option value="all">همه کاربران</option>
                                        {users.map(user => (
                                            <option key={user.id} value={user.id}>
                                                {user.name} ({user.email})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        از تاریخ
                                    </label>
                                    <input
                                        type="date"
                                        value={dateFrom}
                                        onChange={(e) => setDateFrom(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                        تا تاریخ
                                    </label>
                                    <input
                                        type="date"
                                        value={dateTo}
                                        onChange={(e) => setDateTo(e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-end space-x-4 space-x-reverse mt-4">
                                <button
                                    onClick={() => {
                                        setSearchTerm('');
                                        setActionFilter('all');
                                        setUserFilter('all');
                                        setDateFrom('');
                                        setDateTo('');
                                    }}
                                    className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
                                >
                                    پاک کردن فیلترها
                                </button>
                                <Link
                                    href={`/admin/audit-logs?search=${searchTerm}&action=${actionFilter}&user_id=${userFilter}&date_from=${dateFrom}&date_to=${dateTo}`}
                                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    اعمال فیلتر
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Audit Logs Table */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            فعالیت
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            مدل
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            کاربر
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            IP
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            تاریخ
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            عملیات
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {auditLogs.data.map((log) => (
                                        <tr key={log.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {getActionBadge(log.action)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-medium text-gray-900">
                                                    {getModelTypeLabel(log.model_type)}
                                                </div>
                                                <div className="text-sm text-gray-500">
                                                    ID: {log.model_id}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {log.user ? (
                                                    <div className="flex items-center">
                                                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                                                            {log.user.name.charAt(0).toUpperCase()}
                                                        </div>
                                                        <div className="mr-3">
                                                            <div className="text-sm font-medium text-gray-900">
                                                                {log.user.name}
                                                            </div>
                                                            <div className="text-sm text-gray-500">
                                                                {log.user.email}
                                                            </div>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-sm text-gray-400">سیستم</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center text-sm text-gray-500">
                                                    <FaGlobe className="h-4 w-4 ml-2" />
                                                    {log.ip_address || 'نامشخص'}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center text-sm text-gray-500">
                                                    <FaClock className="h-4 w-4 ml-2" />
                                                    {new Date(log.created_at).toLocaleDateString('fa-IR')}
                                                </div>
                                                <div className="text-xs text-gray-400">
                                                    {new Date(log.created_at).toLocaleTimeString('fa-IR')}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                <Link
                                                    href={`/admin/audit-logs/${log.id}`}
                                                    className="text-blue-600 hover:text-blue-900 p-1 rounded"
                                                    title="مشاهده جزئیات"
                                                >
                                                    <FaEye className="w-4 h-4" />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {auditLogs.links && (
                            <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
                                <div className="flex items-center justify-between">
                                    <div className="flex-1 flex justify-between sm:hidden">
                                        {auditLogs.prev_page_url && (
                                            <Link
                                                href={auditLogs.prev_page_url}
                                                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                                            >
                                                قبلی
                                            </Link>
                                        )}
                                        {auditLogs.next_page_url && (
                                            <Link
                                                href={auditLogs.next_page_url}
                                                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                                            >
                                                بعدی
                                            </Link>
                                        )}
                                    </div>
                                    <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                                        <div>
                                            <p className="text-sm text-gray-700">
                                                نمایش{' '}
                                                <span className="font-medium">{auditLogs.from}</span>
                                                {' '}تا{' '}
                                                <span className="font-medium">{auditLogs.to}</span>
                                                {' '}از{' '}
                                                <span className="font-medium">{auditLogs.total}</span>
                                                {' '}نتیجه
                                            </p>
                                        </div>
                                        <div>
                                            <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                                                {auditLogs.links.map((link, index) => (
                                                    <Link
                                                        key={index}
                                                        href={link.url || '#'}
                                                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                                            link.active
                                                                ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                                                                : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                                                        } ${!link.url ? 'cursor-not-allowed opacity-50' : ''}`}
                                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                                    />
                                                ))}
                                            </nav>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useState, useEffect, useRef } from 'react';
import { FaEye, FaHistory, FaUser, FaClock, FaGlobe } from 'react-icons/fa';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSelect from '@/Components/FilterSelect';

export default function AuditLogsIndex({ auditLogs, users, actions, filters }) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [actionFilter, setActionFilter] = useState(filters.action || 'all');
    const [userFilter, setUserFilter] = useState(filters.user_id || 'all');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const isFirstRender = useRef(true);

    const activeFilterCount = [
        actionFilter !== 'all' ? actionFilter : '',
        userFilter !== 'all' ? userFilter : '',
        dateFrom,
        dateTo,
    ].filter(Boolean).length;

    const actionLabel = (action) => (
        action === 'created' ? 'ایجاد' :
        action === 'updated' ? 'ویرایش' :
        action === 'deleted' ? 'حذف' :
        action === 'login' ? 'ورود' :
        action === 'logout' ? 'خروج' : action
    );

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timeoutId = setTimeout(() => {
            const params = {};
            if (searchTerm) params.search = searchTerm;
            if (actionFilter && actionFilter !== 'all') params.action = actionFilter;
            if (userFilter && userFilter !== 'all') params.user_id = userFilter;
            if (dateFrom) params.date_from = dateFrom;
            if (dateTo) params.date_to = dateTo;

            router.get('/admin/audit-logs', params, {
                preserveState: true,
                replace: true,
            });
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [searchTerm, actionFilter, userFilter, dateFrom, dateTo]);

    const resetFilters = () => {
        setActionFilter('all');
        setUserFilter('all');
        setDateFrom('');
        setDateTo('');
    };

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
                    <AdvancedFilter
                        searchValue={searchTerm}
                        onSearchChange={setSearchTerm}
                        searchPlaceholder="جستجو در فعالیت‌ها..."
                        onReset={resetFilters}
                        resultCount={auditLogs?.total || 0}
                        activeCount={activeFilterCount}
                    >
                        <FilterSelect
                            label="نوع فعالیت"
                            value={actionFilter === 'all' ? '' : actionFilter}
                            onChange={(e) => setActionFilter(e.target.value || 'all')}
                            options={actions.map((action) => ({
                                value: action,
                                label: actionLabel(action),
                            }))}
                            placeholder="همه فعالیت‌ها"
                            icon={FaHistory}
                        />
                        <FilterSelect
                            label="کاربر"
                            value={userFilter === 'all' ? '' : String(userFilter)}
                            onChange={(e) => setUserFilter(e.target.value || 'all')}
                            options={users.map((user) => ({
                                value: user.id,
                                label: `${user.name} (${user.email})`,
                            }))}
                            placeholder="همه کاربران"
                            icon={FaUser}
                        />
                        <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-gray-600">از تاریخ</label>
                            <input
                                type="date"
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                                className="w-full pr-4 pl-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-gray-600">تا تاریخ</label>
                            <input
                                type="date"
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                                className="w-full pr-4 pl-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                        </div>
                    </AdvancedFilter>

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

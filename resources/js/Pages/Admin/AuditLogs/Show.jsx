import { Head, Link } from '@inertiajs/react';
import { formatDate, formatTime, formatDateTime } from '@/Utils/formatters';
import AdminLayout from '@/Layouts/AdminLayout';
import { FaArrowRight, FaUser, FaClock, FaGlobe, FaHistory, FaCode, FaEye } from 'react-icons/fa';

export default function AuditLogShow({ auditLog }) {
    const formatJsonData = (data) => {
        if (!data) return 'هیچ داده‌ای موجود نیست';
        return JSON.stringify(data, null, 2);
    };

    const getActionColor = (action) => {
        const colors = {
            'created': 'text-green-600 bg-green-100',
            'updated': 'text-blue-600 bg-blue-100',
            'deleted': 'text-red-600 bg-red-100',
            'login': 'text-purple-600 bg-purple-100',
            'logout': 'text-gray-600 bg-gray-100',
        };
        return colors[auditLog.action] || 'text-gray-600 bg-gray-100';
    };

    const getActionLabel = (action) => {
        const labels = {
            'created': 'ایجاد',
            'updated': 'ویرایش',
            'deleted': 'حذف',
            'login': 'ورود',
            'logout': 'خروج',
        };
        return labels[action] || action;
    };

    const getModelTypeLabel = (modelType) => {
        const labels = {
            'App\\Models\\User': 'کاربر',
            'App\\Models\\Agency': 'آژانس',
            'App\\Models\\Role': 'نقش',
            'App\\Models\\Permission': 'مجوز',
        };
        return labels[modelType] || modelType;
    };

    return (
        <AdminLayout>
            <Head title="جزئیات فعالیت" />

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
                                            جزئیات فعالیت
                                        </h1>
                                        <p className="text-gray-600">
                                            مشاهده جزئیات کامل فعالیت انجام شده
                                        </p>
                                    </div>
                                </div>
                                <Link
                                    href="/admin/audit-logs"
                                    className="inline-flex items-center px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white text-sm font-medium rounded-lg transition-colors duration-200"
                                >
                                    <FaArrowRight className="h-4 w-4 ml-2" />
                                    بازگشت به لیست
                                </Link>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Main Info */}
                        <div className="lg:col-span-2 space-y-6">
                            {/* Activity Details */}
                            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                                <div className="p-6">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                        اطلاعات فعالیت
                                    </h3>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                نوع فعالیت
                                            </label>
                                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getActionColor(auditLog.action)}`}>
                                                {getActionLabel(auditLog.action)}
                                            </span>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                مدل
                                            </label>
                                            <p className="text-sm text-gray-900">
                                                {getModelTypeLabel(auditLog.model_type)}
                                            </p>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                شناسه مدل
                                            </label>
                                            <p className="text-sm text-gray-900">
                                                {auditLog.model_id}
                                            </p>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                تاریخ و زمان
                                            </label>
                                            <div className="flex items-center text-sm text-gray-900">
                                                <FaClock className="h-4 w-4 ml-2" />
                                                {formatDate(auditLog.created_at)} - {formatTime(auditLog.created_at)}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Changes */}
                            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                                <div className="p-6">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                        تغییرات انجام شده
                                    </h3>

                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                        {/* Old Values */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                مقادیر قبلی
                                            </label>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <pre className="text-xs text-gray-800 whitespace-pre-wrap overflow-x-auto">
                                                    {formatJsonData(auditLog.old_values)}
                                                </pre>
                                            </div>
                                        </div>

                                        {/* New Values */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                مقادیر جدید
                                            </label>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <pre className="text-xs text-gray-800 whitespace-pre-wrap overflow-x-auto">
                                                    {formatJsonData(auditLog.new_values)}
                                                </pre>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Sidebar */}
                        <div className="space-y-6">
                            {/* User Info */}
                            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                                <div className="p-6">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                        اطلاعات کاربر
                                    </h3>

                                    {auditLog.user ? (
                                        <div className="space-y-4">
                                            <div className="flex items-center space-x-3 space-x-reverse">
                                                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                                                    {auditLog.user.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="text-sm font-medium text-gray-900">
                                                        {auditLog.user.name}
                                                    </div>
                                                    <div className="text-sm text-gray-500">
                                                        {auditLog.user.email}
                                                    </div>
                                                </div>
                                            </div>

                                            <Link
                                                href={`/admin/users/${auditLog.user.id}`}
                                                className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800"
                                            >
                                                <FaUser className="h-4 w-4 ml-2" />
                                                مشاهده پروفایل کاربر
                                            </Link>
                                        </div>
                                    ) : (
                                        <div className="text-center py-4">
                                            <FaUser className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                                            <p className="text-sm text-gray-500">سیستم</p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Technical Info */}
                            <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                                <div className="p-6">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                        اطلاعات فنی
                                    </h3>

                                    <div className="space-y-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                آدرس IP
                                            </label>
                                            <div className="flex items-center text-sm text-gray-900">
                                                <FaGlobe className="h-4 w-4 ml-2" />
                                                {auditLog.ip_address || 'نامشخص'}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                                User Agent
                                            </label>
                                            <div className="text-xs text-gray-600 bg-gray-50 rounded p-2 break-all">
                                                {auditLog.user_agent || 'نامشخص'}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

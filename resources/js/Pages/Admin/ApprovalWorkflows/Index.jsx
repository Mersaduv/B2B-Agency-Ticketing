import React from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import {
    FaPlus,
    FaEdit,
    FaTrash,
    FaToggleOn,
    FaToggleOff,
    FaClock,
    FaUsers,
    FaCoins,
    FaCheckCircle,
    FaTimesCircle,
    FaEye,
} from 'react-icons/fa';
import AdminLayout from '@/Layouts/AdminLayout';
import { formatAmount, formatNumber } from '@/Utils/formatters';

const ROLE_LABELS = {
    admin: 'مدیر',
    manager: 'مدیر ارشد',
    supervisor: 'ناظر',
    director: 'مدیرکل',
};

export default function Index({ workflows }) {
    const { flash } = usePage().props;

    const toggleWorkflowStatus = (workflowId) => {
        if (confirm('آیا از تغییر وضعیت این گردش کار اطمینان دارید؟')) {
            router.post(`/admin/approval-workflows/${workflowId}/toggle-status`);
        }
    };

    const deleteWorkflow = (workflowId) => {
        if (confirm('آیا از حذف این گردش کار اطمینان دارید؟ این عمل قابل بازگشت نیست.')) {
            router.delete(`/admin/approval-workflows/${workflowId}`);
        }
    };

    const getStatusBadge = (isActive) => {
        return isActive ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                <FaCheckCircle className="w-3 h-3" />
                فعال
            </span>
        ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700">
                <FaTimesCircle className="w-3 h-3" />
                غیرفعال
            </span>
        );
    };

    const formatChain = (chain = []) =>
        chain.map((role) => ROLE_LABELS[role] || role).join(' ← ');

    return (
        <AdminLayout>
            <Head title="گردش کار تأیید" />

            <div className="min-h-screen bg-gray-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6" dir="rtl">
                    <div className="mb-6 sm:mb-8">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white rounded-2xl shadow-lg border border-gray-200 px-6 sm:px-8 py-6">
                            <div>
                                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">گردش کار تأیید</h1>
                                <p className="mt-1 sm:mt-2 text-sm sm:text-base text-gray-600">
                                    مدیریت گردش‌کارهای تأیید شارژ کیف‌پول و آستانه‌های مبلغ
                                </p>
                            </div>
                            <Link
                                href="/admin/approval-workflows/create"
                                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
                            >
                                <FaPlus className="w-4 h-4" />
                                گردش کار جدید
                            </Link>
                        </div>
                    </div>

                    {flash?.success && (
                        <div className="mb-6 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-xl text-sm">
                            {flash.success}
                        </div>
                    )}
                    {flash?.error && (
                        <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-sm">
                            {flash.error}
                        </div>
                    )}

                    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100">
                            <h2 className="text-lg font-semibold text-gray-900">گردش‌کارهای پیکربندی‌شده</h2>
                        </div>

                        <div className="p-4 sm:p-6">
                            {workflows && workflows.length > 0 ? (
                                <div className="space-y-4">
                                    {workflows.map((workflow) => (
                                        <div
                                            key={workflow.id}
                                            className="p-5 bg-gradient-to-l from-white to-gray-50 border border-gray-200 rounded-xl hover:shadow-md transition-shadow"
                                        >
                                            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4">
                                                <div className="flex flex-wrap items-center gap-3">
                                                    <h3 className="text-lg font-semibold text-gray-900">
                                                        {workflow.name}
                                                    </h3>
                                                    {getStatusBadge(workflow.is_active)}
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Link
                                                        href={`/admin/approval-workflows/${workflow.id}`}
                                                        className="inline-flex items-center justify-center p-2 text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                                                        title="مشاهده"
                                                    >
                                                        <FaEye className="w-4 h-4" />
                                                    </Link>
                                                    <Link
                                                        href={`/admin/approval-workflows/${workflow.id}/edit`}
                                                        className="inline-flex items-center justify-center p-2 text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
                                                        title="ویرایش"
                                                    >
                                                        <FaEdit className="w-4 h-4" />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleWorkflowStatus(workflow.id)}
                                                        className={`inline-flex items-center justify-center p-2 rounded-lg transition-colors ${
                                                            workflow.is_active
                                                                ? 'text-orange-600 bg-orange-50 hover:bg-orange-100'
                                                                : 'text-green-600 bg-green-50 hover:bg-green-100'
                                                        }`}
                                                        title={workflow.is_active ? 'غیرفعال کردن' : 'فعال کردن'}
                                                    >
                                                        {workflow.is_active ? (
                                                            <FaToggleOff className="w-4 h-4" />
                                                        ) : (
                                                            <FaToggleOn className="w-4 h-4" />
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => deleteWorkflow(workflow.id)}
                                                        className="inline-flex items-center justify-center p-2 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                                                        title="حذف"
                                                    >
                                                        <FaTrash className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                                                <div className="flex items-start gap-3">
                                                    <div className="p-2 bg-green-100 rounded-lg">
                                                        <FaCoins className="w-4 h-4 text-green-700" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-medium text-gray-500">بازه مبلغ</p>
                                                        <p className="text-sm font-semibold text-gray-900 tabular-nums mt-0.5">
                                                            {formatAmount(workflow.min_amount)}
                                                            {workflow.max_amount
                                                                ? ` تا ${formatAmount(workflow.max_amount)}`
                                                                : ' به بالا'}{' '}
                                                            افغانی
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-start gap-3">
                                                    <div className="p-2 bg-blue-100 rounded-lg">
                                                        <FaUsers className="w-4 h-4 text-blue-700" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-medium text-gray-500">زنجیره تأیید</p>
                                                        <p className="text-sm font-semibold text-gray-900 mt-0.5">
                                                            {formatChain(workflow.approval_chain)}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-start gap-3">
                                                    <div className="p-2 bg-orange-100 rounded-lg">
                                                        <FaClock className="w-4 h-4 text-orange-700" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-medium text-gray-500">مهلت تأیید</p>
                                                        <p className="text-sm font-semibold text-gray-900 mt-0.5">
                                                            {formatNumber(workflow.timeout_hours)} ساعت
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-start gap-3">
                                                    <div className="p-2 bg-purple-100 rounded-lg">
                                                        <FaCheckCircle className="w-4 h-4 text-purple-700" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-medium text-gray-500">تأیید دوگانه</p>
                                                        <p className="text-sm font-semibold text-gray-900 mt-0.5">
                                                            {workflow.requires_dual_approval ? 'الزامی' : 'غیرالزامی'}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-16">
                                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <FaUsers className="w-8 h-8 text-gray-400" />
                                    </div>
                                    <h3 className="text-lg font-semibold text-gray-900 mb-2">گردش کاری تعریف نشده</h3>
                                    <p className="text-sm text-gray-600 mb-6">
                                        برای شروع، اولین گردش کار تأیید شارژ را ایجاد کنید
                                    </p>
                                    <Link
                                        href="/admin/approval-workflows/create"
                                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors"
                                    >
                                        <FaPlus className="w-4 h-4" />
                                        ایجاد گردش کار
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

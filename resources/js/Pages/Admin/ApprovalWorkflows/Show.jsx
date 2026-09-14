import { Head, Link } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import BackButton from '@/Components/BackButton';
import { FaCheckCircle, FaTimesCircle, FaCoins, FaUsers, FaClock } from 'react-icons/fa';
import { formatAmount, formatNumber } from '@/Utils/formatters';

const ROLE_LABELS = {
    admin: 'مدیر',
    manager: 'مدیر ارشد',
    supervisor: 'ناظر',
    director: 'مدیرکل',
};

export default function Show({ workflow }) {
    const chain = (workflow.approval_chain || []).map((role) => ROLE_LABELS[role] || role).join(' ← ');

    return (
        <AdminLayout>
            <Head title={workflow.name} />
            <div className="min-h-screen bg-gray-50">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6" dir="rtl">
                    <div className="mb-6 flex items-center justify-between gap-3">
                        <BackButton href="/admin/approval-workflows" />
                        <Link
                            href={`/admin/approval-workflows/${workflow.id}/edit`}
                            className="px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
                        >
                            ویرایش
                        </Link>
                    </div>

                    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                        <div className="px-6 sm:px-8 py-6 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900">{workflow.name}</h1>
                                <p className="mt-1 text-sm text-gray-600">جزئیات گردش کار تأیید شارژ</p>
                            </div>
                            {workflow.is_active ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                                    <FaCheckCircle className="w-3 h-3" />
                                    فعال
                                </span>
                            ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700">
                                    <FaTimesCircle className="w-3 h-3" />
                                    غیرفعال
                                </span>
                            )}
                        </div>

                        <div className="p-6 sm:p-8 space-y-5">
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
                                    <p className="text-sm font-semibold text-gray-900 mt-0.5">{chain || '—'}</p>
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
                </div>
            </div>
        </AdminLayout>
    );
}

import { Head, Link } from '@inertiajs/react';
import { formatDateTime } from '@/Utils/formatters';
import AdminLayout from '@/Layouts/AdminLayout';
import { FaArrowRight, FaServer } from 'react-icons/fa';

const STATUS_LABELS = {
    started: 'نیمه‌تمام',
    success: 'موفق',
    failed: 'ناموفق',
    cancelled: 'لغوشده',
    partial: 'ناقص',
};

const PANEL_LABELS = {
    admin: 'ادمین',
    agency: 'آژانس',
    transport: 'ترانسپورت',
    console: 'کنسول',
    job: 'جاب',
    system: 'سیستم',
};

const statusClass = (status) => ({
    success: 'bg-green-100 text-green-800',
    failed: 'bg-red-100 text-red-800',
    started: 'bg-amber-100 text-amber-800',
    cancelled: 'bg-gray-100 text-gray-700',
    partial: 'bg-orange-100 text-orange-800',
}[status] || 'bg-gray-100 text-gray-800');

function JsonBlock({ title, data }) {
    if (!data || (typeof data === 'object' && Object.keys(data).length === 0)) {
        return (
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                <h3 className="text-sm font-semibold text-gray-800 mb-2">{title}</h3>
                <p className="text-sm text-gray-500">موردی ثبت نشده</p>
            </div>
        );
    }

    return (
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h3 className="text-sm font-semibold text-gray-800 mb-2">{title}</h3>
            <pre className="text-xs text-gray-700 overflow-x-auto whitespace-pre-wrap dir-ltr text-left">
                {JSON.stringify(data, null, 2)}
            </pre>
        </div>
    );
}

export default function SystemReportsShow({ log, related }) {
    return (
        <AdminLayout>
            <Head title={`گزارش سیستم #${log.id}`} />

            <div className="py-12">
                <div className="max-w-5xl mx-auto sm:px-6 lg:px-8 space-y-6">
                    <div className="flex items-center justify-between gap-4">
                        <Link
                            href="/admin/system-reports"
                            className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-800"
                        >
                            <FaArrowRight className="w-3 h-3" />
                            بازگشت به گزارش سیستم
                        </Link>
                    </div>

                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6 border-b border-gray-100 flex items-start gap-4">
                            <div className="p-3 bg-slate-100 rounded-lg">
                                <FaServer className="h-5 w-5 text-slate-700" />
                            </div>
                            <div className="flex-1">
                                <div className="flex flex-wrap items-center gap-3">
                                    <h1 className="text-xl font-bold text-gray-900">
                                        {log.service} · {log.operation}
                                    </h1>
                                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusClass(log.status)}`}>
                                        {STATUS_LABELS[log.status] || log.status}
                                    </span>
                                </div>
                                <p className="text-sm text-gray-500 mt-1">
                                    شناسه #{log.id} · Correlation: <span className="font-mono dir-ltr">{log.correlation_id}</span>
                                </p>
                            </div>
                        </div>

                        <div className="p-6 grid md:grid-cols-2 gap-4 text-sm">
                            <div>
                                <div className="text-gray-500">پنل</div>
                                <div className="font-medium text-gray-900">{PANEL_LABELS[log.panel] || log.panel}</div>
                            </div>
                            <div>
                                <div className="text-gray-500">کاربر</div>
                                <div className="font-medium text-gray-900">
                                    {log.user ? `${log.user.name} (${log.user.email})` : 'سیستم'}
                                </div>
                            </div>
                            <div>
                                <div className="text-gray-500">آژانس</div>
                                <div className="font-medium text-gray-900">{log.agency?.name || '—'}</div>
                            </div>
                            <div>
                                <div className="text-gray-500">شرکت</div>
                                <div className="font-medium text-gray-900">{log.company?.name || '—'}</div>
                            </div>
                            <div>
                                <div className="text-gray-500">موجودیت</div>
                                <div className="font-medium text-gray-900">
                                    {log.entity_type ? `${log.entity_type} #${log.entity_id}` : '—'}
                                </div>
                            </div>
                            <div>
                                <div className="text-gray-500">مدت</div>
                                <div className="font-medium text-gray-900">
                                    {log.duration_ms != null ? `${log.duration_ms} ms` : '—'}
                                </div>
                            </div>
                            <div>
                                <div className="text-gray-500">شروع</div>
                                <div className="font-medium text-gray-900">{formatDateTime(log.started_at || log.created_at)}</div>
                            </div>
                            <div>
                                <div className="text-gray-500">پایان</div>
                                <div className="font-medium text-gray-900">
                                    {log.finished_at ? formatDateTime(log.finished_at) : '—'}
                                </div>
                            </div>
                        </div>

                        {log.error_message && (
                            <div className="px-6 pb-6">
                                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                                    <div className="font-semibold mb-1">پیام خطا</div>
                                    {log.error_message}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                        <JsonBlock title="متادیتای درخواست" data={log.request_meta} />
                        <JsonBlock title="اثرات مالی / جانبی" data={log.financial_side_effects} />
                    </div>

                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100">
                            <h2 className="font-semibold text-gray-900">عملیات هم‌Correlation</h2>
                            <p className="text-xs text-gray-500 mt-1">
                                زنجیره عملیات مرتبط برای تشخیص اینکه فروش و مالی هر دو ثبت شده‌اند یا نه
                            </p>
                        </div>
                        <div className="divide-y divide-gray-100">
                            {(related || []).length === 0 && (
                                <div className="px-6 py-8 text-center text-sm text-gray-500">
                                    عملیات مرتبط دیگری یافت نشد.
                                </div>
                            )}
                            {(related || []).map((item) => (
                                <Link
                                    key={item.id}
                                    href={`/admin/system-reports/${item.id}`}
                                    className="flex items-center justify-between gap-4 px-6 py-4 hover:bg-gray-50"
                                >
                                    <div>
                                        <div className="text-sm font-medium text-gray-900">
                                            {item.service} · {item.operation}
                                        </div>
                                        <div className="text-xs text-gray-500 mt-1">
                                            {item.entity_type ? `${item.entity_type} #${item.entity_id}` : 'بدون موجودیت'}
                                            {item.error_message ? ` · ${item.error_message}` : ''}
                                        </div>
                                    </div>
                                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusClass(item.status)}`}>
                                        {STATUS_LABELS[item.status] || item.status}
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

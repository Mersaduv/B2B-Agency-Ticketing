import { Head, Link, router } from '@inertiajs/react';
import { formatDate, formatTime } from '@/Utils/formatters';
import AdminLayout from '@/Layouts/AdminLayout';
import { useState, useEffect, useRef } from 'react';
import { FaEye, FaServer, FaExclamationTriangle } from 'react-icons/fa';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSelect from '@/Components/FilterSelect';
import JalaliDateInput from '@/Components/JalaliDateInput';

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

export default function SystemReportsIndex({ logs, stats, filters, options }) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [panel, setPanel] = useState(filters.panel || '');
    const [service, setService] = useState(filters.service || '');
    const [operation, setOperation] = useState(filters.operation || '');
    const [status, setStatus] = useState(filters.status || '');
    const [agencyId, setAgencyId] = useState(filters.agency_id ? String(filters.agency_id) : '');
    const [companyId, setCompanyId] = useState(filters.company_id ? String(filters.company_id) : '');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const [incompleteOnly, setIncompleteOnly] = useState(filters.incomplete_only === '1');
    const isFirstRender = useRef(true);

    const activeFilterCount = [
        panel, service, operation, status, agencyId, companyId, dateFrom, dateTo,
        incompleteOnly ? '1' : '',
    ].filter(Boolean).length;

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timeoutId = setTimeout(() => {
            const params = {};
            if (searchTerm) params.search = searchTerm;
            if (panel) params.panel = panel;
            if (service) params.service = service;
            if (operation) params.operation = operation;
            if (status) params.status = status;
            if (agencyId) params.agency_id = agencyId;
            if (companyId) params.company_id = companyId;
            if (dateFrom) params.date_from = dateFrom;
            if (dateTo) params.date_to = dateTo;
            if (incompleteOnly) params.incomplete_only = '1';

            router.get('/admin/system-reports', params, {
                preserveState: true,
                replace: true,
            });
        }, 400);

        return () => clearTimeout(timeoutId);
    }, [searchTerm, panel, service, operation, status, agencyId, companyId, dateFrom, dateTo, incompleteOnly]);

    const resetFilters = () => {
        setPanel('');
        setService('');
        setOperation('');
        setStatus('');
        setAgencyId('');
        setCompanyId('');
        setDateFrom('');
        setDateTo('');
        setIncompleteOnly(false);
        setSearchTerm('');
    };

    return (
        <AdminLayout>
            <Head title="گزارش سیستم" />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                        <div className="p-6 text-gray-900">
                            <div className="flex items-center space-x-4 space-x-reverse">
                                <div className="p-3 bg-slate-100 rounded-lg">
                                    <FaServer className="h-6 w-6 text-slate-700" />
                                </div>
                                <div>
                                    <h1 className="text-2xl font-bold text-gray-900">گزارش سیستم</h1>
                                    <p className="text-gray-600">
                                        رصد عملیات هر سه پنل — موفقیت، خطا، نیمه‌تمام و اثرات مالی
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
                        {[
                            { key: 'total', label: 'کل', value: stats.total, tone: 'bg-slate-50 text-slate-800' },
                            { key: 'success', label: 'موفق', value: stats.success, tone: 'bg-green-50 text-green-800' },
                            { key: 'failed', label: 'ناموفق', value: stats.failed, tone: 'bg-red-50 text-red-800' },
                            { key: 'started', label: 'نیمه‌تمام', value: stats.started, tone: 'bg-amber-50 text-amber-800' },
                            { key: 'partial', label: 'ناقص', value: stats.partial, tone: 'bg-orange-50 text-orange-800' },
                            { key: 'cancelled', label: 'لغوشده', value: stats.cancelled, tone: 'bg-gray-50 text-gray-700' },
                        ].map((card) => (
                            <div key={card.key} className={`rounded-lg border border-gray-200 p-4 ${card.tone}`}>
                                <div className="text-xs font-medium opacity-80">{card.label}</div>
                                <div className="text-2xl font-bold mt-1">{card.value}</div>
                            </div>
                        ))}
                    </div>

                    {(stats.failed > 0 || stats.started > 0) && (
                        <div className="mb-6 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900">
                            <FaExclamationTriangle className="mt-0.5 shrink-0" />
                            <p className="text-sm leading-6">
                                عملیات ناموفق یا نیمه‌تمام می‌تواند علت مغایرت مالی باشد
                                (مثلاً فروش ثبت شده ولی کیف‌پول کسر نشده، یا برعکس).
                                برای بررسی، فیلتر وضعیت «ناموفق» یا «نیمه‌تمام» را فعال کنید.
                            </p>
                        </div>
                    )}

                    <AdvancedFilter
                        searchValue={searchTerm}
                        onSearchChange={setSearchTerm}
                        searchPlaceholder="جستجو در سرویس، عملیات، خطا، correlation..."
                        onReset={resetFilters}
                        resultCount={logs?.total || 0}
                        activeCount={activeFilterCount}
                    >
                        <FilterSelect
                            label="پنل"
                            value={panel}
                            onChange={(e) => setPanel(e.target.value)}
                            options={(options.panels || []).map((p) => ({
                                value: p,
                                label: PANEL_LABELS[p] || p,
                            }))}
                            placeholder="همه پنل‌ها"
                        />
                        <FilterSelect
                            label="وضعیت"
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            options={(options.statuses || []).map((s) => ({
                                value: s,
                                label: STATUS_LABELS[s] || s,
                            }))}
                            placeholder="همه وضعیت‌ها"
                        />
                        <FilterSelect
                            label="سرویس"
                            value={service}
                            onChange={(e) => setService(e.target.value)}
                            options={(options.services || []).map((s) => ({ value: s, label: s }))}
                            placeholder="همه سرویس‌ها"
                        />
                        <FilterSelect
                            label="عملیات"
                            value={operation}
                            onChange={(e) => setOperation(e.target.value)}
                            options={(options.operations || []).map((o) => ({ value: o, label: o }))}
                            placeholder="همه عملیات‌ها"
                        />
                        <FilterSelect
                            label="آژانس"
                            value={agencyId}
                            onChange={(e) => setAgencyId(e.target.value)}
                            options={(options.agencies || []).map((a) => ({
                                value: String(a.id),
                                label: a.name,
                            }))}
                            placeholder="همه آژانس‌ها"
                        />
                        <FilterSelect
                            label="شرکت"
                            value={companyId}
                            onChange={(e) => setCompanyId(e.target.value)}
                            options={(options.companies || []).map((c) => ({
                                value: String(c.id),
                                label: c.name,
                            }))}
                            placeholder="همه شرکت‌ها"
                        />
                        <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-gray-600">از تاریخ</label>
                            <JalaliDateInput
                                value={dateFrom}
                                onChange={setDateFrom}
                                inputClass="w-full pr-4 pl-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-gray-600">تا تاریخ</label>
                            <JalaliDateInput
                                value={dateTo}
                                onChange={setDateTo}
                                inputClass="w-full pr-4 pl-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                        </div>
                        <label className="flex items-center gap-2 text-sm text-gray-700 mt-6 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={incompleteOnly}
                                onChange={(e) => setIncompleteOnly(e.target.checked)}
                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            فقط نیمه‌تمام
                        </label>
                    </AdvancedFilter>

                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">وضعیت</th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">پنل / سرویس</th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">عملیات</th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">موجودیت</th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">کاربر / سازمان</th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">زمان</th>
                                        <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">جزئیات</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {(logs.data || []).map((log) => (
                                        <tr key={log.id} className="hover:bg-gray-50">
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusClass(log.status)}`}>
                                                    {STATUS_LABELS[log.status] || log.status}
                                                </span>
                                                {log.has_financial_effects && (
                                                    <div className="text-[11px] text-emerald-700 mt-1">اثر مالی</div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="text-sm font-medium text-gray-900">
                                                    {PANEL_LABELS[log.panel] || log.panel}
                                                </div>
                                                <div className="text-xs text-gray-500">{log.service}</div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="text-sm text-gray-900">{log.operation}</div>
                                                {log.error_message && (
                                                    <div className="text-xs text-red-600 mt-1 max-w-xs truncate" title={log.error_message}>
                                                        {log.error_message}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-600">
                                                {log.entity_type ? `${log.entity_type} #${log.entity_id}` : '—'}
                                            </td>
                                            <td className="px-4 py-3 text-sm text-gray-700">
                                                <div>{log.user?.name || 'سیستم'}</div>
                                                <div className="text-xs text-gray-500">
                                                    {log.agency?.name || log.company?.name || '—'}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                                                <div>{formatDate(log.started_at || log.created_at)}</div>
                                                <div className="text-xs">
                                                    {formatTime(log.started_at || log.created_at)}
                                                    {log.duration_ms != null ? ` · ${log.duration_ms}ms` : ''}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <Link
                                                    href={`/admin/system-reports/${log.id}`}
                                                    className="text-blue-600 hover:text-blue-900 p-1 rounded inline-flex"
                                                    title="مشاهده جزئیات"
                                                >
                                                    <FaEye className="w-4 h-4" />
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                    {(logs.data || []).length === 0 && (
                                        <tr>
                                            <td colSpan={7} className="px-4 py-10 text-center text-gray-500">
                                                هنوز عملیاتی ثبت نشده است.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {logs.links && (
                            <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
                                <div className="hidden sm:flex sm:items-center sm:justify-between">
                                    <p className="text-sm text-gray-700">
                                        نمایش <span className="font-medium">{logs.from || 0}</span>
                                        {' '}تا{' '}
                                        <span className="font-medium">{logs.to || 0}</span>
                                        {' '}از{' '}
                                        <span className="font-medium">{logs.total || 0}</span>
                                        {' '}نتیجه
                                    </p>
                                    <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                                        {logs.links.map((link, index) => (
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
                        )}
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

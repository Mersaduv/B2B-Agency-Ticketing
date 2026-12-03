import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import ModernPagination from '@/Components/ModernPagination';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import { formatCurrency, formatDate, formatNumber } from '@/Utils/formatters';
import { Eye, CheckCircle2, Banknote, X } from 'lucide-react';

const statusLabel = {
    closed: 'منتظر تأیید',
    approved: 'تأیید شده — آماده پرداخت',
    paid: 'پرداخت شده',
};

const statusClass = {
    closed: 'bg-amber-50 text-amber-800 border-amber-200',
    approved: 'bg-sky-50 text-sky-800 border-sky-200',
    paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export default function Settlements({ runs, unsettled = { data: [] }, filters = {}, stats = {} }) {
    const rows = runs?.data || [];
    const unsettledItems = Array.isArray(unsettled) ? unsettled : unsettled?.data || [];
    const [payRun, setPayRun] = useState(null);
    const payForm = useForm({ paid_reference: '' });

    const approve = (id) => {
        if (!confirm('این دوره تسویه تأیید شود؟')) return;
        router.post(route('admin.finance.settlements.approve', id), {}, { preserveScroll: true });
    };

    const submitPay = (e) => {
        e.preventDefault();
        if (!payRun) return;
        payForm.post(route('admin.finance.settlements.pay', payRun.id), {
            preserveScroll: true,
            onSuccess: () => {
                setPayRun(null);
                payForm.reset();
            },
        });
    };

    return (
        <AdminLayout title="تسویه شرکت‌ها">
            <Head title="تسویه شرکت‌ها" />
            <ListPage>
                <ListPageHeader
                    title="تسویه با شرکت‌های حمل"
                    description="جریان کاری: بستن توسط Transport ← تأیید ادمین ← ثبت پرداخت خالص"
                />

                <StatsGrid columns={4}>
                    <StatCard title="منتظر تأیید" value={formatNumber(stats.closed)} color="amber" />
                    <StatCard title="تأیید شده" value={formatNumber(stats.approved)} color="blue" />
                    <StatCard title="پرداخت شده" value={formatNumber(stats.paid)} color="green" />
                    <StatCard title="مبلغ پرداخت‌شده" value={formatCurrency(stats.paid_amount)} color="sky" />
                </StatsGrid>

                <div className="flex flex-wrap gap-2">
                    {['', 'closed', 'approved', 'paid'].map((status) => (
                        <button
                            key={status || 'all'}
                            type="button"
                            onClick={() => router.get(route('admin.finance.settlements'), { status: status || undefined }, { preserveState: true, replace: true })}
                            className={`px-3 py-1.5 rounded-lg border text-sm ${filters.status === status || (!filters.status && !status) ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-gray-700'}`}
                        >
                            {status ? statusLabel[status] : 'همه'}
                        </button>
                    ))}
                </div>

                <div className="rounded-2xl border bg-white overflow-x-auto">
                    <table className="w-full text-sm min-w-[980px]">
                        <thead className="bg-gray-50">
                            <tr>
                                {['شرکت', 'دوره', 'بلیت', 'ناخالص', 'کمیسیون', 'استرداد', 'خالص', 'وضعیت', 'عملیات'].map((h) => (
                                    <th key={h} className="p-3 text-right font-semibold text-gray-700 whitespace-nowrap">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((run) => (
                                <tr key={run.id} className="border-t hover:bg-slate-50/60">
                                    <td className="p-3 font-medium whitespace-nowrap">{run.company?.name || '—'}</td>
                                    <td className="p-3 whitespace-nowrap">{formatDate(run.period_from)} — {formatDate(run.period_to)}</td>
                                    <td dir="rtl" className="p-3 tabular-nums text-right">{formatNumber(run.tickets)}</td>
                                    <td className="p-3 tabular-nums whitespace-nowrap text-right" dir="rtl">{formatCurrency(run.gross_amount)}</td>
                                    <td className="p-3 tabular-nums whitespace-nowrap text-right" dir="rtl">{formatCurrency(run.commission_amount)}</td>
                                    <td className="p-3 tabular-nums whitespace-nowrap text-right" dir="rtl">{formatCurrency(run.refund_amount)}</td>
                                    <td className="p-3 font-semibold tabular-nums whitespace-nowrap text-right" dir="rtl">{formatCurrency(run.net_amount)}</td>
                                    <td className="p-3 whitespace-nowrap">
                                        <span className={`inline-flex rounded-lg border px-2 py-1 text-xs font-medium ${statusClass[run.status] || 'bg-gray-50 text-gray-700'}`}>
                                            {statusLabel[run.status] || run.status}
                                        </span>
                                    </td>
                                    <td className="p-3 whitespace-nowrap">
                                        <TableRowActions>
                                            <RowAction
                                                href={route('admin.finance.settlements.show', run.id)}
                                                icon={Eye}
                                                label="جزئیات"
                                                variant="primary"
                                            />
                                            {run.status === 'closed' && (
                                                <RowAction
                                                    onClick={() => approve(run.id)}
                                                    icon={CheckCircle2}
                                                    label="تأیید"
                                                    variant="success"
                                                />
                                            )}
                                            {run.status === 'approved' && (
                                                <RowAction
                                                    onClick={() => {
                                                        setPayRun(run);
                                                        payForm.setData('paid_reference', '');
                                                    }}
                                                    icon={Banknote}
                                                    label="ثبت پرداخت"
                                                    variant="warning"
                                                />
                                            )}
                                        </TableRowActions>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {rows.length === 0 && <p className="p-6 text-gray-500">دوره‌ای برای نمایش نیست.</p>}
                </div>
                <ModernPagination links={runs?.links} meta={runs?.meta || runs} />

                <div className="rounded-2xl border bg-white overflow-x-auto mt-2">
                    <div className="px-4 py-3 border-b font-semibold text-gray-900">فروش تسویه‌نشده به تفکیک شرکت</div>
                    <table className="w-full text-sm min-w-[720px]">
                        <thead className="bg-gray-50">
                            <tr>
                                {['شرکت', 'بلیت', 'ناخالص', 'کمیسیون', 'خالص تقریبی'].map((h) => (
                                    <th key={h} className="p-3 text-right font-semibold text-gray-700">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {unsettledItems.map((row) => (
                                <tr key={row.company_id} className="border-t">
                                    <td className="p-3 font-medium">{row.name}</td>
                                    <td dir="rtl" className="p-3 tabular-nums text-right">{formatNumber(row.tickets)}</td>
                                    <td className="p-3 tabular-nums text-right" dir="rtl">{formatCurrency(row.amount)}</td>
                                    <td className="p-3 tabular-nums text-right" dir="rtl">{formatCurrency(row.commission)}</td>
                                    <td className="p-3 font-semibold tabular-nums text-right" dir="rtl">{formatCurrency(row.net)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {unsettledItems.length === 0 && <p className="p-6 text-gray-500">همه بلیت‌های پرداخت‌شده تسویه شده‌اند.</p>}
                    <ModernPagination links={unsettled?.links} meta={unsettled?.meta || unsettled} />
                </div>
            </ListPage>

            {payRun && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border">
                        <div className="flex items-center justify-between border-b px-5 py-4">
                            <div>
                                <h3 className="font-semibold text-gray-900">ثبت پرداخت تسویه</h3>
                                <p className="text-xs text-gray-500 mt-1">
                                    {payRun.company?.name} — {formatCurrency(payRun.net_amount)}
                                </p>
                            </div>
                            <button type="button" onClick={() => setPayRun(null)} className="rounded-lg p-1.5 hover:bg-gray-100">
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <form onSubmit={submitPay} className="p-5 space-y-4">
                            <div>
                                <label className="block text-sm text-gray-600 mb-1">شماره مرجع پرداخت (اختیاری)</label>
                                <input
                                    value={payForm.data.paid_reference}
                                    onChange={(e) => payForm.setData('paid_reference', e.target.value)}
                                    className="w-full rounded-lg border-gray-300"
                                    placeholder="مثلاً شماره فیش بانکی"
                                />
                            </div>
                            <div className="flex gap-2 justify-end">
                                <button type="button" onClick={() => setPayRun(null)} className="px-4 py-2 rounded-lg border text-sm">انصراف</button>
                                <button type="submit" disabled={payForm.processing} className="px-4 py-2 rounded-lg bg-sky-700 text-white text-sm">
                                    تأیید پرداخت
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}

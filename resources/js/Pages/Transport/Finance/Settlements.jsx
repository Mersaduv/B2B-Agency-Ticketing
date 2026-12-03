import { Head, router } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import InfoCard from '@/Components/InfoCard';
import { FaMoneyBillWave, FaTicketAlt, FaPercent, FaUndo, FaCheckCircle } from 'react-icons/fa';
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '@/Utils/formatters';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import JalaliDateInput from '@/Components/JalaliDateInput';
import { Eye, ListChecks } from 'lucide-react';
import { asList } from '@/Utils/pageList';

const statusLabel = {
    closed: 'بسته — منتظر تأیید',
    pending_approval: 'منتظر تأیید',
    approved: 'تأیید شده',
    paid: 'پرداخت شده',
    draft: 'پیش‌نویس',
};

const statusClass = {
    closed: 'bg-amber-100 text-amber-800',
    pending_approval: 'bg-amber-100 text-amber-800',
    approved: 'bg-sky-100 text-sky-800',
    paid: 'bg-emerald-100 text-emerald-800',
    draft: 'bg-gray-100 text-gray-700',
};

export default function Settlements({
    preview = {},
    monthSummary = {},
    runs = [],
    filters = {},
    presets = {},
}) {
    const runItems = asList(runs);
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const [notes, setNotes] = useState('');

    const periodLabel = useMemo(() => {
        if (!dateFrom || !dateTo) return 'بازه انتخاب‌نشده';
        return `${formatDate(dateFrom)} تا ${formatDate(dateTo)}`;
    }, [dateFrom, dateTo]);

    const canClose = Number(preview.tickets || 0) > 0 || Number(preview.refund_amount || 0) > 0;
    const hasRange = Boolean(dateFrom && dateTo);

    const applyRange = (from, to) => {
        setDateFrom(from);
        setDateTo(to);
        router.get(route('transport.finance.settlements'), {
            date_from: from || undefined,
            date_to: to || undefined,
        }, { preserveState: true, replace: true });
    };

    const applyFilters = () => applyRange(dateFrom, dateTo);

    const applyPreset = (key) => {
        const preset = presets?.[key];
        if (!preset) return;
        applyRange(preset.date_from, preset.date_to);
    };

    const openPreviewDetails = () => {
        if (!hasRange) {
            alert('ابتدا بازه تاریخ را انتخاب و محاسبه کنید.');
            return;
        }
        router.get(route('transport.finance.settlements.preview'), {
            date_from: dateFrom,
            date_to: dateTo,
        });
    };

    const closePeriod = () => {
        if (!canClose) {
            alert('برای این بازه بلیت تسویه‌نشده‌ای وجود ندارد.');
            return;
        }
        if (!confirm(`دوره «${periodLabel}» بسته شود؟ بلیت‌های پرداخت‌شده به این تسویه قفل می‌شوند.`)) {
            return;
        }
        router.post(route('transport.finance.settlements.close'), {
            date_from: dateFrom,
            date_to: dateTo,
            notes: notes || undefined,
        });
    };

    return (
        <TransportOperatorLayout title="تسویه حساب">
            <Head title="تسویه حساب" />
            <ListPage>
                <ListPageHeader
                    title="تسویه حساب"
                    description="محاسبه فروش تسویه‌نشده، بررسی جزئیات قبل از بستن، و پیگیری تأیید/پرداخت توسط ادمین"
                />

                <div className="rounded-2xl border bg-white p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <p className="text-sm text-gray-500">بازه محاسبه</p>
                            <p className="font-semibold text-gray-900">{periodLabel}</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button type="button" onClick={() => applyPreset('current_month')} className="px-3 py-1.5 rounded-lg border text-sm hover:bg-gray-50">
                                ماه جاری
                            </button>
                            <button type="button" onClick={() => applyPreset('previous_month')} className="px-3 py-1.5 rounded-lg border text-sm hover:bg-gray-50">
                                ماه قبل
                            </button>
                            <button type="button" onClick={() => applyPreset('last_30_days')} className="px-3 py-1.5 rounded-lg border text-sm hover:bg-gray-50">
                                ۳۰ روز اخیر
                            </button>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-end gap-3">
                        <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-gray-600">از تاریخ</label>
                            <JalaliDateInput value={dateFrom} onChange={setDateFrom} inputClass="rounded-lg border-gray-300 h-10" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-gray-600">تا تاریخ</label>
                            <JalaliDateInput value={dateTo} onChange={setDateTo} inputClass="rounded-lg border-gray-300 h-10" />
                        </div>
                        <div className="flex-1 min-w-[200px] space-y-1.5">
                            <label className="block text-xs font-medium text-gray-600">یادداشت</label>
                            <input value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-lg border-gray-300 h-10" placeholder="اختیاری برای بستن دوره" />
                        </div>
                        <button type="button" onClick={applyFilters} className="h-10 px-4 rounded-lg bg-sky-700 text-white text-sm font-medium">
                            محاسبه
                        </button>
                    </div>
                </div>

                <StatsGrid columns={3}>
                    <StatCard title="بلیت تسویه‌نشده" value={formatNumber(preview.tickets || 0)} hint={`${formatNumber(preview.cancelled_paid || 0)} کنسلی دارای استرداد`} icon={FaTicketAlt} color="blue" />
                    <StatCard title="ناخالص فروش" value={formatCurrency(preview.gross_amount || 0)} icon={FaMoneyBillWave} color="green" />
                    <StatCard title="کمیسیون آژانس" value={formatCurrency(preview.commission_amount || 0)} icon={FaPercent} color="amber" />
                    <StatCard title="استرداد" value={formatCurrency(preview.refund_amount || 0)} icon={FaUndo} color="red" />
                    <StatCard title="خالص قابل تسویه" value={formatCurrency(preview.net_amount || 0)} hint="مبلغ قابل پرداخت به شرکت" icon={FaCheckCircle} color="sky" />
                    <StatCard
                        title="فروش کل بازه (شامل تسویه‌شده)"
                        value={formatCurrency(monthSummary.gross_revenue || 0)}
                        hint={`کمیسیون کل ${formatCurrency(monthSummary.agency_commission || 0)}`}
                        icon={FaMoneyBillWave}
                        color="purple"
                    />
                </StatsGrid>

                <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                        type="button"
                        onClick={openPreviewDetails}
                        disabled={!hasRange}
                        className={`h-10 px-4 rounded-lg text-sm font-medium border ${hasRange ? 'bg-white text-sky-800 border-sky-200 hover:bg-sky-50' : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'}`}
                    >
                        جزئیات قبل از بستن
                    </button>
                    <button
                        type="button"
                        onClick={closePeriod}
                        disabled={!canClose}
                        className={`h-10 px-4 rounded-lg text-sm font-medium text-white ${canClose ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-gray-300 cursor-not-allowed'}`}
                    >
                        بستن دوره
                    </button>
                </div>

                <InfoCard icon={FaMoneyBillWave} title="دوره‌های تسویه">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm min-w-[720px]">
                            <thead>
                                <tr className="border-b">
                                    {['دوره', 'بلیت', 'ناخالص', 'کمیسیون', 'بازگشت', 'خالص', 'وضعیت', 'بسته شده', 'عملیات'].map((h) => (
                                        <th key={h} className="p-2 text-right whitespace-nowrap">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {runItems.map((run) => (
                                    <tr key={run.id} className="border-t">
                                        <td className="p-2 whitespace-nowrap">{formatDate(run.period_from)} — {formatDate(run.period_to)}</td>
                                        <td dir="rtl" className="p-2 tabular-nums text-right">{formatNumber(run.tickets)}</td>
                                        <td dir="rtl" className="p-2 tabular-nums text-right">{formatCurrency(run.gross_amount)}</td>
                                        <td dir="rtl" className="p-2 tabular-nums text-right">{formatCurrency(run.commission_amount)}</td>
                                        <td dir="rtl" className="p-2 tabular-nums text-right">{formatCurrency(run.refund_amount)}</td>
                                        <td dir="rtl" className="p-2 font-semibold tabular-nums text-right">{formatCurrency(run.net_amount)}</td>
                                        <td className="p-2">
                                            <span className={`inline-flex px-2 py-0.5 rounded-lg text-xs font-medium ${statusClass[run.status] || 'bg-gray-100 text-gray-700'}`}>
                                                {statusLabel[run.status] || run.status}
                                            </span>
                                        </td>
                                        <td className="p-2 whitespace-nowrap text-gray-600">{formatDateTime(run.closed_at) || '—'}</td>
                                        <td className="p-2 whitespace-nowrap">
                                            <TableRowActions>
                                                <RowAction
                                                    href={route('transport.finance.settlements.show', run.id)}
                                                    icon={Eye}
                                                    label="جزئیات"
                                                    variant="primary"
                                                />
                                            </TableRowActions>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {runs.length === 0 && (
                        <p className="p-4 text-gray-500 flex items-center gap-2">
                            <ListChecks className="h-4 w-4 text-gray-400" />
                            هنوز دوره‌ای بسته نشده است. ابتدا بازه را محاسبه کنید، جزئیات را ببینید، سپس ببندید.
                        </p>
                    )}
                </InfoCard>
            </ListPage>
        </TransportOperatorLayout>
    );
}

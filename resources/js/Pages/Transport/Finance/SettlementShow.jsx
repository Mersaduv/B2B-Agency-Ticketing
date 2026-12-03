import { Head, Link, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import InfoCard from '@/Components/InfoCard';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '@/Utils/formatters';
import { ArrowRight, Lock } from 'lucide-react';
import { FaMoneyBillWave, FaTicketAlt, FaPercent, FaUndo, FaCheckCircle } from 'react-icons/fa';

const statusLabel = {
    draft: 'پیش‌نویس — هنوز بسته نشده',
    closed: 'بسته — منتظر تأیید',
    pending_approval: 'منتظر تأیید',
    approved: 'تأیید شده',
    paid: 'پرداخت شده',
};

export default function SettlementShow({
    mode = 'closed',
    run = null,
    preview = null,
    bookings = [],
    filters = {},
}) {
    const { flash } = usePage().props;
    const isPreview = mode === 'preview' || !!preview;
    const data = isPreview ? preview : run;
    const [notes, setNotes] = useState('');
    const [closing, setClosing] = useState(false);

    const canClose = isPreview && (
        Number(data?.tickets || 0) > 0 || Number(data?.refund_amount || 0) > 0
    );

    const closePeriod = () => {
        if (!canClose || closing) return;
        if (!confirm('این دوره بسته شود؟ بلیت‌های فهرست‌شده به تسویه قفل می‌شوند.')) return;
        setClosing(true);
        router.post(route('transport.finance.settlements.close'), {
            date_from: filters.date_from || data.period_from,
            date_to: filters.date_to || data.period_to,
            notes: notes || undefined,
        }, {
            onFinish: () => setClosing(false),
        });
    };

    const backHref = route('transport.finance.settlements', {
        date_from: filters.date_from || undefined,
        date_to: filters.date_to || undefined,
    });

    return (
        <TransportOperatorLayout title={isPreview ? 'پیش‌نمایش تسویه' : `تسویه #${run?.id}`}>
            <Head title={isPreview ? 'پیش‌نمایش دوره تسویه' : `تسویه #${run?.id}`} />
            <ListPage>
                <ListPageHeader
                    title={isPreview
                        ? 'جزئیات دوره قبل از بستن'
                        : `دوره تسویه #${run.id}`}
                    description={`${formatDate(data?.period_from)} تا ${formatDate(data?.period_to)} — ${statusLabel[data?.status] || data?.status || '—'}`}
                    actions={(
                        <TableRowActions>
                            <RowAction href={backHref} icon={ArrowRight} label="بازگشت" />
                            {isPreview && (
                                <RowAction
                                    onClick={closePeriod}
                                    icon={Lock}
                                    label="بستن دوره"
                                    variant="success"
                                    disabled={!canClose || closing}
                                />
                            )}
                        </TableRowActions>
                    )}
                />

                {(flash?.success || flash?.error) && (
                    <div className={`rounded-xl border px-4 py-3 text-sm ${flash.error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
                        {flash.success || flash.error}
                    </div>
                )}

                {isPreview && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 leading-7">
                        این یک <strong>پیش‌نمایش</strong> است؛ هنوز دوره‌ای بسته نشده.
                        بلیت‌های زیر در صورت بستن دوره قفل و به تسویه متصل می‌شوند.
                    </div>
                )}

                <StatsGrid columns={5}>
                    <StatCard title="بلیت" value={formatNumber(data?.tickets || 0)} icon={FaTicketAlt} color="blue" />
                    <StatCard title="ناخالص" value={formatCurrency(data?.gross_amount || 0)} icon={FaMoneyBillWave} color="green" />
                    <StatCard title="کمیسیون" value={formatCurrency(data?.commission_amount || 0)} icon={FaPercent} color="amber" />
                    <StatCard title="استرداد" value={formatCurrency(data?.refund_amount || 0)} icon={FaUndo} color="red" />
                    <StatCard title="خالص" value={formatCurrency(data?.net_amount || 0)} icon={FaCheckCircle} color="sky" />
                </StatsGrid>

                {!isPreview && (
                    <InfoCard title="وضعیت گردش کار">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                            <div>بسته: {formatDateTime(run?.closed_at)}</div>
                            <div>تأیید: {formatDateTime(run?.approved_at) || '—'}</div>
                            <div>پرداخت: {formatDateTime(run?.paid_at) || '—'} {run?.paid_reference ? `(${run.paid_reference})` : ''}</div>
                        </div>
                        {run?.notes && <p className="mt-3 text-sm text-gray-600">{run.notes}</p>}
                    </InfoCard>
                )}

                {isPreview && (
                    <div className="rounded-2xl border border-gray-200 bg-white p-4">
                        <label className="block text-xs font-medium text-gray-600 mb-1.5">یادداشت بستن دوره (اختیاری)</label>
                        <input
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="w-full rounded-lg border-gray-300 text-sm"
                            placeholder="مثلاً تسویه ماه حمل ۱۴۰۵"
                        />
                    </div>
                )}

                <div className="rounded-2xl border bg-white overflow-hidden">
                    <div className="px-4 py-3 border-b bg-slate-50 flex items-center justify-between gap-3">
                        <h2 className="text-sm font-semibold text-slate-900">
                            {isPreview ? 'بلیت‌های مشمول این دوره' : 'بلیت‌های دوره'}
                        </h2>
                        <span className="text-xs text-slate-500">{formatNumber(bookings.length)} مورد</span>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm min-w-[820px]">
                            <thead className="bg-gray-50">
                                <tr>
                                    {['PNR', 'تاریخ', 'آژانس', 'مسیر', 'وضعیت', 'مبلغ', 'کمیسیون', 'استرداد'].map((h) => (
                                        <th key={h} className="p-3 text-right font-medium text-gray-600 whitespace-nowrap">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {bookings.map((b) => (
                                    <tr key={b.id} className="border-t">
                                        <td className="p-3">
                                            <Link href={route('transport.bookings.show', b.id)} className="text-sky-700 hover:underline font-mono text-xs">
                                                {b.pnr}
                                            </Link>
                                        </td>
                                        <td className="p-3 whitespace-nowrap text-xs text-gray-600">{formatDate(b.booking_date) || '—'}</td>
                                        <td className="p-3">{b.agency || '—'}</td>
                                        <td className="p-3">{b.route}</td>
                                        <td className="p-3">{b.status}</td>
                                        <td dir="rtl" className="p-3 text-right tabular-nums">{formatCurrency(b.amount)}</td>
                                        <td dir="rtl" className="p-3 text-right tabular-nums">{formatCurrency(b.commission)}</td>
                                        <td dir="rtl" className="p-3 text-right tabular-nums">{formatCurrency(b.refund)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {bookings.length === 0 && (
                        <p className="p-6 text-gray-500">
                            {isPreview ? 'برای این بازه بلیت تسویه‌نشده‌ای نیست.' : 'بلیتی در این دوره نیست.'}
                        </p>
                    )}
                </div>
            </ListPage>
        </TransportOperatorLayout>
    );
}

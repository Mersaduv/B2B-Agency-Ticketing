import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import InfoCard from '@/Components/InfoCard';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '@/Utils/formatters';
import { ArrowRight, CheckCircle2, Banknote, X } from 'lucide-react';

const statusLabel = {
    closed: 'منتظر تأیید',
    approved: 'تأیید شده — آماده پرداخت',
    paid: 'پرداخت شده',
};

export default function SettlementShow({ run, bookings = [] }) {
    const [showPay, setShowPay] = useState(false);
    const payForm = useForm({ paid_reference: '' });

    const approve = () => {
        if (!confirm('این دوره تسویه تأیید شود؟')) return;
        router.post(route('admin.finance.settlements.approve', run.id), {}, { preserveScroll: true });
    };

    const submitPay = (e) => {
        e.preventDefault();
        payForm.post(route('admin.finance.settlements.pay', run.id), {
            preserveScroll: true,
            onSuccess: () => setShowPay(false),
        });
    };

    return (
        <AdminLayout title={`تسویه #${run.id}`}>
            <Head title={`تسویه #${run.id}`} />
            <ListPage>
                <ListPageHeader
                    title={`تسویه ${run.company?.name || ''} #${run.id}`}
                    description={`${formatDate(run.period_from)} تا ${formatDate(run.period_to)} — ${statusLabel[run.status] || run.status}`}
                    actions={(
                        <TableRowActions>
                            <RowAction href={route('admin.finance.settlements')} icon={ArrowRight} label="بازگشت" />
                            {run.status === 'closed' && (
                                <RowAction onClick={approve} icon={CheckCircle2} label="تأیید دوره" variant="success" />
                            )}
                            {run.status === 'approved' && (
                                <RowAction onClick={() => setShowPay(true)} icon={Banknote} label="ثبت پرداخت" variant="warning" />
                            )}
                        </TableRowActions>
                    )}
                />

                <StatsGrid columns={5}>
                    <StatCard title="بلیت" value={formatNumber(run.tickets)} color="blue" />
                    <StatCard title="ناخالص" value={formatCurrency(run.gross_amount)} color="green" />
                    <StatCard title="کمیسیون" value={formatCurrency(run.commission_amount)} color="amber" />
                    <StatCard title="استرداد" value={formatCurrency(run.refund_amount)} color="red" />
                    <StatCard title="خالص" value={formatCurrency(run.net_amount)} color="sky" />
                </StatsGrid>

                <InfoCard title="گردش کار">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                        <div>بسته: {formatDateTime(run.closed_at) || '—'}</div>
                        <div>تأیید: {formatDateTime(run.approved_at) || '—'}</div>
                        <div>پرداخت: {formatDateTime(run.paid_at) || '—'} {run.paid_reference ? `(${run.paid_reference})` : ''}</div>
                    </div>
                    {run.notes && <p className="mt-3 text-sm text-gray-600">{run.notes}</p>}
                </InfoCard>

                <div className="rounded-2xl border bg-white overflow-x-auto">
                    <table className="w-full text-sm min-w-[720px]">
                        <thead className="bg-gray-50">
                            <tr>
                                {['PNR', 'آژانس', 'وضعیت', 'مبلغ', 'کمیسیون', 'استرداد'].map((h) => (
                                    <th key={h} className="p-3 text-right font-semibold text-gray-700">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {bookings.map((b) => (
                                <tr key={b.id} className="border-t">
                                    <td className="p-3 font-mono text-xs">{b.pnr}</td>
                                    <td className="p-3">{b.agency}</td>
                                    <td className="p-3">{b.status}</td>
                                    <td className="p-3 tabular-nums text-right" dir="rtl">{formatCurrency(b.amount)}</td>
                                    <td className="p-3 tabular-nums text-right" dir="rtl">{formatCurrency(b.commission)}</td>
                                    <td className="p-3 tabular-nums text-right" dir="rtl">{formatCurrency(b.refund)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {bookings.length === 0 && <p className="p-6 text-gray-500">بلیتی در این دوره نیست.</p>}
                </div>
            </ListPage>

            {showPay && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border">
                        <div className="flex items-center justify-between border-b px-5 py-4">
                            <h3 className="font-semibold">ثبت پرداخت — {formatCurrency(run.net_amount)}</h3>
                            <button type="button" onClick={() => setShowPay(false)} className="rounded-lg p-1.5 hover:bg-gray-100">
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
                                    placeholder="شماره فیش / مرجع بانکی"
                                />
                            </div>
                            <div className="flex gap-2 justify-end">
                                <button type="button" onClick={() => setShowPay(false)} className="px-4 py-2 rounded-lg border text-sm">انصراف</button>
                                <button type="submit" disabled={payForm.processing} className="px-4 py-2 rounded-lg bg-sky-700 text-white text-sm">تأیید پرداخت</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}

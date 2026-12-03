import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import ModernPagination from '@/Components/ModernPagination';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import { formatCurrency, formatDateTime, formatNumber } from '@/Utils/formatters';
import { FaUndo } from 'react-icons/fa';
import { Eye, Ban, Search } from 'lucide-react';
import { asList, paginationLinks, paginationMeta } from '@/Utils/pageList';

const TABS = [
    { key: 'all', label: 'همه' },
    { key: 'cancelled', label: 'لغو شده‌ها' },
    { key: 'cancellable', label: 'قابل لغو' },
];

const fieldClass =
    'w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent';

export default function Refunds({ refunds, filters = {}, stats = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const view = filters.view || 'all';
    const rows = asList(refunds);

    const apply = (next = {}) => {
        router.get(route('transport.finance.refunds'), {
            search: next.search !== undefined ? (next.search || undefined) : (search || undefined),
            view: next.view ?? view,
        }, { preserveState: true, replace: true });
    };

    const cancelRow = (id) => {
        const reason = prompt('دلیل لغو (اختیاری):') || '';
        if (!confirm('بلیت لغو شود؟')) return;
        router.post(route('transport.finance.refunds.cancel', id), { reason });
    };

    return (
        <TransportOperatorLayout title="لغو و استرداد">
            <Head title="لغو و استرداد" />
            <ListPage>
                <ListPageHeader
                    title="مدیریت کنسلی و استرداد"
                    description="مشاهده بلیت‌های لغو شده و لغو عملیاتی بلیت‌های فعال شرکت"
                />

                <StatsGrid columns={2}>
                    <StatCard title="بلیت‌های لغو شده" value={formatNumber(stats.cancelled)} icon={FaUndo} color="red" />
                    <StatCard title="مجموع استرداد" value={formatCurrency(stats.refund_total)} icon={FaUndo} color="amber" />
                </StatsGrid>

                <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm space-y-4">
                    <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
                        <div className="flex-1 space-y-1.5 min-w-0">
                            <label className="block text-xs font-medium text-gray-600">جستجو</label>
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && apply()}
                                placeholder="PNR / مسافر / تلفن"
                                className={fieldClass}
                            />
                        </div>
                        <button
                            type="button"
                            onClick={() => apply()}
                            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-sky-700 text-white text-sm font-medium hover:bg-sky-800 shrink-0"
                        >
                            <Search className="h-4 w-4" />
                            جستجو
                        </button>
                    </div>

                    <div className="border-t border-gray-100 pt-3">
                        <div className="flex flex-wrap gap-2">
                            {TABS.map((tab) => {
                                const active = view === tab.key;
                                return (
                                    <button
                                        key={tab.key}
                                        type="button"
                                        onClick={() => apply({ view: tab.key })}
                                        className={`rounded-lg px-4 py-2 text-sm font-medium border transition-colors ${
                                            active
                                                ? 'bg-slate-900 text-white border-slate-900'
                                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border bg-white overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm min-w-[860px]">
                            <thead className="bg-gray-50">
                                <tr>
                                    {['PNR', 'مسافر', 'آژانس', 'مسیر', 'مبلغ', 'استرداد', 'وضعیت', 'زمان', 'عملیات'].map((h) => (
                                        <th key={h} className="p-3 text-right font-medium text-gray-600 whitespace-nowrap">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row) => (
                                    <tr key={row.id} className="border-t">
                                        <td className="p-3">
                                            <Link href={route('transport.bookings.show', row.id)} className="font-mono text-xs text-sky-700 hover:underline">
                                                {row.pnr}
                                            </Link>
                                        </td>
                                        <td className="p-3">{row.passenger}</td>
                                        <td className="p-3">{row.agency}</td>
                                        <td className="p-3">{row.route}</td>
                                        <td dir="rtl" className="p-3 text-right tabular-nums">{formatCurrency(row.final_amount)}</td>
                                        <td dir="rtl" className="p-3 text-right tabular-nums">{formatCurrency(row.refund_amount)}</td>
                                        <td className="p-3">{row.status}</td>
                                        <td className="p-3 text-xs text-gray-500">{formatDateTime(row.cancelled_at) || '—'}</td>
                                        <td className="p-3 whitespace-nowrap">
                                            <TableRowActions>
                                                <RowAction
                                                    href={route('transport.bookings.show', row.id)}
                                                    icon={Eye}
                                                    label="جزئیات"
                                                    variant="primary"
                                                />
                                                {row.can_cancel && (
                                                    <RowAction
                                                        onClick={() => cancelRow(row.id)}
                                                        icon={Ban}
                                                        label="لغو"
                                                        variant="danger"
                                                    />
                                                )}
                                            </TableRowActions>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {rows.length === 0 && <p className="p-8 text-center text-gray-500">موردی یافت نشد.</p>}
                </div>
                <ModernPagination links={paginationLinks(refunds)} meta={paginationMeta(refunds)} />
            </ListPage>
        </TransportOperatorLayout>
    );
}

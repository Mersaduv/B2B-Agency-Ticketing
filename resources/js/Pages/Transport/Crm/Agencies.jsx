import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import { formatCurrency, formatNumber } from '@/Utils/formatters';
import { Building2, DollarSign, Percent, MessageSquare, Eye, Ticket } from 'lucide-react';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import ModernPagination from '@/Components/ModernPagination';
import JalaliDateInput from '@/Components/JalaliDateInput';
import { asList, paginationLinks, paginationMeta } from '@/Utils/pageList';

export default function CrmAgencies({ agencies = { data: [] }, filters = {}, stats = {} }) {
    const agencyItems = asList(agencies);
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');

    const apply = () => {
        router.get(route('transport.crm.agencies'), {
            date_from: dateFrom || undefined,
            date_to: dateTo || undefined,
        }, { preserveState: true, replace: true });
    };

    return (
        <TransportOperatorLayout title="CRM آژانس‌ها">
            <Head title="عملکرد آژانس‌ها" />
            <ListPage>
                <ListPageHeader
                    title="CRM — رابطه با آژانس‌های فروش"
                    description="فروش، نرخ کنسل، کمیسیون و اختلافات باز هر آژانس"
                />

                <StatsGrid columns={4}>
                    <StatCard title="آژانس فعال" value={formatNumber(stats.agencies)} icon={Building2} color="blue" />
                    <StatCard title="درآمد" value={formatCurrency(stats.revenue)} icon={DollarSign} color="green" />
                    <StatCard title="کمیسیون" value={formatCurrency(stats.commission)} icon={Percent} color="amber" />
                    <StatCard title="اختلاف باز" value={formatNumber(stats.open_disputes)} icon={MessageSquare} color="red" />
                </StatsGrid>

                <div className="rounded-2xl border bg-white p-4 flex flex-wrap gap-3 items-center">
                    <div className="flex items-center gap-2">
                        <label className="text-sm text-gray-600 whitespace-nowrap">از تاریخ</label>
                        <JalaliDateInput value={dateFrom} onChange={setDateFrom} inputClass="rounded-lg border-gray-300" />
                    </div>
                    <div className="flex items-center gap-2">
                        <label className="text-sm text-gray-600 whitespace-nowrap">تا تاریخ</label>
                        <JalaliDateInput value={dateTo} onChange={setDateTo} inputClass="rounded-lg border-gray-300" />
                    </div>
                    <button type="button" onClick={apply} className="px-4 py-2 rounded-lg bg-sky-700 text-white">اعمال</button>
                </div>

                <div className="rounded-2xl border bg-white overflow-x-auto">
                    <table className="w-full text-sm min-w-[980px]">
                        <thead className="bg-gray-50">
                            <tr>
                                {['آژانس', 'بلیت', 'لغو', 'نرخ کنسل', 'درآمد', 'کمیسیون', 'استرداد', 'اختلاف', 'عملیات'].map((h) => (
                                    <th key={h} className="p-3 text-right whitespace-nowrap">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {agencyItems.map((a) => (
                                <tr key={a.id} className="border-t hover:bg-sky-50/40">
                                    <td className="p-3 font-medium whitespace-nowrap">{a.name}</td>
                                    <td dir="rtl" className="p-3 tabular-nums text-right">{formatNumber(a.tickets)}</td>
                                    <td dir="rtl" className="p-3 tabular-nums text-right">{formatNumber(a.cancelled)}</td>
                                    <td dir="rtl" className="p-3 tabular-nums text-right">{a.cancel_rate}%</td>
                                    <td dir="rtl" className="p-3 tabular-nums whitespace-nowrap text-right">{formatCurrency(a.revenue)}</td>
                                    <td dir="rtl" className="p-3 tabular-nums whitespace-nowrap text-right">{formatCurrency(a.commission)}</td>
                                    <td dir="rtl" className="p-3 tabular-nums whitespace-nowrap text-right">{formatCurrency(a.refunds)}</td>
                                    <td dir="rtl" className="p-3 tabular-nums text-right">{formatNumber(a.open_disputes)}</td>
                                    <td className="p-3 whitespace-nowrap">
                                        <TableRowActions>
                                            <RowAction href={route('transport.crm.agencies.show', a.id)} icon={Eye} label="کارت" variant="primary" />
                                            <RowAction href={route('transport.bookings.index', { agency_id: a.id })} icon={Ticket} label="بلیت‌ها" />
                                        </TableRowActions>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {agencyItems.length === 0 && <p className="p-8 text-center text-gray-500">در این بازه فروشی نیست.</p>}
                    <ModernPagination links={paginationLinks(agencies)} meta={paginationMeta(agencies)} />
                </div>
            </ListPage>
        </TransportOperatorLayout>
    );
}

import { Head, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import ReportDateFilter from '@/Components/ReportDateFilter';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import { formatCurrency, formatNumber } from '@/Utils/formatters';
import ModernPagination from '@/Components/ModernPagination';
import { FaMoneyBillWave, FaTicketAlt, FaTimesCircle, FaBuilding } from 'react-icons/fa';
import { Eye, Ticket } from 'lucide-react';
import { asList, paginationLinks, paginationMeta } from '@/Utils/pageList';

export default function Agencies({ agencies = { data: [] }, filters = {}, stats = {} }) {
    const agencyItems = asList(agencies);

    return (
        <TransportOperatorLayout title="گزارش آژانس‌ها">
            <Head title="گزارش آژانس‌ها" />
            <ListPage>
                <ListPageHeader
                    title="گزارش آژانس‌های فروشنده"
                    description="فروش، کنسلی و کمیسیون هر آژانس در بازه انتخابی"
                    actions={(
                        <Link href={route('transport.crm.agencies')} className="px-4 py-2 rounded-xl bg-sky-700 text-white text-sm">
                            کارت CRM آژانس‌ها
                        </Link>
                    )}
                />
                <ReportDateFilter routeName="transport.reports.agencies" filters={filters} />

                <StatsGrid columns={4}>
                    <StatCard title="آژانس‌ها" value={formatNumber(stats.agencies || agencyItems.length)} icon={FaBuilding} color="blue" />
                    <StatCard title="درآمد تأییدشده" value={formatCurrency(stats.revenue || 0)} icon={FaMoneyBillWave} color="green" />
                    <StatCard title="کمیسیون" value={formatCurrency(stats.commission || 0)} icon={FaTicketAlt} color="amber" />
                    <StatCard title="استرداد" value={formatCurrency(stats.refunds || 0)} icon={FaTimesCircle} color="red" />
                </StatsGrid>

                <div className="rounded-xl border bg-white overflow-x-auto">
                    <table className="w-full text-sm min-w-[980px]">
                        <thead className="bg-gray-50">
                            <tr>
                                {['آژانس', 'بلیت', 'لغو', 'نرخ لغو', 'درآمد تأییدشده', 'کمیسیون', 'استرداد', 'عملیات'].map((h) => (
                                    <th key={h} className="p-3 text-right whitespace-nowrap font-semibold text-gray-700">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {agencyItems.map((agency) => (
                                <tr key={agency.id} className="border-t">
                                    <td className="p-3 font-medium whitespace-nowrap">{agency.name}</td>
                                    <td dir="rtl" className="p-3 tabular-nums text-right">{formatNumber(agency.tickets)}</td>
                                    <td dir="rtl" className="p-3 tabular-nums text-right">{formatNumber(agency.cancelled)}</td>
                                    <td dir="rtl" className="p-3 tabular-nums text-right">{formatNumber(agency.cancel_rate || 0)}٪</td>
                                    <td dir="rtl" className="p-3 tabular-nums whitespace-nowrap text-right">{formatCurrency(agency.revenue)}</td>
                                    <td dir="rtl" className="p-3 tabular-nums whitespace-nowrap text-right">{formatCurrency(agency.commission)}</td>
                                    <td dir="rtl" className="p-3 tabular-nums whitespace-nowrap text-right">{formatCurrency(agency.refunds || 0)}</td>
                                    <td className="p-3 whitespace-nowrap">
                                        <TableRowActions>
                                            <RowAction
                                                href={route('transport.crm.agencies.show', agency.id)}
                                                icon={Eye}
                                                label="کارت"
                                                variant="primary"
                                            />
                                            <RowAction
                                                href={route('transport.bookings.index', { agency_id: agency.id })}
                                                icon={Ticket}
                                                label="بلیت‌ها"
                                            />
                                        </TableRowActions>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {agencyItems.length === 0 && <p className="p-6 text-gray-500">در این بازه فروشی ثبت نشده است.</p>}
                    <ModernPagination links={paginationLinks(agencies)} meta={paginationMeta(agencies)} />
                </div>
            </ListPage>
        </TransportOperatorLayout>
    );
}

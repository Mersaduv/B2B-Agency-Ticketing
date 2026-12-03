import { Head, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import InfoCard from '@/Components/InfoCard';
import PageActionButton from '@/Components/PageActionButton';
import { FaTicketAlt, FaMoneyBillWave, FaClock, FaTimesCircle } from 'react-icons/fa';
import { BarChart3, Download } from 'lucide-react';
import DailyRevenueBars from '@/Components/charts/DailyRevenueBars';
import { formatCurrency, formatDateTime, formatNumber } from '@/Utils/formatters';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import { Eye } from 'lucide-react';
import { asList } from '@/Utils/pageList';

export default function SalesDashboard({ stats = {}, dailyRevenue = [], topAgencies = [], recentBookings = [] }) {
    const agencyItems = asList(topAgencies);
    const bookingItems = asList(recentBookings);
    const revenueItems = asList(dailyRevenue);

    return (
        <TransportOperatorLayout title="فروش شرکت">
            <Head title="فروش شرکت" />

            <ListPage>
                <ListPageHeader
                    title="فروش شرکت"
                    description="خلاصه فروش بلیت، درآمد و عملکرد آژانس‌های فروشنده"
                    actions={
                        <PageActionButton href={route('transport.reports.export')} icon={Download} variant="secondary" native>
                            خروجی اکسل
                        </PageActionButton>
                    }
                />

                <StatsGrid columns={3}>
                    <StatCard title="کل بلیت‌های پرداخت‌شده" value={formatNumber(stats.tickets)} icon={FaTicketAlt} color="blue" />
                    <StatCard title="درآمد کل" value={formatCurrency(stats.revenue)} icon={FaMoneyBillWave} color="green" />
                    <StatCard title="خالص شرکت" value={formatCurrency(stats.net)} icon={FaMoneyBillWave} color="sky" />
                    <StatCard title="کمیسیون آژانس" value={formatCurrency(stats.commission)} icon={FaMoneyBillWave} color="amber" />
                    <StatCard title="استرداد" value={formatCurrency(stats.refund_amount || 0)} icon={FaTimesCircle} color="red" />
                    <StatCard title="جریمه لغو (نگه‌داشته)" value={formatCurrency(stats.cancellation_fees || 0)} icon={FaMoneyBillWave} color="purple" />
                    <StatCard title="درآمد امروز" value={formatCurrency(stats.today_revenue)} icon={FaClock} color="purple" />
                    <StatCard title="بلیت امروز" value={formatNumber(stats.today_tickets)} icon={FaTicketAlt} color="amber" />
                    <StatCard title="درآمد ۷ روز" value={formatCurrency(stats.week_revenue)} icon={BarChart3} color="sky" />
                    <StatCard title="در انتظار پرداخت" value={formatNumber(stats.pending)} icon={FaClock} color="amber" />
                    <StatCard title="لغوشده" value={formatNumber(stats.cancelled)} icon={FaTimesCircle} color="red" />
                    <StatCard title="فروش تسویه‌نشده" value={formatCurrency(stats.unsettled_revenue || 0)} icon={FaMoneyBillWave} color="blue" />
                </StatsGrid>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <InfoCard icon={BarChart3} title="درآمد ۱۴ روز اخیر">
                        <DailyRevenueBars data={revenueItems} />
                    </InfoCard>

                    <InfoCard icon={FaTicketAlt} title="برترین آژانس‌ها">
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead>
                                    <tr className="border-b border-gray-200">
                                        {['آژانس', 'بلیت', 'درآمد'].map((h) => (
                                            <th key={h} className="px-3 py-2 text-right font-semibold text-gray-700">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {agencyItems.map((agency, i) => (
                                        <tr key={agency.id || i}>
                                            <td className="px-3 py-2 font-medium">
                                                {agency.id ? (
                                                    <Link href={route('transport.crm.agencies.show', agency.id)} className="text-sky-700 hover:underline">
                                                        {agency.name}
                                                    </Link>
                                                ) : (
                                                    agency.name
                                                )}
                                            </td>
                                            <td dir="rtl" className="px-3 py-2 tabular-nums text-right">{formatNumber(agency.tickets)}</td>
                                            <td dir="rtl" className="px-3 py-2 tabular-nums font-medium text-right">{formatCurrency(agency.revenue)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {topAgencies.length === 0 && (
                                <p className="p-4 text-center text-gray-500 text-sm">هنوز فروشی ثبت نشده است.</p>
                            )}
                        </div>
                    </InfoCard>
                </div>

                <InfoCard icon={FaTicketAlt} title="آخرین فروش‌ها">
                    <div className="overflow-x-auto rounded-xl border border-gray-200">
                        <table className="min-w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    {['PNR', 'مسافر', 'آژانس', 'مسیر', 'مبلغ', 'تاریخ', 'عملیات'].map((h) => (
                                        <th key={h} className="px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {bookingItems.map((booking) => (
                                    <tr key={booking.id} className="hover:bg-gray-50">
                                        <td className="px-3 py-2 font-mono text-xs">{booking.pnr || '—'}</td>
                                        <td className="px-3 py-2">{booking.passenger || '—'}</td>
                                        <td className="px-3 py-2">{booking.agency || '—'}</td>
                                        <td className="px-3 py-2 whitespace-nowrap">{booking.route}</td>
                                        <td className="px-3 py-2 tabular-nums font-medium text-right" dir="rtl">{formatCurrency(booking.amount)}</td>
                                        <td dir="rtl" className="px-3 py-2 tabular-nums whitespace-nowrap text-right">{formatDateTime(booking.created_at)}</td>
                                        <td className="px-3 py-2 whitespace-nowrap">
                                            <TableRowActions>
                                                <RowAction
                                                    href={route('transport.bookings.show', booking.id)}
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
                        {recentBookings.length === 0 && (
                            <p className="p-8 text-center text-gray-500">فروشی ثبت نشده است.</p>
                        )}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-4">
                        <Link href={route('transport.bookings.index')} className="text-sky-700 hover:underline text-sm font-medium">
                            دفتر کامل بلیت‌ها →
                        </Link>
                        <Link href={route('transport.reports.revenue')} className="text-sky-700 hover:underline text-sm font-medium">
                            گزارش کامل درآمد →
                        </Link>
                    </div>
                </InfoCard>
            </ListPage>
        </TransportOperatorLayout>
    );
}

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
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '@/Utils/formatters';

export default function SalesDashboard({ stats = {}, dailyRevenue = [], topAgencies = [], recentBookings = [] }) {
    const maxRevenue = Math.max(...dailyRevenue.map((d) => d.amount), 1);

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
                    <StatCard title="کل بلیت‌ها" value={formatNumber(stats.tickets)} icon={FaTicketAlt} color="blue" />
                    <StatCard title="درآمد کل" value={formatCurrency(stats.revenue)} icon={FaMoneyBillWave} color="green" />
                    <StatCard title="درآمد امروز" value={formatCurrency(stats.today_revenue)} icon={FaClock} color="purple" />
                    <StatCard title="بلیت امروز" value={formatNumber(stats.today_tickets)} icon={FaTicketAlt} color="amber" />
                    <StatCard title="درآمد ۷ روز" value={formatCurrency(stats.week_revenue)} icon={BarChart3} color="sky" />
                    <StatCard title="لغوشده" value={formatNumber(stats.cancelled)} icon={FaTimesCircle} color="red" />
                </StatsGrid>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <InfoCard icon={BarChart3} title="درآمد ۱۴ روز اخیر">
                        <div className="space-y-2">
                            {dailyRevenue.map((row) => {
                                const isZero = row.amount <= 0;
                                const barWidth = isZero ? 2 : Math.max(4, (row.amount / maxRevenue) * 100);

                                return (
                                    <div key={row.date} className="flex items-center gap-3">
                                        <span className="text-xs text-gray-500 w-24 shrink-0">{formatDate(row.date)}</span>
                                        <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full ${isZero ? 'bg-gray-300' : 'bg-gradient-to-l from-sky-600 to-blue-800'}`}
                                                style={{ width: `${barWidth}%` }}
                                            />
                                        </div>
                                        <span className={`text-xs font-medium w-28 text-left tabular-nums ${isZero ? 'text-gray-400' : ''}`}>
                                            {formatCurrency(row.amount)}
                                        </span>
                                        <span className="text-xs text-gray-500 w-10 tabular-nums">{row.count}</span>
                                    </div>
                                );
                            })}
                        </div>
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
                                    {topAgencies.map((agency, i) => (
                                        <tr key={i}>
                                            <td className="px-3 py-2 font-medium">{agency.name}</td>
                                            <td className="px-3 py-2 tabular-nums">{formatNumber(agency.tickets)}</td>
                                            <td className="px-3 py-2 tabular-nums font-medium">{formatCurrency(agency.revenue)}</td>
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
                                    {['PNR', 'مسافر', 'آژانس', 'مسیر', 'مبلغ', 'تاریخ'].map((h) => (
                                        <th key={h} className="px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {recentBookings.map((booking) => (
                                    <tr key={booking.id} className="hover:bg-gray-50">
                                        <td className="px-3 py-2 font-mono text-xs">{booking.pnr || '—'}</td>
                                        <td className="px-3 py-2">{booking.passenger || '—'}</td>
                                        <td className="px-3 py-2">{booking.agency || '—'}</td>
                                        <td className="px-3 py-2 whitespace-nowrap">{booking.route}</td>
                                        <td className="px-3 py-2 tabular-nums font-medium">{formatCurrency(booking.amount)}</td>
                                        <td className="px-3 py-2 tabular-nums whitespace-nowrap">{formatDateTime(booking.created_at)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {recentBookings.length === 0 && (
                            <p className="p-8 text-center text-gray-500">فروشی ثبت نشده است.</p>
                        )}
                    </div>
                    <div className="mt-4">
                        <Link href={route('transport.reports.revenue')} className="text-sky-700 hover:underline text-sm font-medium">
                            مشاهده گزارش کامل درآمد →
                        </Link>
                    </div>
                </InfoCard>
            </ListPage>
        </TransportOperatorLayout>
    );
}

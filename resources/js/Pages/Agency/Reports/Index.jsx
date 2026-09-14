import { Head, Link, router } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import InfoCard from '@/Components/InfoCard';
import { FaTicketAlt, FaCheckCircle, FaTimesCircle, FaMoneyBillWave, FaClock } from 'react-icons/fa';
import { BarChart3 } from 'lucide-react';
import { formatCurrency, formatDate, formatNumber } from '@/Utils/formatters';
import { useState } from 'react';

const STATUS_LABELS = {
    pending: 'در انتظار',
    confirmed: 'تأیید شده',
    cancelled: 'لغو شده',
    completed: 'تکمیل شده',
};

export default function AgencyReports({
    stats,
    recent = [],
    dailyRevenue = [],
    statusBreakdown = {},
    filters = {},
}) {
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');

    const applyFilters = () => {
        router.get(route('agency.reports.index'), {
            date_from: dateFrom || undefined,
            date_to: dateTo || undefined,
        }, { preserveState: true, replace: true });
    };

    const maxRevenue = Math.max(...dailyRevenue.map((d) => d.amount), 1);

    return (
        <AgencyLayout title="گزارش فروش">
            <Head title="گزارش فروش" />

            <ListPage>
                <ListPageHeader
                    title="گزارش فروش"
                    description="خلاصه فروش، درآمد روزانه و آخرین بلیت‌های صادرشده"
                />

                <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm flex flex-wrap items-end gap-4">
                    <div>
                        <label className="block text-sm text-gray-600 mb-1">از تاریخ</label>
                        <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="rounded-lg border-gray-300" />
                    </div>
                    <div>
                        <label className="block text-sm text-gray-600 mb-1">تا تاریخ</label>
                        <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="rounded-lg border-gray-300" />
                    </div>
                    <button type="button" onClick={applyFilters} className="px-4 py-2 rounded-lg bg-sky-700 text-white hover:bg-sky-800">اعمال فیلتر</button>
                </div>

                <StatsGrid>
                    <StatCard title="کل بلیت" value={formatNumber(stats.total)} icon={FaTicketAlt} color="blue" />
                    <StatCard title="تأییدشده" value={formatNumber(stats.confirmed)} icon={FaCheckCircle} color="green" />
                    <StatCard title="لغو" value={formatNumber(stats.cancelled)} icon={FaTimesCircle} color="red" />
                    <StatCard title="درآمد" value={formatCurrency(stats.revenue)} icon={FaMoneyBillWave} color="purple" />
                    <StatCard title="امروز" value={formatNumber(stats.today)} icon={FaClock} color="amber" />
                </StatsGrid>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <InfoCard icon={BarChart3} title="درآمد روزانه">
                        <div className="space-y-2">
                            {dailyRevenue.map((row) => (
                                <div key={row.date} className="flex items-center gap-3">
                                    <span className="text-xs text-gray-500 w-24 shrink-0">{formatDate(row.date)}</span>
                                    <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                                        <div className="h-full bg-gradient-to-l from-sky-600 to-blue-800 rounded-full" style={{ width: `${Math.max(4, (row.amount / maxRevenue) * 100)}%` }} />
                                    </div>
                                    <span className="text-xs font-medium w-28 text-left tabular-nums">{formatCurrency(row.amount)}</span>
                                </div>
                            ))}
                        </div>
                    </InfoCard>

                    <InfoCard icon={FaTicketAlt} title="وضعیت بلیت‌ها">
                        <div className="space-y-3">
                            {Object.entries(statusBreakdown).map(([status, count]) => (
                                <div key={status} className="flex justify-between items-center text-sm">
                                    <span className="text-gray-600">{STATUS_LABELS[status] || status}</span>
                                    <span className="font-semibold tabular-nums">{count}</span>
                                </div>
                            ))}
                        </div>
                    </InfoCard>
                </div>

                <InfoCard icon={FaTicketAlt} title="آخرین بلیت‌ها" className="mt-6">
                    <div className="overflow-x-auto rounded-xl border border-gray-200">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    {['PNR', 'مسافر', 'مسیر', 'مبلغ', 'وضعیت', 'تاریخ'].map((h) => (
                                        <th key={h} className="p-3 text-right font-semibold text-gray-700">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {recent.map((booking) => (
                                    <tr key={booking.id}>
                                        <td className="p-3">
                                            <Link className="text-sky-700 hover:underline" href={`/agency/bookings/${booking.id}`}>
                                                {booking.pnr_code || booking.id}
                                            </Link>
                                        </td>
                                        <td className="p-3">{booking.passenger_name}</td>
                                        <td className="p-3">
                                            {booking.trip?.route?.origin_city?.name || booking.trip?.route?.originCity?.name || '—'}
                                            {' ← '}
                                            {booking.trip?.route?.destination_city?.name || booking.trip?.route?.destinationCity?.name || '—'}
                                        </td>
                                        <td className="p-3 tabular-nums">{formatCurrency(booking.final_amount)}</td>
                                        <td className="p-3">{STATUS_LABELS[booking.status] || booking.status}</td>
                                        <td className="p-3">{formatDate(booking.booking_date || booking.created_at)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </InfoCard>
            </ListPage>
        </AgencyLayout>
    );
}

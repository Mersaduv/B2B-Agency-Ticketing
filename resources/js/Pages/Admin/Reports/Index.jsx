import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import InfoCard from '@/Components/InfoCard';
import { FaTicketAlt, FaCheckCircle, FaTimesCircle, FaMoneyBillWave, FaBuilding, FaBus } from 'react-icons/fa';
import { BarChart3, TrendingUp } from 'lucide-react';
import { formatCurrency, formatDate, formatNumber } from '@/Utils/formatters';
import { useState } from 'react';
import JalaliDateInput from '@/Components/JalaliDateInput';
import ModernPagination from '@/Components/ModernPagination';

const STATUS_LABELS = {
    pending: 'در انتظار',
    confirmed: 'تأیید شده',
    cancelled: 'لغو شده',
    completed: 'تکمیل شده',
};

export default function AdminReportsIndex({
    stats = {},
    dailyRevenue = [],
    topAgencies = [],
    statusBreakdown = {},
    recentBookings = { data: [] },
    filters = {},
}) {
    const recentItems = Array.isArray(recentBookings) ? recentBookings : recentBookings?.data || [];
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');

    const applyFilters = () => {
        router.get(route('admin.reports.index'), {
            date_from: dateFrom || undefined,
            date_to: dateTo || undefined,
        }, { preserveState: true, replace: true });
    };

    const maxRevenue = Math.max(...dailyRevenue.map((d) => d.amount), 1);

    return (
        <AdminLayout title="گزارشات پلتفرم">
            <Head title="گزارشات پلتفرم" />

            <ListPage>
                <ListPageHeader
                    title="گزارشات پلتفرم"
                    description="نمای کلی فروش، آژانس‌ها و عملکرد سامانه"
                />

                <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                        <label className="text-sm text-gray-600 whitespace-nowrap">از تاریخ</label>
                        <JalaliDateInput value={dateFrom} onChange={setDateFrom} inputClass="rounded-lg border-gray-300" />
                    </div>
                    <div className="flex items-center gap-2">
                        <label className="text-sm text-gray-600 whitespace-nowrap">تا تاریخ</label>
                        <JalaliDateInput value={dateTo} onChange={setDateTo} inputClass="rounded-lg border-gray-300" />
                    </div>
                    <button type="button" onClick={applyFilters} className="px-4 py-2 rounded-lg bg-sky-700 text-white hover:bg-sky-800">اعمال فیلتر</button>
                </div>

                <StatsGrid columns={3}>
                    <StatCard title="کل بلیت‌ها" value={formatNumber(stats.total_bookings)} icon={FaTicketAlt} color="blue" />
                    <StatCard title="درآمد کل" value={formatCurrency(stats.total_revenue)} icon={FaMoneyBillWave} color="green" />
                    <StatCard title="بلیت امروز" value={formatNumber(stats.today_bookings)} icon={TrendingUp} color="purple" />
                    <StatCard title="تأییدشده" value={formatNumber(stats.confirmed_bookings)} icon={FaCheckCircle} color="green" />
                    <StatCard title="لغوشده" value={formatNumber(stats.cancelled_bookings)} icon={FaTimesCircle} color="red" />
                    <StatCard title="آژانس‌های فعال" value={formatNumber(stats.active_agencies)} icon={FaBuilding} color="blue" />
                </StatsGrid>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <InfoCard icon={BarChart3} title="درآمد روزانه">
                        <div className="space-y-2">
                            {dailyRevenue.length === 0 && <p className="text-sm text-gray-500">داده‌ای یافت نشد.</p>}
                            {dailyRevenue.map((row) => (
                                <div key={row.date} className="flex items-center gap-3">
                                    <span className="text-xs text-gray-500 w-24 shrink-0">{formatDate(row.date)}</span>
                                    <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-l from-sky-600 to-blue-800 rounded-full"
                                            style={{ width: `${Math.max(4, (row.amount / maxRevenue) * 100)}%` }}
                                        />
                                    </div>
                                    <span className="text-xs font-medium text-gray-800 w-28 text-left tabular-nums">{formatCurrency(row.amount)}</span>
                                </div>
                            ))}
                        </div>
                    </InfoCard>

                    <InfoCard icon={FaBuilding} title="برترین آژانس‌ها">
                        <div className="overflow-x-auto rounded-xl border border-gray-200">
                            <table className="min-w-full text-sm">
                                <thead className="bg-gray-50">
                                    <tr>
                                        {['آژانس', 'شهر', 'تعداد', 'درآمد'].map((h) => (
                                            <th key={h} className="px-3 py-2 text-right font-semibold text-gray-700">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {topAgencies.map((agency) => (
                                        <tr key={agency.id}>
                                            <td className="px-3 py-2">{agency.name}</td>
                                            <td className="px-3 py-2 text-gray-600">{agency.city}</td>
                                            <td dir="rtl" className="px-3 py-2 tabular-nums text-right">{agency.bookings_count}</td>
                                            <td dir="rtl" className="px-3 py-2 tabular-nums font-medium text-right">{formatCurrency(agency.revenue)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </InfoCard>
                </div>

                <InfoCard icon={FaTicketAlt} title="آخرین بلیت‌ها" className="mt-6">
                    <div className="overflow-x-auto rounded-xl border border-gray-200">
                        <table className="min-w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    {['PNR', 'مسافر', 'آژانس', 'مسیر', 'مبلغ', 'وضعیت'].map((h) => (
                                        <th key={h} className="px-3 py-2 text-right font-semibold text-gray-700">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {recentItems.map((booking) => (
                                    <tr key={booking.id}>
                                        <td className="px-3 py-2">
                                            <Link href={`/admin/bookings/${booking.id}`} className="text-sky-700 hover:underline">{booking.pnr_code}</Link>
                                        </td>
                                        <td className="px-3 py-2">{booking.passenger_name}</td>
                                        <td className="px-3 py-2">{booking.agency_name}</td>
                                        <td className="px-3 py-2">{booking.route}</td>
                                        <td dir="rtl" className="px-3 py-2 tabular-nums text-right">{formatCurrency(booking.final_amount)}</td>
                                        <td className="px-3 py-2">{STATUS_LABELS[booking.status] || booking.status}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        <ModernPagination links={recentBookings?.links} meta={recentBookings?.meta || recentBookings} />
                    </div>
                </InfoCard>
            </ListPage>
        </AdminLayout>
    );
}

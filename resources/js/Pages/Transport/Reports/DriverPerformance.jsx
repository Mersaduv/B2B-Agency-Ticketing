import { Head } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import InfoCard from '@/Components/InfoCard';
import ReportDateFilter from '@/Components/ReportDateFilter';
import { FaBus, FaMoneyBillWave, FaTicketAlt, FaUsers } from 'react-icons/fa';
import { formatCurrency, formatNumber } from '@/Utils/formatters';
import { asList } from '@/Utils/pageList';

export default function DriverPerformance({ drivers = [], stats = {}, filters = {} }) {
    const driverItems = asList(drivers);

    return (
        <TransportOperatorLayout title="عملکرد رانندگان">
            <Head title="عملکرد رانندگان" />

            <ListPage>
                <ListPageHeader
                    title="عملکرد رانندگان"
                    description="تعداد سفر، بلیت فروخته‌شده و درآمد هر راننده در بازه زمانی"
                />

                <ReportDateFilter routeName="transport.reports.driver-performance" filters={filters} />

                <StatsGrid columns={4}>
                    <StatCard title="کل رانندگان" value={formatNumber(stats.total_drivers)} icon={FaUsers} color="blue" />
                    <StatCard title="رانندگان فعال" value={formatNumber(stats.active_drivers)} icon={FaUsers} color="green" />
                    <StatCard title="کل سفرها" value={formatNumber(stats.total_trips)} icon={FaBus} color="purple" />
                    <StatCard title="درآمد کل" value={formatCurrency(stats.total_revenue)} icon={FaMoneyBillWave} color="amber" />
                </StatsGrid>

                <InfoCard icon={FaUsers} title="جدول عملکرد رانندگان">
                    <div className="overflow-x-auto rounded-xl border border-gray-200">
                        <table className="min-w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    {['راننده', 'تلفن', 'سفرها', 'تکمیل', 'لغو', 'بلیت', 'درآمد', 'وضعیت'].map((h) => (
                                        <th key={h} className="px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {driverItems.map((driver) => (
                                    <tr key={driver.id} className="hover:bg-gray-50">
                                        <td className="px-3 py-2 font-medium">{driver.name}</td>
                                        <td dir="rtl" className="px-3 py-2 tabular-nums text-right">{driver.phone || '—'}</td>
                                        <td dir="rtl" className="px-3 py-2 tabular-nums text-right">{driver.trips_count}</td>
                                        <td dir="rtl" className="px-3 py-2 tabular-nums text-green-700 text-right">{driver.completed_trips}</td>
                                        <td dir="rtl" className="px-3 py-2 tabular-nums text-red-600 text-right">{driver.cancelled_trips}</td>
                                        <td dir="rtl" className="px-3 py-2 tabular-nums text-right">{driver.tickets_sold}</td>
                                        <td dir="rtl" className="px-3 py-2 tabular-nums font-medium text-right">{formatCurrency(driver.revenue)}</td>
                                        <td className="px-3 py-2">{driver.status === 'active' ? 'فعال' : 'غیرفعال'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {drivers.length === 0 && (
                            <p className="p-8 text-center text-gray-500">راننده‌ای یافت نشد.</p>
                        )}
                    </div>
                </InfoCard>
            </ListPage>
        </TransportOperatorLayout>
    );
}

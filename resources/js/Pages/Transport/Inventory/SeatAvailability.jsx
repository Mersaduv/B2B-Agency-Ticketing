import { Head, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import InfoCard from '@/Components/InfoCard';
import ReportDateFilter from '@/Components/ReportDateFilter';
import ModernPagination from '@/Components/ModernPagination';
import { FaBus, FaChair, FaPercent } from 'react-icons/fa';
import { formatDate, formatTime, formatNumber } from '@/Utils/formatters';
import { asList, paginationLinks, paginationMeta } from '@/Utils/pageList';

const TRIP_STATUS = {
    scheduled: 'برنامه‌ریزی شده',
    boarding: 'در حال سوار شدن',
    departed: 'حرکت کرده',
    completed: 'تکمیل شده',
    delayed: 'تأخیر',
    cancelled: 'لغو شده',
};

export default function SeatAvailability({ trips = { data: [] }, stats = {}, filters = {} }) {
    const tripItems = asList(trips);

    return (
        <TransportOperatorLayout title="وضعیت صندلی‌ها">
            <Head title="وضعیت صندلی‌ها" />

            <ListPage>
                <ListPageHeader
                    title="وضعیت صندلی‌ها"
                    description="نمایش دقیق وضعیت صندلی‌های سفرهای پیش‌رو بر اساس داده واقعی seat-map"
                />

                <ReportDateFilter
                    routeName="transport.inventory.seat-availability"
                    filters={filters}
                />

                <StatsGrid columns={4}>
                    <StatCard title="تعداد سفر" value={formatNumber(stats.total_trips)} icon={FaBus} color="blue" />
                    <StatCard title="ظرفیت کل" value={formatNumber(stats.total_capacity)} icon={FaChair} color="green" />
                    <StatCard title="فروخته‌شده" value={formatNumber(stats.total_sold)} icon={FaChair} color="purple" />
                    <StatCard title="میانگین اشغال" value={`${stats.avg_occupancy || 0}%`} icon={FaPercent} color="amber" />
                </StatsGrid>

                <InfoCard icon={FaChair} title="جزئیات سفرها">
                    <div className="overflow-x-auto rounded-xl border border-gray-200">
                        <table className="min-w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    {['مسیر', 'تاریخ و ساعت', 'اتوبوس', 'ظرفیت', 'آزاد', 'رزرو', 'صادرنشده', 'فروخته', 'مسدود', 'اشغال', 'وضعیت'].map((h) => (
                                        <th key={h} className="px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {tripItems.map((trip) => (
                                    <tr key={trip.id} className="hover:bg-gray-50">
                                        <td className="px-3 py-2 whitespace-nowrap">
                                            <Link href={`/transport/trips/${trip.id}/seat-map`} className="text-sky-700 hover:underline font-medium">
                                                {trip.route?.origin || '—'} → {trip.route?.destination || '—'}
                                            </Link>
                                        </td>
                                        <td className="px-3 py-2 tabular-nums whitespace-nowrap">
                                            {formatDate(trip.departure_date)}
                                            {trip.departure_time ? ` — ${formatTime(trip.departure_time)}` : ''}
                                        </td>
                                        <td className="px-3 py-2 whitespace-nowrap">
                                            {trip.vehicle || trip.bus_number || '—'}
                                        </td>
                                        <td className="px-3 py-2 tabular-nums">{trip.total_seats}</td>
                                        <td className="px-3 py-2 tabular-nums text-green-700">{trip.free_seats}</td>
                                        <td className="px-3 py-2 tabular-nums text-amber-700">{trip.hold_seats}</td>
                                        <td className="px-3 py-2 tabular-nums text-sky-700">{trip.pending_seats}</td>
                                        <td className="px-3 py-2 tabular-nums text-blue-700">{trip.sold_seats}</td>
                                        <td className="px-3 py-2 tabular-nums text-red-700">{trip.blocked_seats}</td>
                                        <td className="px-3 py-2 tabular-nums font-medium">{trip.occupancy_rate}%</td>
                                        <td className="px-3 py-2 whitespace-nowrap">
                                            {TRIP_STATUS[trip.status] || trip.status}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {tripItems.length === 0 && (
                            <p className="p-8 text-center text-gray-500">سفری در این بازه زمانی یافت نشد.</p>
                        )}
                        <ModernPagination links={paginationLinks(trips)} meta={paginationMeta(trips)} />
                    </div>
                </InfoCard>
            </ListPage>
        </TransportOperatorLayout>
    );
}

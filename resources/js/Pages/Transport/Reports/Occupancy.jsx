import { Head, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import InfoCard from '@/Components/InfoCard';
import ReportDateFilter from '@/Components/ReportDateFilter';
import { FaBus, FaChair, FaLock, FaPercent } from 'react-icons/fa';
import { formatDate, formatTime, formatNumber } from '@/Utils/formatters';

const TRIP_STATUS = {
    scheduled: 'برنامه‌ریزی شده',
    boarding: 'در حال سوار شدن',
    departed: 'حرکت کرده',
    completed: 'تکمیل شده',
    delayed: 'تأخیر',
    cancelled: 'لغو شده',
};

export default function Occupancy({ trips = [], stats = {}, filters = {} }) {
    return (
        <TransportOperatorLayout title="گزارش اشغال">
            <Head title="گزارش اشغال" />

            <ListPage>
                <ListPageHeader
                    title="گزارش اشغال صندلی"
                    description="نرخ اشغال سفرها بر اساس وضعیت واقعی صندلی‌ها"
                />

                <ReportDateFilter routeName="transport.reports.occupancy" filters={filters} />

                <StatsGrid columns={4}>
                    <StatCard title="میانگین اشغال" value={`${stats.avg_occupancy || 0}%`} icon={FaPercent} color="blue" />
                    <StatCard title="تعداد سفر" value={formatNumber(stats.total_trips)} icon={FaBus} color="green" />
                    <StatCard title="صندلی رزروشده" value={formatNumber(stats.total_booked)} icon={FaChair} color="purple" />
                    <StatCard title="صندلی مسدود" value={formatNumber(stats.total_blocked)} icon={FaLock} color="red" />
                </StatsGrid>

                <InfoCard icon={FaBus} title="جزئیات سفرها">
                    <div className="overflow-x-auto rounded-xl border border-gray-200">
                        <table className="min-w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    {['مسیر', 'تاریخ و ساعت', 'راننده', 'اتوبوس', 'ظرفیت', 'فروخته', 'رزرو', 'مسدود', 'آزاد', 'اشغال', 'وضعیت'].map((h) => (
                                        <th key={h} className="px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {trips.map((trip) => (
                                    <tr key={trip.id} className="hover:bg-gray-50">
                                        <td className="px-3 py-2 whitespace-nowrap">
                                            <Link href={`/transport/trips/${trip.id}`} className="text-sky-700 hover:underline font-medium">
                                                {trip.route?.origin || '—'} → {trip.route?.destination || '—'}
                                            </Link>
                                        </td>
                                        <td className="px-3 py-2 tabular-nums whitespace-nowrap">
                                            {formatDate(trip.departure_date)}
                                            {trip.departure_time ? ` — ${formatTime(trip.departure_time)}` : ''}
                                        </td>
                                        <td className="px-3 py-2">{trip.driver || '—'}</td>
                                        <td className="px-3 py-2">{trip.vehicle || '—'}</td>
                                        <td className="px-3 py-2 tabular-nums">{trip.total_seats}</td>
                                        <td className="px-3 py-2 tabular-nums text-blue-700">{trip.sold_seats}</td>
                                        <td className="px-3 py-2 tabular-nums text-amber-700">{trip.hold_seats}</td>
                                        <td className="px-3 py-2 tabular-nums text-red-700">{trip.blocked_seats}</td>
                                        <td className="px-3 py-2 tabular-nums text-green-700">{trip.free_seats}</td>
                                        <td className="px-3 py-2 tabular-nums font-medium">{trip.occupancy}%</td>
                                        <td className="px-3 py-2 whitespace-nowrap">
                                            {TRIP_STATUS[trip.status] || trip.status}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {trips.length === 0 && (
                            <p className="p-8 text-center text-gray-500">سفری در این بازه یافت نشد.</p>
                        )}
                    </div>
                </InfoCard>
            </ListPage>
        </TransportOperatorLayout>
    );
}

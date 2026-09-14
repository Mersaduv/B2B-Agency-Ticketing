import { Head, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { FaBus, FaTicketAlt, FaChartLine, FaDollarSign, FaTruck } from 'react-icons/fa';
import { formatDate, formatTime } from '@/Utils/formatters';

export default function TransportDashboard({ stats, company, upcomingTrips = [] }) {
    const verified = company?.verification_status === 'approved';

    const quickStats = [
        { title: 'سفرهای فعال', value: stats?.activeTrips || 0, icon: FaBus, href: '/transport/trips/upcoming' },
        { title: 'درصد اشغال', value: `${stats?.occupancyRate || 0}%`, icon: FaChartLine, href: '/transport/trips/status' },
        { title: 'درآمد امروز', value: Number(stats?.todayRevenue || 0).toLocaleString(), icon: FaDollarSign, href: '/transport/finance/sales-dashboard' },
        { title: 'بلیت‌های فروخته‌شده', value: stats?.totalTickets || 0, icon: FaTicketAlt, href: '/transport/trips/status' },
        { title: 'ناوگان', value: stats?.vehicles || 0, icon: FaTruck, href: '/transport/fleet/vehicles' },
    ];

    return (
        <TransportOperatorLayout title="داشبورد ترانسپورت">
            <Head title="داشبورد ترانسپورت" />
            <div className="space-y-6">
                <div className="bg-gradient-to-r from-sky-50 to-indigo-50 rounded-xl p-6 border border-sky-200">
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">خوش آمدید به پنل ترانسپورت</h1>
                    <p className="text-gray-600">
                        {company?.name ? `${company.name} — ` : ''}
                        {verified ? 'احراز هویت تایید شده است.' : 'برای ساخت سفر ابتدا مدارک احراز هویت را ارسال کنید.'}
                    </p>
                    {!verified && (
                        <Link href="/transport/staff/verification" className="inline-block mt-4 px-4 py-2 rounded-lg bg-sky-600 text-white">
                            ارسال مدارک
                        </Link>
                    )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {quickStats.map((item) => (
                        <Link key={item.title} href={item.href} className="rounded-xl border bg-white p-5 shadow-sm hover:shadow">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-sm text-gray-500">{item.title}</div>
                                    <div className="mt-2 text-2xl font-bold text-gray-900">{item.value}</div>
                                </div>
                                <item.icon className="h-8 w-8 text-sky-500" />
                            </div>
                        </Link>
                    ))}
                </div>
                {upcomingTrips.length > 0 && (
                    <div className="rounded-xl border bg-white p-5">
                        <h2 className="text-lg font-semibold mb-4">سفرهای پیش‌رو</h2>
                        <div className="divide-y">
                            {upcomingTrips.map((trip) => (
                                <Link
                                    key={trip.id}
                                    href={`/transport/trips/${trip.id}`}
                                    className="flex items-center justify-between py-3 hover:bg-gray-50 px-2 rounded"
                                >
                                    <span>
                                        {trip.route?.origin_city?.name || trip.route?.originCity?.name || '—'}
                                        {' → '}
                                        {trip.route?.destination_city?.name || trip.route?.destinationCity?.name || '—'}
                                    </span>
                                    <span className="text-sm text-gray-500 tabular-nums">
                                        {formatDate(trip.departure_date)}
                                        {trip.departure_time ? ` — ${formatTime(trip.departure_time)}` : ''}
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </TransportOperatorLayout>
    );
}

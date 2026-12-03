import { Head, Link, Deferred } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import ChartCard from '@/Components/charts/ChartCard';
import DonutChart from '@/Components/charts/DonutChart';
import ComposedTrendChart from '@/Components/charts/ComposedTrendChart';
import RankBarChart from '@/Components/charts/RankBarChart';
import DailyRevenueBars from '@/Components/charts/DailyRevenueBars';
import DeferredBlock, { ChartFallback } from '@/Components/DeferredBlock';
import { FaBus, FaChair, FaMoneyBillWave, FaPercentage, FaTicketAlt, FaTruck } from 'react-icons/fa';
import { formatCurrency, formatDate, formatNumber, formatTime } from '@/Utils/formatters';
import { asList } from '@/Utils/pageList';

export default function TransportDashboard({
    stats = {},
    statsExtra = {},
    charts = {},
    company,
    upcomingTrips = [],
}) {
    const verified = company?.verification_status === 'approved';
    const merged = { ...stats, ...statsExtra };
    const upcomingItems = asList(upcomingTrips);

    return (
        <TransportOperatorLayout title="داشبورد ترانسپورت">
            <Head title="داشبورد ترانسپورت" />
            <ListPage>
                <ListPageHeader
                    title={company?.name ? `عملیات ${company.name}` : 'داشبورد شرکت حمل'}
                    description={verified
                        ? 'اشغال فقط صندلی paid، درآمد فقط بلیت confirmed و پرداخت‌شده'
                        : 'برای ساخت سفر ابتدا مدارک احراز هویت را ارسال کنید.'}
                    actions={!verified ? (
                        <Link href="/transport/staff/verification" className="px-4 py-2 rounded-lg bg-sky-700 text-white text-sm">
                            ارسال مدارک
                        </Link>
                    ) : (
                        <Link href="/transport/finance/sales-dashboard" className="px-4 py-2 rounded-lg bg-sky-700 text-white text-sm">
                            داشبورد فروش
                        </Link>
                    )}
                />

                <StatsGrid columns={4}>
                    <Link href="/transport/trips/upcoming">
                        <StatCard title="سفرهای پیش‌رو" value={formatNumber(merged.activeTrips)} icon={FaBus} color="blue" />
                    </Link>
                    <Link href="/transport/inventory/seat-availability">
                        <StatCard
                            title="اشغال پرداخت‌شده"
                            value={`${merged.occupancyRate || 0}%`}
                            hint={`${formatNumber(merged.paidSeats)} از ${formatNumber(merged.capacity)} صندلی`}
                            icon={FaPercentage}
                            color="emerald"
                        />
                    </Link>
                    <Link href="/transport/finance/sales-dashboard">
                        <StatCard title="درآمد امروز" value={formatCurrency(merged.todayRevenue)} hint={`${formatNumber(merged.todayTickets)} بلیت پرداخت‌شده`} icon={FaMoneyBillWave} color="green" />
                    </Link>
                    <Deferred data="statsExtra" fallback={<StatCard title="درآمد ۳۰ روز" value="…" icon={FaMoneyBillWave} color="sky" />}>
                        <StatCard title="درآمد ۳۰ روز" value={formatCurrency(merged.revenue30)} hint={`کمیسیون آژانس ${formatCurrency(merged.commission30)}`} icon={FaMoneyBillWave} color="sky" />
                    </Deferred>
                    <Deferred data="statsExtra" fallback={<StatCard title="کل بلیت پرداخت‌شده" value="…" icon={FaTicketAlt} color="purple" />}>
                        <Link href="/transport/trips/status">
                            <StatCard title="کل بلیت پرداخت‌شده" value={formatNumber(merged.totalTickets)} icon={FaTicketAlt} color="purple" />
                        </Link>
                    </Deferred>
                    <Link href="/transport/fleet/vehicles">
                        <StatCard title="ناوگان" value={formatNumber(merged.vehicles)} icon={FaTruck} color="amber" />
                    </Link>
                    <Link href="/transport/inventory/seat-availability">
                        <StatCard title="صندلی فروخته پیش‌رو" value={formatNumber(merged.paidSeats)} icon={FaChair} color="indigo" />
                    </Link>
                    <Deferred data="statsExtra" fallback={<StatCard title="قابل تسویه" value="…" icon={FaMoneyBillWave} color="emerald" />}>
                        <Link href="/transport/finance/settlements">
                            <StatCard title="قابل تسویه" value={formatCurrency((merged.revenue30 || 0) - (merged.commission30 || 0))} hint="تقریبی ۳۰ روز پس از کمیسیون" icon={FaMoneyBillWave} color="emerald" />
                        </Link>
                    </Deferred>
                </StatsGrid>

                <DeferredBlock data="charts" fallback={
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                        <ChartFallback />
                        <ChartFallback />
                    </div>
                }>
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                        <ChartCard
                            title="درآمد روزانه ۱۴ روز"
                            caption="همان نمودار فروش شرکت: مبلغ افغانی هر روز و تعداد بلیت پرداخت‌شده"
                        >
                            <DailyRevenueBars data={charts.dailyPaid} />
                        </ChartCard>
                        <ChartCard
                            title="روند فروش شرکت"
                            caption="فقط بلیت confirmed با payment_status=completed"
                        >
                            <ComposedTrendChart data={charts.dailyPaid} />
                        </ChartCard>
                    </div>
                </DeferredBlock>

                <DeferredBlock data="charts" fallback={
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <ChartFallback />
                        <ChartFallback />
                        <ChartFallback />
                    </div>
                }>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <ChartCard title="ترکیب صندلی سفرهای پیش‌رو" caption="فروخته = paid. صادرنشده = booked. رزرو = hold بدون booking_id">
                            <DonutChart data={charts.seatPie} />
                        </ChartCard>
                        <ChartCard title="آژانس‌های فروشنده — ۳۰ روز" caption="سهم کانال فروش از GMV پرداخت‌شده">
                            <RankBarChart data={charts.topAgencies} />
                        </ChartCard>
                        <ChartCard title="مسیرهای پرفروش — ۳۰ روز" caption="درآمد تأییدشده به‌ازای مسیر شرکت">
                            <RankBarChart data={charts.topRoutes} />
                        </ChartCard>
                    </div>
                </DeferredBlock>

                {upcomingTrips.length > 0 && (
                    <section className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
                        <div className="px-5 py-4 border-b">
                            <h2 className="text-base font-semibold">اشغال سفرهای پیش‌رو</h2>
                            <p className="text-xs text-gray-500 mt-1">درصد = صندلی paid تقسیم بر ظرفیت</p>
                        </div>
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    {['مسیر', 'حرکت', 'اتوبوس', 'فروخته', 'اشغال'].map((h) => (
                                        <th key={h} className="p-3 text-right font-semibold text-gray-700">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {upcomingItems.map((trip) => (
                                    <tr key={trip.id} className="border-t">
                                        <td className="p-3">
                                            <Link href={`/transport/trips/${trip.id}`} className="text-sky-700 hover:underline font-medium">
                                                {trip.origin || '—'} → {trip.destination || '—'}
                                            </Link>
                                        </td>
                                        <td className="p-3 tabular-nums whitespace-nowrap">
                                            {formatDate(trip.departure_date)}
                                            {trip.departure_time ? ` — ${formatTime(trip.departure_time)}` : ''}
                                        </td>
                                        <td className="p-3">{trip.vehicle || '—'}</td>
                                        <td className="p-3 tabular-nums">{formatNumber(trip.sold)} / {formatNumber(trip.total)}</td>
                                        <td className="p-3">
                                            <div className="flex items-center gap-2">
                                                <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden">
                                                    <div className="h-full bg-emerald-600" style={{ width: `${Math.min(100, trip.occupancy || 0)}%` }} />
                                                </div>
                                                <span className="tabular-nums w-12">{trip.occupancy}%</span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </section>
                )}
            </ListPage>
        </TransportOperatorLayout>
    );
}

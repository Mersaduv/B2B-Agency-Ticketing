import { Head, Link, Deferred, usePage } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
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
import { FaExclamationTriangle, FaMoneyBillWave, FaTicketAlt, FaUsers, FaWallet } from 'react-icons/fa';
import { formatCurrency, formatNumber } from '@/Utils/formatters';

function StatShell({ locked, href, children }) {
    if (locked || !href) {
        return (
            <div className={locked ? 'opacity-60 pointer-events-none select-none' : undefined} aria-disabled={locked || undefined}>
                {children}
            </div>
        );
    }

    return <Link href={href}>{children}</Link>;
}

export default function AgencyDashboard({ stats = {}, statsExtra = {}, charts = {}, agency }) {
    const { agency_access: agencyAccess } = usePage().props;
    const canOperate = agencyAccess?.can_operate ?? agency?.kyc_status === 'approved';
    const locked = agencyAccess?.locked ?? !canOperate;
    const merged = { ...stats, ...statsExtra };

    return (
        <AgencyLayout title="داشبورد آژانس">
            <Head title="داشبورد آژانس" />
            <ListPage>
                <ListPageHeader
                    title={agency?.name ? `فروش ${agency.name}` : 'داشبورد آژانس'}
                    description={canOperate
                        ? 'فروش = بلیت تأیید و از کیف‌پول پرداخت‌شده. موجودی باید با دفتر کل یکی باشد.'
                        : 'پنل تا تأیید احراز هویت قفل است. برای فعال‌سازی عملیات، مدارک KYC را ارسال کنید.'}
                    actions={canOperate ? (
                        <Link href="/agency/bookings/create" className="px-4 py-2 rounded-lg bg-sky-700 text-white text-sm">
                            صدور بلیت جدید
                        </Link>
                    ) : (
                        <Link href="/agency/kyc" className="px-4 py-2 rounded-lg bg-amber-600 text-white text-sm">
                            ارسال مدارک KYC
                        </Link>
                    )}
                />

                {locked && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                        وضعیت فعلی: <strong>{agencyAccess?.kyc_label || 'در انتظار احراز هویت'}</strong>.
                        منوی کارکنان، بلیت، کیف پول، گزارش و پشتیبانی غیرفعال است تا ادمین احراز هویت را تأیید کند.
                    </div>
                )}

                <StatsGrid columns={4}>
                    <Deferred data="statsExtra" fallback={
                        <StatCard title="موجودی کیف پول" value={formatCurrency(merged.walletBalance)} hint="…" icon={FaWallet} color="green" />
                    }>
                        <StatShell locked={locked} href="/agency/wallet">
                            <StatCard
                                title="موجودی کیف پول"
                                value={formatCurrency(merged.walletBalance)}
                                hint={Number(merged.walletGap) === 0 ? 'هم‌خوان با دفتر کل' : `اختلاف دفتر کل ${formatCurrency(merged.walletGap)}`}
                                icon={FaWallet}
                                color={Number(merged.walletGap) === 0 ? 'green' : 'red'}
                            />
                        </StatShell>
                    </Deferred>
                    <StatCard title="فروش امروز" value={formatCurrency(merged.todayRevenue)} hint={`${formatNumber(merged.todayTickets)} بلیت پرداخت‌شده`} icon={FaMoneyBillWave} color="emerald" />
                    <Deferred data="statsExtra" fallback={<StatCard title="فروش ۳۰ روز" value="…" icon={FaMoneyBillWave} color="blue" />}>
                        <StatCard title="فروش ۳۰ روز" value={formatCurrency(merged.revenue30)} hint={`${formatNumber(merged.totalTickets)} بلیت پرداخت‌شده کل`} icon={FaMoneyBillWave} color="blue" />
                    </Deferred>
                    <StatShell locked={locked} href="/agency/bookings">
                        <StatCard
                            title="در انتظار تأیید"
                            value={formatNumber(merged.pendingTickets)}
                            hint={`${formatCurrency(merged.pendingAmount)} هنوز از کیف کم نشده`}
                            icon={FaExclamationTriangle}
                            color="amber"
                        />
                    </StatShell>
                    <StatShell locked={locked} href="/agency/bookings/holds">
                        <StatCard title="Hold باز" value={formatNumber(merged.openHolds)} hint="صندلی قفل‌شده بدون بلیت" icon={FaTicketAlt} color="purple" />
                    </StatShell>
                    <StatShell locked={locked} href="/agency/staff">
                        <StatCard title="کارکنان" value={formatNumber(merged.totalUsers)} hint={`${formatNumber(merged.activeUsers)} فعال`} icon={FaUsers} color="sky" />
                    </StatShell>
                    <Deferred data="statsExtra" fallback={<StatCard title="دفتر کل" value="…" icon={FaWallet} color="indigo" />}>
                        <StatShell locked={locked} href="/agency/reports">
                            <StatCard title="دفتر کل" value={formatCurrency(merged.ledgerBalance)} hint="اعتبار − برداشت تکمیل‌شده" icon={FaWallet} color="indigo" />
                        </StatShell>
                    </Deferred>
                    <Deferred data="statsExtra" fallback={<StatCard title="بلیت پرداخت‌شده" value="…" icon={FaTicketAlt} color="green" />}>
                        <StatShell locked={locked} href="/agency/bookings">
                            <StatCard title="بلیت پرداخت‌شده" value={formatNumber(merged.totalTickets)} icon={FaTicketAlt} color="green" />
                        </StatShell>
                    </Deferred>
                </StatsGrid>

                {!locked && (
                    <>
                        <DeferredBlock data="charts" fallback={
                            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                                <ChartFallback />
                                <ChartFallback />
                            </div>
                        }>
                            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                                <ChartCard
                                    title="درآمد روزانه ۱۴ روز"
                                    caption="برداشت کیف‌پول پس از تأیید بلیت. pending در این نمودار نیست."
                                >
                                    <DailyRevenueBars data={charts.dailyPaid} />
                                </ChartCard>
                                <ChartCard
                                    title="روند فروش آژانس"
                                    caption="میله تعداد بلیت — سطح مبلغ افغانی"
                                >
                                    <ComposedTrendChart data={charts.dailyPaid} />
                                </ChartCard>
                            </div>
                        </DeferredBlock>

                        <DeferredBlock data="charts" fallback={
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <ChartFallback />
                                <ChartFallback />
                            </div>
                        }>
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <ChartCard title="وضعیت بلیت ۳۰ روز" caption="صادرشده در انتظار پرداخت جدا از فروش قطعی است">
                                    <DonutChart data={charts.statusPie} />
                                </ChartCard>
                                <ChartCard title="مسیرهای پرفروش شما — ۳۰ روز" caption="GMV پرداخت‌شده این آژانس به‌ازای مسیر">
                                    <RankBarChart data={charts.topRoutes} />
                                </ChartCard>
                            </div>
                        </DeferredBlock>
                    </>
                )}
            </ListPage>
        </AgencyLayout>
    );
}

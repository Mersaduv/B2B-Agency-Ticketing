import { Head, Link } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import ChartCard from '@/Components/charts/ChartCard';
import DonutChart from '@/Components/charts/DonutChart';
import ComposedTrendChart from '@/Components/charts/ComposedTrendChart';
import DailyRevenueBars from '@/Components/charts/DailyRevenueBars';
import RankBarChart from '@/Components/charts/RankBarChart';
import DeferredBlock, { ChartFallback } from '@/Components/DeferredBlock';
import { FaBuilding, FaBus, FaClipboardList, FaMoneyBillWave, FaTicketAlt, FaWallet } from 'react-icons/fa';
import { formatCurrency, formatNumber } from '@/Utils/formatters';

export default function AdminDashboard({ stats = {}, charts = {} }) {
    return (
        <AdminLayout title="داشبورد مدیریت">
            <Head title="داشبورد مدیریت" />
            <ListPage>
                <ListPageHeader
                    title="حاکمیت پلتفرم"
                    description="صف تأیید هویت، شارژ کیف‌پول و فروش تأییدشده سراسر شبکه — بدون دخالت در ناوگان و مسیر شرکت‌ها"
                />

                <StatsGrid columns={4}>
                    <Link href="/admin/agencies?kyc_status=pending">
                        <StatCard title="صف KYC آژانس" value={formatNumber(stats.pendingKyc)} hint={`${formatNumber(stats.agencies)} آژانس ثبت‌شده`} icon={FaBuilding} color="amber" />
                    </Link>
                    <Link href="/admin/transport-companies/verification/review">
                        <StatCard title="صف احراز شرکت‌ها" value={formatNumber(stats.pendingVerification)} hint={`${formatNumber(stats.companies)} شرکت حمل`} icon={FaBus} color="orange" />
                    </Link>
                    <Link href="/admin/wallet/topup-requests">
                        <StatCard title="شارژ در انتظار" value={formatNumber(stats.pendingTopups)} hint={formatCurrency(stats.pendingTopupAmount)} icon={FaWallet} color="purple" />
                    </Link>
                    <StatCard title="کارهای باز" value={formatNumber(stats.queue)} hint="KYC + احراز + شارژ" icon={FaClipboardList} color="red" />
                    <Link href="/admin/bookings">
                        <StatCard title="بلیت پرداخت‌شده امروز" value={formatNumber(stats.todayPaidTickets)} hint={`${formatNumber(stats.todayBookings)} صادرشده امروز`} icon={FaTicketAlt} color="blue" />
                    </Link>
                    <StatCard title="GMV امروز" value={formatCurrency(stats.todayGmv)} hint="فقط بلیت تأیید و پرداخت‌شده" icon={FaMoneyBillWave} color="green" />
                    <StatCard title="GMV ۳۰ روز" value={formatCurrency(stats.gmv30)} hint={`${formatNumber(stats.paidTickets30)} بلیت پرداخت‌شده`} icon={FaMoneyBillWave} color="emerald" />
                    <Link href="/admin/trips">
                        <StatCard title="سفرهای پیش‌رو" value={formatNumber(stats.upcomingTrips)} hint="نظارت سراسری، نه مدیریت ناوگان" icon={FaBus} color="sky" />
                    </Link>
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
                            caption="هر میله یک روز تقویمی است. مبلغ فقط بلیت تأیید و پرداخت‌شده."
                        >
                            <DailyRevenueBars data={charts.dailyPaid} />
                        </ChartCard>
                        <ChartCard
                            title="روند فروش شبکه"
                            caption="میله: تعداد بلیت پرداخت‌شده — سطح: GMV افغانی"
                        >
                            <ComposedTrendChart data={charts.dailyPaid} />
                        </ChartCard>
                    </div>
                </DeferredBlock>

                <DeferredBlock data="charts" fallback={
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <ChartFallback /><ChartFallback /><ChartFallback />
                    </div>
                }>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <ChartCard title="وضعیت بلیت ۳۰ روز" caption="ترکیب pending / تأیید / لغو در کل پلتفرم">
                            <DonutChart data={charts.statusPie} />
                        </ChartCard>
                        <ChartCard title="KYC آژانس‌ها" caption="صف احراز هویت آژانس، نه فروش">
                            <DonutChart data={charts.kycPie} />
                        </ChartCard>
                        <ChartCard title="احراز شرکت‌های حمل" caption="وضعیت verification شرکت‌ها">
                            <DonutChart data={charts.companyPie} />
                        </ChartCard>
                    </div>
                </DeferredBlock>

                <DeferredBlock data="charts" fallback={
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <ChartFallback /><ChartFallback /><ChartFallback />
                    </div>
                }>
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <ChartCard title="درخواست شارژ کیف‌پول" caption="صف مالی ادمین: pending باید خالی شود">
                            <DonutChart data={charts.topupPie} />
                        </ChartCard>
                        <ChartCard title="برترین آژانس‌ها — ۳۰ روز" caption="GMV پرداخت‌شده، نه بلیت صادرنشده">
                            <RankBarChart data={charts.topAgencies} />
                        </ChartCard>
                        <ChartCard title="برترین شرکت‌های حمل — ۳۰ روز" caption="سهم فروش شبکه به‌ازای اپراتور">
                            <RankBarChart data={charts.topCompanies} />
                        </ChartCard>
                    </div>
                </DeferredBlock>
            </ListPage>
        </AdminLayout>
    );
}

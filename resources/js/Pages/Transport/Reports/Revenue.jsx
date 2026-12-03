import { Head } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import InfoCard from '@/Components/InfoCard';
import PageActionButton from '@/Components/PageActionButton';
import ReportDateFilter from '@/Components/ReportDateFilter';
import { FaMoneyBillWave, FaTicketAlt } from 'react-icons/fa';
import { BarChart3, Download } from 'lucide-react';
import { formatCurrency, formatDate, formatNumber } from '@/Utils/formatters';

export default function Revenue({ daily = [], stats = {}, filters = {} }) {
    const maxRevenue = Math.max(...daily.map((d) => d.amount), 1);

    const exportUrl = (() => {
        const params = new URLSearchParams();
        if (filters.date_from) params.set('date_from', filters.date_from);
        if (filters.date_to) params.set('date_to', filters.date_to);
        const q = params.toString();
        return route('transport.reports.export') + (q ? `?${q}` : '');
    })();

    return (
        <TransportOperatorLayout title="گزارش درآمد">
            <Head title="گزارش درآمد" />

            <ListPage>
                <ListPageHeader
                    title="گزارش درآمد"
                    description="درآمد روزانه از فروش بلیت توسط آژانس‌ها"
                    actions={
                        <PageActionButton href={exportUrl} icon={Download} variant="secondary" native>
                            خروجی اکسل
                        </PageActionButton>
                    }
                />

                <ReportDateFilter routeName="transport.reports.revenue" filters={filters} />

                <StatsGrid columns={3}>
                    <StatCard title="درآمد کل" value={formatCurrency(stats.total_revenue)} icon={FaMoneyBillWave} color="green" />
                    <StatCard title="سهم شرکت" value={formatCurrency(stats.company_share || 0)} icon={FaMoneyBillWave} color="sky" />
                    <StatCard title="کمیسیون آژانس" value={formatCurrency(stats.agency_commission || 0)} icon={FaMoneyBillWave} color="amber" />
                    <StatCard title="استرداد" value={formatCurrency(stats.refund_amount || 0)} icon={FaTicketAlt} color="red" />
                    <StatCard title="تعداد بلیت" value={formatNumber(stats.total_bookings)} icon={FaTicketAlt} color="blue" />
                    <StatCard title="میانگین روزانه" value={formatCurrency(stats.avg_daily)} icon={BarChart3} color="purple" />
                </StatsGrid>

                <InfoCard icon={BarChart3} title="نمودار درآمد روزانه">
                    <div className="space-y-2">
                        {daily.map((row) => {
                            const isZero = row.amount <= 0;
                            const barWidth = isZero ? 2 : Math.max(4, (row.amount / maxRevenue) * 100);

                            return (
                                <div key={row.date} className="flex items-center gap-3">
                                    <span className="text-xs text-gray-500 w-24 shrink-0">{formatDate(row.date)}</span>
                                    <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                                        <div
                                            className={`h-full rounded-full ${isZero ? 'bg-gray-300' : 'bg-gradient-to-l from-emerald-500 to-green-700'}`}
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
            </ListPage>
        </TransportOperatorLayout>
    );
}

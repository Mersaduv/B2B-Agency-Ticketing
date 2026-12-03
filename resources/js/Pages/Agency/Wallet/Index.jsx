import { Head, Link } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import PageActionButton from '@/Components/PageActionButton';
import InfoCard from '@/Components/InfoCard';
import { Badge } from '@/Components/ui/badge';
import { formatCurrency, formatDateTime } from '@/Utils/formatters';
import {
    Wallet,
    Plus,
    ArrowUpRight,
    ArrowDownRight,
    Clock,
    CheckCircle2,
    History,
    FileText,
    ChevronLeft,
    TrendingUp,
    TrendingDown,
    CircleDollarSign,
} from 'lucide-react';

const TOPUP_STATUS = {
    pending: { label: 'در انتظار', variant: 'warning' },
    approved: { label: 'تأیید شده', variant: 'success' },
    rejected: { label: 'رد شده', variant: 'danger' },
    processing: { label: 'در حال پردازش', variant: 'secondary' },
    completed: { label: 'تکمیل شده', variant: 'success' },
    cancelled: { label: 'لغو شده', variant: 'default' },
};

const TX_STATUS = {
    pending: { label: 'در انتظار', variant: 'warning' },
    completed: { label: 'تکمیل شده', variant: 'success' },
    failed: { label: 'ناموفق', variant: 'danger' },
    reversed: { label: 'برگشت‌خورده', variant: 'default' },
};

function StatusBadge({ status, map }) {
    const config = map[status] || { label: status, variant: 'default' };
    return <Badge variant={config.variant}>{config.label}</Badge>;
}

function QuickLink({ href, icon: Icon, title, description }) {
    return (
        <Link
            href={href}
            className="group flex items-center justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-colors hover:border-sky-200 hover:bg-sky-50/40"
        >
            <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600 group-hover:bg-sky-100 group-hover:text-sky-700">
                    <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                    <p className="font-medium text-gray-900">{title}</p>
                    <p className="text-sm text-gray-500 truncate">{description}</p>
                </div>
            </div>
            <ChevronLeft className="h-4 w-4 shrink-0 text-gray-400 group-hover:text-sky-600" />
        </Link>
    );
}

export default function WalletIndex({
    balance,
    wallet_stats = {},
    topup_stats = {},
    agency,
    recent_transactions = [],
    recent_requests = [],
}) {
    const pendingTopups = topup_stats?.pending || 0;
    const approvedTopups = topup_stats?.approved || 0;

    return (
        <AgencyLayout title="کیف پول آژانس">
            <Head title="کیف پول آژانس" />

            <ListPage>
                <ListPageHeader
                    title="کیف پول آژانس"
                    description={
                        agency?.name
                            ? `مدیریت موجودی و تراکنش‌های مالی — ${agency.name}`
                            : 'مدیریت موجودی، شارژ حساب و پیگیری تراکنش‌ها'
                    }
                    actions={(
                        <PageActionButton
                            href={route('agency.wallet.topup-requests.create-form')}
                            icon={Plus}
                            variant="secondary"
                        >
                            درخواست شارژ
                        </PageActionButton>
                    )}
                />

                {/* Balance overview */}
                <div className="rounded-2xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                    <div className="border-r-4 border-sky-700 p-6 sm:p-8">
                        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                            <div className="space-y-2">
                                <div className="flex items-center gap-2 text-sm font-medium text-gray-500">
                                    <Wallet className="h-4 w-4" />
                                    موجودی قابل استفاده
                                </div>
                                <p className="text-4xl sm:text-5xl font-bold text-gray-900 tabular-nums tracking-tight">
                                    {formatCurrency(balance)}
                                </p>
                                <p className="text-sm text-gray-500">
                                    موجودی لحظه‌ای حساب آژانس برای صدور بلیت
                                </p>
                            </div>

                            <div className="grid grid-cols-2 gap-4 sm:gap-6 text-sm">
                                <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
                                    <p className="text-gray-500 mb-1">درخواست در انتظار</p>
                                    <p className="text-xl font-semibold text-gray-900 tabular-nums">{pendingTopups}</p>
                                </div>
                                <div className="rounded-xl border border-gray-100 bg-gray-50 px-4 py-3">
                                    <p className="text-gray-500 mb-1">شارژ تأییدشده</p>
                                    <p className="text-xl font-semibold text-gray-900 tabular-nums">{approvedTopups}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <StatsGrid>
                    <StatCard
                        title="کل تراکنش‌ها"
                        value={wallet_stats.total_transactions || 0}
                        icon={History}
                        color="sky"
                    />
                    <StatCard
                        title="کل واریزها"
                        value={formatCurrency(wallet_stats.total_credits || 0)}
                        icon={TrendingUp}
                        color="blue"
                    />
                    <StatCard
                        title="کل برداشت‌ها"
                        value={formatCurrency(wallet_stats.total_debits || 0)}
                        icon={TrendingDown}
                        color="gray"
                    />
                    <StatCard
                        title="درخواست‌های باز"
                        value={pendingTopups}
                        icon={Clock}
                        color="indigo"
                    />
                </StatsGrid>

                {/* Quick actions */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <QuickLink
                        href={route('agency.wallet.topup-requests.create-form')}
                        icon={Plus}
                        title="درخواست شارژ"
                        description="ثبت درخواست افزایش موجودی"
                    />
                    <QuickLink
                        href={route('agency.wallet.transactions')}
                        icon={History}
                        title="تراکنش‌ها"
                        description="مشاهده تاریخچه کامل"
                    />
                    <QuickLink
                        href={route('agency.wallet.topup-requests.index')}
                        icon={FileText}
                        title="درخواست‌های شارژ"
                        description="پیگیری وضعیت درخواست‌ها"
                    />
                </div>

                {/* Activity tables */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                    <InfoCard icon={History} title="آخرین تراکنش‌ها">
                        {recent_transactions.length > 0 ? (
                            <div className="space-y-4">
                                <div className="overflow-x-auto rounded-xl border border-gray-200">
                                    <table className="min-w-full text-sm">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-4 py-3 text-right font-semibold text-gray-600">شرح</th>
                                                <th className="px-4 py-3 text-right font-semibold text-gray-600">مبلغ</th>
                                                <th className="px-4 py-3 text-right font-semibold text-gray-600">وضعیت</th>
                                                <th className="px-4 py-3 text-right font-semibold text-gray-600">تاریخ</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {recent_transactions.map((tx) => (
                                                <tr key={tx.id} className="hover:bg-gray-50/80">
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-2">
                                                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
                                                                {tx.type === 'credit' ? (
                                                                    <ArrowUpRight className="h-4 w-4" />
                                                                ) : (
                                                                    <ArrowDownRight className="h-4 w-4" />
                                                                )}
                                                            </span>
                                                            <span className="font-medium text-gray-900 line-clamp-1">
                                                                {tx.description || 'تراکنش کیف پول'}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td dir="rtl" className="px-4 py-3 font-semibold text-gray-900 tabular-nums whitespace-nowrap text-right">
                                                        {tx.type === 'credit' ? '+' : '−'}
                                                        {formatCurrency(tx.amount)}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <StatusBadge status={tx.status} map={TX_STATUS} />
                                                    </td>
                                                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                                                        {formatDateTime(tx.created_at)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="flex justify-end">
                                    <Link
                                        href={route('agency.wallet.transactions')}
                                        className="inline-flex items-center gap-1 text-sm font-medium text-sky-700 hover:text-sky-800"
                                    >
                                        مشاهده همه تراکنش‌ها
                                        <ChevronLeft className="h-4 w-4" />
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <div className="py-12 text-center">
                                <CircleDollarSign className="h-10 w-10 text-gray-300 mx-auto mb-3" />
                                <p className="text-gray-500 text-sm">هنوز تراکنشی ثبت نشده است.</p>
                            </div>
                        )}
                    </InfoCard>

                    <InfoCard icon={FileText} title="آخرین درخواست‌های شارژ">
                        {recent_requests.length > 0 ? (
                            <div className="space-y-4">
                                <div className="overflow-x-auto rounded-xl border border-gray-200">
                                    <table className="min-w-full text-sm">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-4 py-3 text-right font-semibold text-gray-600">شماره</th>
                                                <th className="px-4 py-3 text-right font-semibold text-gray-600">مبلغ</th>
                                                <th className="px-4 py-3 text-right font-semibold text-gray-600">وضعیت</th>
                                                <th className="px-4 py-3 text-right font-semibold text-gray-600">تاریخ</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-gray-100">
                                            {recent_requests.map((request) => (
                                                <tr key={request.id} className="hover:bg-gray-50/80">
                                                    <td className="px-4 py-3">
                                                        <Link
                                                            href={route('agency.wallet.topup-requests.show', request.id)}
                                                            className="font-medium text-sky-700 hover:text-sky-800 hover:underline"
                                                        >
                                                            #{request.id}
                                                        </Link>
                                                    </td>
                                                    <td dir="rtl" className="px-4 py-3 font-semibold text-gray-900 tabular-nums whitespace-nowrap text-right">
                                                        {formatCurrency(request.amount)}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <StatusBadge status={request.status} map={TOPUP_STATUS} />
                                                    </td>
                                                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                                                        {formatDateTime(request.created_at)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                                <div className="flex justify-end">
                                    <Link
                                        href={route('agency.wallet.topup-requests.index')}
                                        className="inline-flex items-center gap-1 text-sm font-medium text-sky-700 hover:text-sky-800"
                                    >
                                        مشاهده همه درخواست‌ها
                                        <ChevronLeft className="h-4 w-4" />
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <div className="py-12 text-center">
                                <CheckCircle2 className="h-10 w-10 text-gray-300 mx-auto mb-3" />
                                <p className="text-gray-500 text-sm mb-4">درخواست شارژی ثبت نشده است.</p>
                                <PageActionButton
                                    href={route('agency.wallet.topup-requests.create-form')}
                                    icon={Plus}
                                    variant="outline"
                                >
                                    ثبت اولین درخواست
                                </PageActionButton>
                            </div>
                        )}
                    </InfoCard>
                </div>
            </ListPage>
        </AgencyLayout>
    );
}

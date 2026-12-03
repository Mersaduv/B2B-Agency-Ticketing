import { useEffect, useState } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    FaPlus,
    FaClock,
    FaCheckCircle,
    FaTimesCircle,
    FaBan,
    FaCreditCard,
    FaMoneyBillWave,
    FaEye,
} from 'react-icons/fa';
import AgencyLayout from '@/Layouts/AgencyLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import PageActionButton from '@/Components/PageActionButton';
import ModernPagination from '@/Components/ModernPagination';
import { Badge } from '@/Components/ui/badge';
import { useAlert, AlertContainer } from '@/Components/Alert';
import { formatAmount, formatDate } from '@/Utils/formatters';
import { asList, paginationLinks, paginationMeta } from '@/Utils/pageList';

const STATUS_FILTERS = [
    { key: 'all', label: 'همه' },
    { key: 'pending', label: 'در انتظار' },
    { key: 'approved', label: 'تأیید شده' },
    { key: 'rejected', label: 'رد شده' },
    { key: 'cancelled', label: 'لغو شده' },
];

const STATUS_BADGE = {
    pending: { label: 'در انتظار', variant: 'warning' },
    approved: { label: 'تأیید شده', variant: 'success' },
    rejected: { label: 'رد شده', variant: 'destructive' },
    cancelled: { label: 'لغو شده', variant: 'secondary' },
    processing: { label: 'در حال بررسی', variant: 'default' },
};

const PRIORITY_BADGE = {
    low: { label: 'کم', variant: 'secondary' },
    normal: { label: 'عادی', variant: 'default' },
    high: { label: 'بالا', variant: 'warning' },
    urgent: { label: 'فوری', variant: 'destructive' },
};

function StatusIcon({ status }) {
    if (status === 'approved') return <FaCheckCircle className="text-gray-600" />;
    if (status === 'rejected') return <FaTimesCircle className="text-gray-600" />;
    if (status === 'cancelled') return <FaBan className="text-gray-500" />;
    return <FaClock className="text-gray-500" />;
}

export default function TopupRequests({ topup_requests, stats = {} }) {
    const { flash } = usePage().props;
    const { alerts, showSuccessModal, showErrorModal, hideAlert } = useAlert();
    const [statusFilter, setStatusFilter] = useState('all');

    useEffect(() => {
        if (flash?.success) {
            showSuccessModal('عملیات موفق', flash.success, { duration: 0 });
        }
        if (flash?.error) {
            showErrorModal('خطا', flash.error, { duration: 0 });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [flash?.success, flash?.error]);

    const requests = asList(topup_requests);
    const filteredRequests = requests.filter(
        (request) => statusFilter === 'all' || request.status === statusFilter
    );

    return (
        <AgencyLayout title="درخواست‌های کریدیت">
            <Head title="درخواست‌های کریدیت" />

            <ListPage>
                <ListPageHeader
                    title="درخواست‌های کریدیت"
                    description="پیگیری درخواست‌های شارژ کیف پول"
                    actions={
                        <PageActionButton href="/agency/wallet/topup-requests/create" icon={FaPlus}>
                            درخواست جدید
                        </PageActionButton>
                    }
                />

                <StatsGrid columns={4}>
                    <StatCard title="کل درخواست‌ها" value={stats.total ?? 0} icon={FaCreditCard} color="gray" />
                    <StatCard title="در انتظار" value={stats.pending ?? 0} icon={FaClock} color="gray" />
                    <StatCard title="تأیید شده" value={stats.approved ?? 0} icon={FaCheckCircle} color="gray" />
                    <StatCard title="مجموع تأیید شده" value={formatAmount(stats.totalAmount || 0)} icon={FaMoneyBillWave} color="gray" />
                </StatsGrid>

                <div className="flex flex-wrap items-center gap-2">
                    {STATUS_FILTERS.map((filter) => {
                        const active = statusFilter === filter.key;
                        const count =
                            filter.key === 'all'
                                ? stats.total ?? 0
                                : stats[filter.key] ?? 0;

                        return (
                            <button
                                key={filter.key}
                                type="button"
                                onClick={() => setStatusFilter(filter.key)}
                                className={`rounded-lg border px-3 py-1.5 text-sm transition-colors ${
                                    active
                                        ? 'border-slate-800 bg-slate-800 text-white'
                                        : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                                }`}
                            >
                                {filter.label} ({count})
                            </button>
                        );
                    })}
                </div>

                <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
                    <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
                        <h2 className="text-sm font-semibold text-gray-900">لیست درخواست‌ها</h2>
                        <span className="text-xs text-gray-500">{filteredRequests.length} مورد</span>
                    </div>

                    {filteredRequests.length > 0 ? (
                        <ul className="divide-y divide-gray-100">
                            {filteredRequests.map((request) => {
                                const status = STATUS_BADGE[request.status] || {
                                    label: request.status,
                                    variant: 'default',
                                };
                                const priority = PRIORITY_BADGE[request.priority];

                                return (
                                    <li key={request.id}>
                                        <Link
                                            href={`/agency/wallet/topup-requests/${request.id}`}
                                            className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-gray-50 transition-colors"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100">
                                                    <StatusIcon status={request.status} />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="font-medium text-gray-900">#{request.id}</span>
                                                        <Badge variant={status.variant}>{status.label}</Badge>
                                                        {request.priority && request.priority !== 'normal' && priority && (
                                                            <Badge variant={priority.variant}>{priority.label}</Badge>
                                                        )}
                                                    </div>
                                                    <p className="mt-0.5 text-xs text-gray-500">
                                                        {formatDate(request.created_at)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 shrink-0">
                                                <span className="text-sm font-semibold text-gray-900 tabular-nums" dir="ltr">
                                                    {formatAmount(request.amount)}
                                                </span>
                                                <FaEye className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    ) : (
                        <div className="px-4 py-14 text-center">
                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-gray-100">
                                <FaCreditCard className="h-6 w-6 text-gray-400" />
                            </div>
                            <h3 className="text-base font-medium text-gray-900">درخواستی یافت نشد</h3>
                            <p className="mt-1 text-sm text-gray-500">برای شارژ کیف پول یک درخواست جدید ثبت کنید.</p>
                            <div className="mt-5">
                                <PageActionButton href="/agency/wallet/topup-requests/create" icon={FaPlus}>
                                    ایجاد درخواست جدید
                                </PageActionButton>
                            </div>
                        </div>
                    )}
                </div>

                <ModernPagination
                    links={paginationLinks(topup_requests)}
                    meta={paginationMeta(topup_requests)}
                />
            </ListPage>

            <AlertContainer alerts={alerts} onClose={hideAlert} />
        </AgencyLayout>
    );
}

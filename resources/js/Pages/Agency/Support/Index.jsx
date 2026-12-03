import { Head, Link, router, useForm } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import PageActionButton from '@/Components/PageActionButton';
import ModernPagination from '@/Components/ModernPagination';
import ReusableModal from '@/Components/ReusableModal';
import FilterSelect from '@/Components/FilterSelect';
import { Badge } from '@/Components/ui/badge';
import { formatDateTime } from '@/Utils/formatters';
import {
    getTicketCategoryLabel,
    getTicketPriorityLabel,
    getTicketStatusLabel,
    TICKET_CATEGORY_LABELS,
    TICKET_PRIORITY_LABELS,
    TICKET_STATUS_LABELS,
} from '@/Utils/supportTicketLabels';
import {
    LifeBuoy,
    Plus,
    MessageSquare,
    Clock,
    CheckCircle2,
    XCircle,
    Eye,
    Inbox,
} from 'lucide-react';
import { useState } from 'react';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';

const statusVariant = {
    open: 'warning',
    in_progress: 'secondary',
    answered: 'success',
    closed: 'default',
};

const priorityVariant = {
    low: 'default',
    normal: 'secondary',
    high: 'danger',
};

export default function SupportIndex({ tickets, stats = {}, filters = {} }) {
    const [showCreateModal, setShowCreateModal] = useState(false);
    const ticketItems = tickets?.data || [];

    const { data, setData, post, processing, errors, reset } = useForm({
        subject: '',
        message: '',
        category: 'general',
        priority: 'normal',
    });

    const applyStatusFilter = (status) => {
        router.get(route('agency.support.index'), {
            status: status || undefined,
        }, { preserveState: true, replace: true });
    };

    const submitTicket = (e) => {
        e.preventDefault();
        post(route('agency.support.store'), {
            onSuccess: () => {
                reset();
                setShowCreateModal(false);
            },
        });
    };

    return (
        <AgencyLayout title="پشتیبانی">
            <Head title="تیکت پشتیبانی" />

            <ListPage>
                <ListPageHeader
                    title="تیکت‌های پشتیبانی"
                    description="درخواست‌های خود را ثبت کنید و وضعیت پاسخ‌گویی را پیگیری نمایید."
                    actions={(
                        <PageActionButton icon={Plus} onClick={() => setShowCreateModal(true)}>
                            تیکت جدید
                        </PageActionButton>
                    )}
                />

                <StatsGrid>
                    <StatCard title="کل تیکت‌ها" value={stats.total || 0} icon={Inbox} color="blue" />
                    <StatCard title="باز" value={stats.open || 0} icon={MessageSquare} color="yellow" />
                    <StatCard title="در حال بررسی" value={stats.in_progress || 0} icon={Clock} color="purple" />
                    <StatCard title="پاسخ‌داده‌شده" value={stats.answered || 0} icon={CheckCircle2} color="green" />
                    <StatCard title="بسته‌شده" value={stats.closed || 0} icon={XCircle} color="gray" />
                </StatsGrid>

                <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
                    <div className="p-4 border-b border-gray-100 flex flex-wrap items-center gap-3">
                        <FilterSelect
                            label="وضعیت"
                            value={filters.status || ''}
                            onChange={(e) => applyStatusFilter(e.target.value)}
                            placeholder="همه وضعیت‌ها"
                            options={Object.entries(TICKET_STATUS_LABELS).map(([value, label]) => ({ value, label }))}
                        />
                    </div>

                    {ticketItems.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 text-sm">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">شماره</th>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">موضوع</th>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">دسته‌بندی</th>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">اولویت</th>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">وضعیت</th>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">آخرین بروزرسانی</th>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">عملیات</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {ticketItems.map((ticket) => (
                                        <tr key={ticket.id} className="hover:bg-gray-50">
                                            <td className="px-4 py-3 font-mono text-xs text-gray-700">{ticket.ticket_number}</td>
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-gray-900">{ticket.subject}</div>
                                                <div className="text-xs text-gray-500 mt-1">{ticket.messages_count || 0} پیام</div>
                                            </td>
                                            <td className="px-4 py-3 text-gray-700">{getTicketCategoryLabel(ticket.category)}</td>
                                            <td className="px-4 py-3">
                                                <Badge variant={priorityVariant[ticket.priority] || 'default'}>
                                                    {getTicketPriorityLabel(ticket.priority)}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge variant={statusVariant[ticket.status] || 'default'}>
                                                    {getTicketStatusLabel(ticket.status)}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                                                {formatDateTime(ticket.updated_at)}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <TableRowActions>
                                                    <RowAction
                                                        href={route('agency.support.show', ticket.id)}
                                                        icon={Eye}
                                                        label="مشاهده"
                                                        variant="primary"
                                                    />
                                                </TableRowActions>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="py-16 text-center">
                            <LifeBuoy className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">هنوز تیکتی ثبت نشده</h3>
                            <p className="text-gray-500 mb-6">برای ارتباط با پشتیبانی، اولین تیکت خود را ایجاد کنید.</p>
                            <PageActionButton icon={Plus} onClick={() => setShowCreateModal(true)}>
                                ثبت تیکت جدید
                            </PageActionButton>
                        </div>
                    )}

                    <ModernPagination links={tickets?.links} meta={tickets} />
                </div>
            </ListPage>

            <ReusableModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                title="ثبت تیکت جدید"
                size="lg"
            >
                <form onSubmit={submitTicket} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">موضوع</label>
                        <input
                            type="text"
                            value={data.subject}
                            onChange={(e) => setData('subject', e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                            placeholder="موضوع درخواست را وارد کنید"
                        />
                        {errors.subject && <p className="text-sm text-red-600 mt-1">{errors.subject}</p>}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">دسته‌بندی</label>
                            <select
                                value={data.category}
                                onChange={(e) => setData('category', e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2"
                            >
                                {Object.entries(TICKET_CATEGORY_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">اولویت</label>
                            <select
                                value={data.priority}
                                onChange={(e) => setData('priority', e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2"
                            >
                                {Object.entries(TICKET_PRIORITY_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">شرح درخواست</label>
                        <textarea
                            rows={5}
                            value={data.message}
                            onChange={(e) => setData('message', e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                            placeholder="جزئیات مشکل یا درخواست خود را بنویسید..."
                        />
                        {errors.message && <p className="text-sm text-red-600 mt-1">{errors.message}</p>}
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => setShowCreateModal(false)}
                            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
                        >
                            انصراف
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="px-4 py-2 rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-60"
                        >
                            {processing ? 'در حال ارسال...' : 'ثبت تیکت'}
                        </button>
                    </div>
                </form>
            </ReusableModal>
        </AgencyLayout>
    );
}

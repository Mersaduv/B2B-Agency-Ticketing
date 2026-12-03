import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import ModernPagination from '@/Components/ModernPagination';
import FilterSelect from '@/Components/FilterSelect';
import { Badge } from '@/Components/ui/badge';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import { formatDateTime } from '@/Utils/formatters';
import {
    getTicketCategoryLabel,
    getTicketPanelLabel,
    getTicketPriorityLabel,
    getTicketStatusLabel,
    TICKET_PANEL_LABELS,
    TICKET_PRIORITY_LABELS,
    TICKET_STATUS_LABELS,
} from '@/Utils/supportTicketLabels';
import {
    LifeBuoy,
    MessageSquare,
    Clock,
    CheckCircle2,
    XCircle,
    Eye,
    Inbox,
    Search,
} from 'lucide-react';
import { useState } from 'react';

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

export default function AdminSupportIndex({ tickets, stats = {}, filters = {} }) {
    const [search, setSearch] = useState(filters.search || '');
    const ticketItems = tickets?.data || [];

    const applyFilters = (patch = {}) => {
        router.get(route('admin.support.index'), {
            status: filters.status || undefined,
            panel: filters.panel || undefined,
            priority: filters.priority || undefined,
            search: search || undefined,
            ...patch,
        }, { preserveState: true, replace: true });
    };

    return (
        <AdminLayout title="تیکت‌های پشتیبانی">
            <Head title="تیکت‌های پشتیبانی" />

            <ListPage>
                <ListPageHeader
                    title="تیکت‌های پشتیبانی"
                    description="بررسی، پاسخ‌گویی و مدیریت درخواست‌های آژانس‌ها و اپراتورها"
                />

                <StatsGrid>
                    <StatCard title="کل تیکت‌ها" value={stats.total || 0} icon={Inbox} color="blue" />
                    <StatCard title="باز" value={stats.open || 0} icon={MessageSquare} color="yellow" />
                    <StatCard title="در حال بررسی" value={stats.in_progress || 0} icon={Clock} color="purple" />
                    <StatCard title="پاسخ‌داده‌شده" value={stats.answered || 0} icon={CheckCircle2} color="green" />
                    <StatCard title="بسته‌شده" value={stats.closed || 0} icon={XCircle} color="gray" />
                </StatsGrid>

                <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
                    <div className="p-4 border-b border-gray-100 flex flex-wrap items-end gap-3">
                        <div className="flex-1 min-w-[220px]">
                            <label className="block text-sm font-medium text-gray-700 mb-1">جستجو</label>
                            <div className="relative">
                                <Search className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && applyFilters({ search })}
                                    placeholder="شماره تیکت، موضوع یا کاربر..."
                                    className="w-full rounded-lg border border-gray-300 pr-10 pl-3 py-2"
                                />
                            </div>
                        </div>
                        <FilterSelect
                            label="وضعیت"
                            value={filters.status || ''}
                            onChange={(e) => applyFilters({ status: e.target.value || undefined })}
                            placeholder="همه"
                            options={Object.entries(TICKET_STATUS_LABELS).map(([value, label]) => ({ value, label }))}
                        />
                        <FilterSelect
                            label="پنل"
                            value={filters.panel || ''}
                            onChange={(e) => applyFilters({ panel: e.target.value || undefined })}
                            placeholder="همه"
                            options={Object.entries(TICKET_PANEL_LABELS).map(([value, label]) => ({ value, label }))}
                        />
                        <FilterSelect
                            label="اولویت"
                            value={filters.priority || ''}
                            onChange={(e) => applyFilters({ priority: e.target.value || undefined })}
                            placeholder="همه"
                            options={Object.entries(TICKET_PRIORITY_LABELS).map(([value, label]) => ({ value, label }))}
                        />
                        <button
                            type="button"
                            onClick={() => applyFilters({ search })}
                            className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
                        >
                            اعمال
                        </button>
                    </div>

                    {ticketItems.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 text-sm">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">شماره</th>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">موضوع</th>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">کاربر</th>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">پنل</th>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">اولویت</th>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">وضعیت</th>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">بروزرسانی</th>
                                        <th className="px-4 py-3 text-right font-semibold text-gray-600">عملیات</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {ticketItems.map((ticket) => (
                                        <tr key={ticket.id} className="hover:bg-gray-50">
                                            <td className="px-4 py-3 font-mono text-xs">{ticket.ticket_number}</td>
                                            <td className="px-4 py-3">
                                                <div className="font-medium text-gray-900">{ticket.subject}</div>
                                                <div className="text-xs text-gray-500 mt-1">
                                                    {getTicketCategoryLabel(ticket.category)} · {ticket.messages_count || 0} پیام
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="font-medium">{ticket.user?.fullname || '—'}</div>
                                                <div className="text-xs text-gray-500">{ticket.user?.agency?.name || ticket.user?.email}</div>
                                            </td>
                                            <td className="px-4 py-3">{getTicketPanelLabel(ticket.panel)}</td>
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
                                            <td className="px-4 py-3 whitespace-nowrap text-gray-600">
                                                {formatDateTime(ticket.updated_at)}
                                            </td>
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <TableRowActions>
                                                    <RowAction
                                                        href={route('admin.support.show', ticket.id)}
                                                        icon={Eye}
                                                        label="بررسی"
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
                            <p className="text-gray-500">تیکتی با این فیلترها یافت نشد.</p>
                        </div>
                    )}

                    <ModernPagination links={tickets?.links} meta={tickets} />
                </div>
            </ListPage>
        </AdminLayout>
    );
}

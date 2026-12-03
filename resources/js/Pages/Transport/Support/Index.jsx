import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import PageActionButton from '@/Components/PageActionButton';
import ModernPagination from '@/Components/ModernPagination';
import ReusableModal from '@/Components/ReusableModal';
import FilterSelect from '@/Components/FilterSelect';
import { Badge } from '@/Components/ui/badge';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import { formatDateTime } from '@/Utils/formatters';
import {
    getTicketCategoryLabel,
    getTicketPriorityLabel,
    getTicketStatusLabel,
    TICKET_CATEGORY_LABELS,
    TICKET_PRIORITY_LABELS,
} from '@/Utils/supportTicketLabels';
import { Plus, MessageSquare, Clock, CheckCircle2, XCircle, Inbox, Eye } from 'lucide-react';
import { asList, paginationLinks, paginationMeta } from '@/Utils/pageList';

export default function SupportIndex({ tickets, stats = {}, filters = {}, agencies = [] }) {
    const [showCreateModal, setShowCreateModal] = useState(false);
    const items = asList(tickets);
    const agencyItems = asList(agencies);

    const { data, setData, post, processing, errors, reset } = useForm({
        subject: '',
        message: '',
        category: 'booking',
        priority: 'normal',
        agency_id: '',
        booking_id: '',
    });

    const submitTicket = (e) => {
        e.preventDefault();
        post(route('transport.support.store'), {
            onSuccess: () => {
                reset();
                setShowCreateModal(false);
            },
        });
    };

    return (
        <TransportOperatorLayout title="تیکت‌ها">
            <Head title="تیکت‌ها و اختلافات" />
            <ListPage>
                <ListPageHeader
                    title="CRM پشتیبانی / اختلافات"
                    description="اختلاف با آژانس، بلیت، تسویه و موجودی را اینجا پیگیری کنید"
                    actions={(
                        <PageActionButton icon={Plus} onClick={() => setShowCreateModal(true)}>
                            تیکت جدید
                        </PageActionButton>
                    )}
                />

                <StatsGrid>
                    <StatCard title="کل" value={stats.total || 0} icon={Inbox} color="blue" />
                    <StatCard title="باز" value={stats.open || 0} icon={MessageSquare} color="yellow" />
                    <StatCard title="در حال بررسی" value={stats.in_progress || 0} icon={Clock} color="purple" />
                    <StatCard title="پاسخ‌داده‌شده" value={stats.answered || 0} icon={CheckCircle2} color="green" />
                    <StatCard title="بسته" value={stats.closed || 0} icon={XCircle} color="gray" />
                </StatsGrid>

                <div className="bg-white rounded-xl border p-4">
                    <FilterSelect
                        label="وضعیت"
                        value={filters.status || ''}
                        onChange={(e) => router.get(route('transport.support.index'), { status: e.target.value || undefined }, { preserveState: true, replace: true })}
                        options={[
                            { value: 'open', label: 'باز' },
                            { value: 'in_progress', label: 'در حال بررسی' },
                            { value: 'answered', label: 'پاسخ‌داده‌شده' },
                            { value: 'closed', label: 'بسته' },
                        ]}
                    />
                </div>

                <div className="rounded-2xl border bg-white overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                {['شماره', 'موضوع', 'آژانس', 'دسته', 'اولویت', 'وضعیت', 'به‌روزرسانی', ''].map((h) => (
                                    <th key={h || 'x'} className="p-3 text-right">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {items.map((t) => (
                                <tr key={t.id} className="border-t">
                                    <td className="p-3 font-mono text-xs">{t.ticket_number}</td>
                                    <td className="p-3 font-medium">{t.subject}</td>
                                    <td className="p-3">{t.agency?.name || '—'}</td>
                                    <td className="p-3">{getTicketCategoryLabel(t.category)}</td>
                                    <td className="p-3">{getTicketPriorityLabel(t.priority)}</td>
                                    <td className="p-3"><Badge>{getTicketStatusLabel(t.status)}</Badge></td>
                                    <td className="p-3 text-xs text-gray-500">{formatDateTime(t.updated_at)}</td>
                                    <td className="p-3 whitespace-nowrap">
                                        <TableRowActions>
                                            <RowAction
                                                href={route('transport.support.show', t.id)}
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
                    {items.length === 0 && <p className="p-8 text-center text-gray-500">تیکتی نیست.</p>}
                </div>
                <ModernPagination links={paginationLinks(tickets)} meta={paginationMeta(tickets)} />
            </ListPage>

            <ReusableModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                title="تیکت جدید"
            >
                <form onSubmit={submitTicket} className="space-y-4">
                    <div>
                        <label className="text-sm">موضوع</label>
                        <input className="w-full rounded-lg border-gray-300" value={data.subject} onChange={(e) => setData('subject', e.target.value)} required />
                        {errors.subject && <p className="text-xs text-red-600">{errors.subject}</p>}
                    </div>
                    <div>
                        <label className="text-sm">پیام</label>
                        <textarea className="w-full rounded-lg border-gray-300 min-h-[120px]" value={data.message} onChange={(e) => setData('message', e.target.value)} required />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-sm">دسته</label>
                            <select className="w-full rounded-lg border-gray-300" value={data.category} onChange={(e) => setData('category', e.target.value)}>
                                {Object.entries(TICKET_CATEGORY_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm">اولویت</label>
                            <select className="w-full rounded-lg border-gray-300" value={data.priority} onChange={(e) => setData('priority', e.target.value)}>
                                {Object.entries(TICKET_PRIORITY_LABELS).map(([value, label]) => (
                                    <option key={value} value={value}>{label}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-sm">آژانس</label>
                            <select className="w-full rounded-lg border-gray-300" value={data.agency_id} onChange={(e) => setData('agency_id', e.target.value)}>
                                <option value="">—</option>
                                {agencyItems.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="text-sm">شناسه بلیت</label>
                            <input className="w-full rounded-lg border-gray-300" value={data.booking_id} onChange={(e) => setData('booking_id', e.target.value)} placeholder="اختیاری" />
                        </div>
                    </div>
                    <button type="submit" disabled={processing} className="w-full py-2.5 rounded-xl bg-sky-700 text-white font-semibold">
                        ثبت تیکت
                    </button>
                </form>
            </ReusableModal>
        </TransportOperatorLayout>
    );
}

import { Head, useForm, usePage } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import ListPage from '@/Components/ListPage';
import BackButton from '@/Components/BackButton';
import InfoCard from '@/Components/InfoCard';
import PageActionButton from '@/Components/PageActionButton';
import { Badge } from '@/Components/ui/badge';
import { formatDateTime } from '@/Utils/formatters';
import {
    getTicketCategoryLabel,
    getTicketPanelLabel,
    getTicketPriorityLabel,
    getTicketStatusLabel,
    TICKET_STATUS_LABELS,
} from '@/Utils/supportTicketLabels';
import {
    LifeBuoy,
    MessageSquare,
    Send,
    User,
    Building2,
    Shield,
    Settings,
} from 'lucide-react';

const statusVariant = {
    open: 'warning',
    in_progress: 'secondary',
    answered: 'success',
    closed: 'default',
};

export default function AdminSupportShow({ ticket }) {
    const { flash } = usePage().props;
    const isClosed = ticket.status === 'closed';

    const replyForm = useForm({
        message: '',
        status: ticket.status === 'open' ? 'answered' : ticket.status,
    });

    const statusForm = useForm({
        status: ticket.status,
    });

    const submitReply = (e) => {
        e.preventDefault();
        replyForm.post(route('admin.support.reply', ticket.id), {
            onSuccess: () => replyForm.setData('message', ''),
        });
    };

    const updateStatus = () => {
        statusForm.patch(route('admin.support.update-status', ticket.id));
    };

    return (
        <AdminLayout title={`تیکت ${ticket.ticket_number}`}>
            <Head title={`تیکت ${ticket.ticket_number}`} />

            <ListPage>
                <div className="flex items-center gap-3 mb-2">
                    <BackButton href={route('admin.support.index')} />
                    <div className="flex-1">
                        <h1 className="text-2xl font-bold text-gray-900">{ticket.subject}</h1>
                        <p className="text-sm text-gray-500 mt-1 font-mono">{ticket.ticket_number}</p>
                    </div>
                    <Badge variant={statusVariant[ticket.status] || 'default'} className="text-sm px-3 py-1">
                        {getTicketStatusLabel(ticket.status)}
                    </Badge>
                </div>

                {(flash?.success || flash?.error) && (
                    <div className={`rounded-xl px-4 py-3 text-sm ${flash.error ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
                        {flash.success || flash.error}
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        <InfoCard icon={MessageSquare} title="گفتگو">
                            <div className="space-y-4">
                                {(ticket.messages || []).map((message) => (
                                    <div
                                        key={message.id}
                                        className={`rounded-xl border p-4 ${
                                            message.is_staff
                                                ? 'bg-blue-50 border-blue-100'
                                                : 'bg-gray-50 border-gray-100'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-3 mb-2">
                                            <div className="flex items-center gap-2 text-sm font-medium text-gray-800">
                                                {message.is_staff ? (
                                                    <>
                                                        <Shield className="w-4 h-4 text-blue-600" />
                                                        {message.user?.fullname || 'پشتیبانی'}
                                                    </>
                                                ) : (
                                                    <>
                                                        <User className="w-4 h-4 text-gray-500" />
                                                        {message.user?.fullname || ticket.user?.fullname || 'کاربر'}
                                                    </>
                                                )}
                                            </div>
                                            <span className="text-xs text-gray-500">{formatDateTime(message.created_at)}</span>
                                        </div>
                                        <p className="text-sm text-gray-700 whitespace-pre-wrap leading-7">{message.body}</p>
                                    </div>
                                ))}
                            </div>

                            {!isClosed ? (
                                <form onSubmit={submitReply} className="mt-6 space-y-4 border-t border-gray-100 pt-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">پاسخ پشتیبانی</label>
                                        <textarea
                                            rows={4}
                                            value={replyForm.data.message}
                                            onChange={(e) => replyForm.setData('message', e.target.value)}
                                            className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-blue-500"
                                            placeholder="پاسخ خود را برای کاربر بنویسید..."
                                        />
                                        {replyForm.errors.message && (
                                            <p className="text-sm text-red-600 mt-1">{replyForm.errors.message}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">وضعیت پس از پاسخ</label>
                                        <select
                                            value={replyForm.data.status}
                                            onChange={(e) => replyForm.setData('status', e.target.value)}
                                            className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                        >
                                            {Object.entries(TICKET_STATUS_LABELS).map(([value, label]) => (
                                                <option key={value} value={value}>{label}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="flex justify-end">
                                        <PageActionButton type="submit" icon={Send} disabled={replyForm.processing}>
                                            {replyForm.processing ? 'در حال ارسال...' : 'ثبت پاسخ'}
                                        </PageActionButton>
                                    </div>
                                </form>
                            ) : (
                                <div className="mt-6 rounded-xl bg-gray-50 border border-gray-200 p-4 text-sm text-gray-600">
                                    این تیکت بسته شده است.
                                </div>
                            )}
                        </InfoCard>
                    </div>

                    <div className="space-y-6">
                        <InfoCard icon={User} title="اطلاعات کاربر">
                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">نام</span>
                                    <span className="font-medium">{ticket.user?.fullname || '—'}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">نام کاربری</span>
                                    <span className="font-medium">{ticket.user?.username || '—'}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">ایمیل</span>
                                    <span className="font-medium break-all">{ticket.user?.email || '—'}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">تلفن</span>
                                    <span className="font-medium">{ticket.user?.phone_number || '—'}</span>
                                </div>
                            </div>
                        </InfoCard>

                        <InfoCard icon={Building2} title="سازمان">
                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">پنل</span>
                                    <span className="font-medium">{getTicketPanelLabel(ticket.panel)}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">آژانس / شرکت</span>
                                    <span className="font-medium">
                                        {ticket.user?.agency?.name || ticket.user?.company?.name || '—'}
                                    </span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">شهر</span>
                                    <span className="font-medium">
                                        {ticket.user?.agency?.city || ticket.user?.company?.city || '—'}
                                    </span>
                                </div>
                            </div>
                        </InfoCard>

                        <InfoCard icon={LifeBuoy} title="جزئیات تیکت">
                            <div className="space-y-3 text-sm">
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">دسته‌بندی</span>
                                    <span className="font-medium">{getTicketCategoryLabel(ticket.category)}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">اولویت</span>
                                    <span className="font-medium">{getTicketPriorityLabel(ticket.priority)}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">ثبت</span>
                                    <span className="font-medium">{formatDateTime(ticket.created_at)}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">آخرین بروزرسانی</span>
                                    <span className="font-medium">{formatDateTime(ticket.updated_at)}</span>
                                </div>
                            </div>
                        </InfoCard>

                        <InfoCard icon={Settings} title="تغییر وضعیت">
                            <div className="space-y-3">
                                <select
                                    value={statusForm.data.status}
                                    onChange={(e) => statusForm.setData('status', e.target.value)}
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2"
                                >
                                    {Object.entries(TICKET_STATUS_LABELS).map(([value, label]) => (
                                        <option key={value} value={value}>{label}</option>
                                    ))}
                                </select>
                                <PageActionButton
                                    onClick={updateStatus}
                                    disabled={statusForm.processing}
                                    className="w-full"
                                >
                                    به‌روزرسانی وضعیت
                                </PageActionButton>
                            </div>
                        </InfoCard>
                    </div>
                </div>
            </ListPage>
        </AdminLayout>
    );
}

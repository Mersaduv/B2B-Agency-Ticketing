import { Head, useForm, usePage } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import ListPage from '@/Components/ListPage';
import BackButton from '@/Components/BackButton';
import InfoCard from '@/Components/InfoCard';
import PageActionButton from '@/Components/PageActionButton';
import { Badge } from '@/Components/ui/badge';
import { formatDateTime } from '@/Utils/formatters';
import {
    getTicketCategoryLabel,
    getTicketPriorityLabel,
    getTicketStatusLabel,
} from '@/Utils/supportTicketLabels';
import {
    LifeBuoy,
    MessageSquare,
    Send,
    XCircle,
    User,
    Shield,
} from 'lucide-react';

const statusVariant = {
    open: 'warning',
    in_progress: 'secondary',
    answered: 'success',
    closed: 'default',
};

export default function SupportShow({ ticket }) {
    const { flash } = usePage().props;
    const isClosed = ticket.status === 'closed';

    const replyForm = useForm({ message: '' });
    const closeForm = useForm({});

    const submitReply = (e) => {
        e.preventDefault();
        replyForm.post(route('agency.support.reply', ticket.id), {
            onSuccess: () => replyForm.reset(),
        });
    };

    const closeTicket = () => {
        if (!window.confirm('آیا از بستن این تیکت اطمینان دارید؟')) return;
        closeForm.post(route('agency.support.close', ticket.id));
    };

    return (
        <AgencyLayout title={`تیکت ${ticket.ticket_number}`}>
            <Head title={`تیکت ${ticket.ticket_number}`} />

            <ListPage>
                <div className="flex items-center gap-3 mb-2">
                    <BackButton href={route('agency.support.index')} />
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
                                                ? 'bg-sky-50 border-sky-100'
                                                : 'bg-gray-50 border-gray-100'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-3 mb-2">
                                            <div className="flex items-center gap-2 text-sm font-medium text-gray-800">
                                                {message.is_staff ? (
                                                    <>
                                                        <Shield className="w-4 h-4 text-sky-600" />
                                                        پشتیبانی
                                                    </>
                                                ) : (
                                                    <>
                                                        <User className="w-4 h-4 text-gray-500" />
                                                        {message.user?.fullname || 'شما'}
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
                                <form onSubmit={submitReply} className="mt-6 space-y-3 border-t border-gray-100 pt-6">
                                    <label className="block text-sm font-medium text-gray-700">پاسخ شما</label>
                                    <textarea
                                        rows={4}
                                        value={replyForm.data.message}
                                        onChange={(e) => replyForm.setData('message', e.target.value)}
                                        className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-sky-500"
                                        placeholder="پیام خود را بنویسید..."
                                    />
                                    {replyForm.errors.message && (
                                        <p className="text-sm text-red-600">{replyForm.errors.message}</p>
                                    )}
                                    <div className="flex justify-end">
                                        <PageActionButton
                                            type="submit"
                                            icon={Send}
                                            disabled={replyForm.processing}
                                        >
                                            {replyForm.processing ? 'در حال ارسال...' : 'ارسال پیام'}
                                        </PageActionButton>
                                    </div>
                                </form>
                            ) : (
                                <div className="mt-6 rounded-xl bg-gray-50 border border-gray-200 p-4 text-sm text-gray-600">
                                    این تیکت بسته شده است. برای پیگیری جدید، تیکت تازه ثبت کنید.
                                </div>
                            )}
                        </InfoCard>
                    </div>

                    <div className="space-y-6">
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
                                    <span className="text-gray-500">تاریخ ثبت</span>
                                    <span className="font-medium">{formatDateTime(ticket.created_at)}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">آخرین بروزرسانی</span>
                                    <span className="font-medium">{formatDateTime(ticket.updated_at)}</span>
                                </div>
                                {ticket.closed_at && (
                                    <div className="flex justify-between gap-3">
                                        <span className="text-gray-500">تاریخ بسته‌شدن</span>
                                        <span className="font-medium">{formatDateTime(ticket.closed_at)}</span>
                                    </div>
                                )}
                            </div>
                        </InfoCard>

                        {!isClosed && (
                            <PageActionButton
                                variant="outline"
                                icon={XCircle}
                                onClick={closeTicket}
                                disabled={closeForm.processing}
                                className="w-full border-red-200 text-red-600 hover:bg-red-50"
                            >
                                بستن تیکت
                            </PageActionButton>
                        )}
                    </div>
                </div>
            </ListPage>
        </AgencyLayout>
    );
}

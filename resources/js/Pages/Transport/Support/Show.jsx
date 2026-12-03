import { Head, Link, useForm, usePage } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import InfoCard from '@/Components/InfoCard';
import { Badge } from '@/Components/ui/badge';
import { formatDateTime } from '@/Utils/formatters';
import {
    getTicketCategoryLabel,
    getTicketPriorityLabel,
    getTicketStatusLabel,
} from '@/Utils/supportTicketLabels';
import { MessageSquare, User, Shield } from 'lucide-react';

export default function SupportShow({ ticket }) {
    const { flash } = usePage().props;
    const isClosed = ticket.status === 'closed';
    const replyForm = useForm({ message: '' });

    const submitReply = (e) => {
        e.preventDefault();
        replyForm.post(route('transport.support.reply', ticket.id), {
            onSuccess: () => replyForm.reset(),
        });
    };

    return (
        <TransportOperatorLayout title={`تیکت ${ticket.ticket_number}`}>
            <Head title={`تیکت ${ticket.ticket_number}`} />
            <ListPage>
                <div className="flex items-center justify-between gap-3 mb-4">
                    <div>
                        <Link href={route('transport.support.index')} className="text-sm text-sky-700 hover:underline">بازگشت</Link>
                        <h1 className="text-2xl font-bold text-gray-900 mt-1">{ticket.subject}</h1>
                        <p className="text-sm text-gray-500 font-mono">{ticket.ticket_number}</p>
                    </div>
                    <Badge>{getTicketStatusLabel(ticket.status)}</Badge>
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
                                        className={`rounded-xl border p-4 ${message.is_staff ? 'bg-sky-50 border-sky-100' : 'bg-gray-50 border-gray-100'}`}
                                    >
                                        <div className="flex items-center justify-between gap-3 mb-2">
                                            <div className="flex items-center gap-2 text-sm font-medium">
                                                {message.is_staff ? <Shield className="w-4 h-4 text-sky-600" /> : <User className="w-4 h-4" />}
                                                {message.is_staff ? 'پشتیبانی ادمین' : (message.user?.name || 'شما')}
                                            </div>
                                            <span className="text-xs text-gray-500">{formatDateTime(message.created_at)}</span>
                                        </div>
                                        <p className="text-sm text-gray-700 whitespace-pre-wrap leading-7">{message.body}</p>
                                    </div>
                                ))}
                            </div>
                        </InfoCard>

                        {!isClosed && (
                            <form onSubmit={submitReply} className="rounded-2xl border bg-white p-4 space-y-3">
                                <textarea
                                    className="w-full rounded-lg border-gray-300 min-h-[110px]"
                                    value={replyForm.data.message}
                                    onChange={(e) => replyForm.setData('message', e.target.value)}
                                    placeholder="پاسخ خود را بنویسید..."
                                    required
                                />
                                <button type="submit" disabled={replyForm.processing} className="px-5 py-2.5 rounded-xl bg-sky-700 text-white font-semibold">
                                    ارسال
                                </button>
                            </form>
                        )}
                    </div>

                    <InfoCard title="جزئیات">
                        <dl className="space-y-2 text-sm">
                            <div className="flex justify-between gap-3"><dt className="text-gray-500">دسته</dt><dd>{getTicketCategoryLabel(ticket.category)}</dd></div>
                            <div className="flex justify-between gap-3"><dt className="text-gray-500">اولویت</dt><dd>{getTicketPriorityLabel(ticket.priority)}</dd></div>
                            <div className="flex justify-between gap-3"><dt className="text-gray-500">آژانس</dt><dd>{ticket.agency?.name || '—'}</dd></div>
                            <div className="flex justify-between gap-3">
                                <dt className="text-gray-500">بلیت</dt>
                                <dd>
                                    {ticket.booking_id ? (
                                        <Link href={route('transport.bookings.show', ticket.booking_id)} className="text-sky-700">
                                            {ticket.booking?.pnr_code || `#${ticket.booking_id}`}
                                        </Link>
                                    ) : '—'}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-3"><dt className="text-gray-500">ایجاد</dt><dd>{formatDateTime(ticket.created_at)}</dd></div>
                        </dl>
                    </InfoCard>
                </div>
            </ListPage>
        </TransportOperatorLayout>
    );
}

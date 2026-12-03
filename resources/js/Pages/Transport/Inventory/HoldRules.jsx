import { Head, router, useForm } from '@inertiajs/react';
import { useEffect } from 'react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import ModernPagination from '@/Components/ModernPagination';
import { formatDate, formatDateTime, formatNumber } from '@/Utils/formatters';
import { FaLock, FaTicketAlt, FaClock } from 'react-icons/fa';
import { asList, paginationLinks, paginationMeta } from '@/Utils/pageList';

export default function HoldRules({
    minutes = 15,
    active_holds = 0,
    holds = { data: [] },
    stats = {},
}) {
    const holdItems = asList(holds);
    const form = useForm({
        default_hold_minutes: minutes,
    });

    useEffect(() => {
        const timer = setInterval(() => {
            router.reload({
                only: ['holds', 'stats', 'active_holds'],
                preserveScroll: true,
                preserveState: true,
            });
        }, 10000);

        return () => clearInterval(timer);
    }, []);

    const submit = (e) => {
        e.preventDefault();
        form.put(route('transport.inventory.hold-rules.update'));
    };

    return (
        <TransportOperatorLayout title="قفل موقت صندلی">
            <Head title="قوانین قفل موقت" />
            <ListPage>
                <ListPageHeader
                    title="کنترل موجودی — قفل موقت"
                    description="لیست زنده صندلی‌های قفل موقت و رزرو در انتظار پرداخت، به‌همراه تنظیم مدت نگهداری."
                />

                <StatsGrid columns={3}>
                    <StatCard title="قفل موقت فعال" value={formatNumber(stats.active_holds ?? active_holds)} icon={FaLock} color="amber" />
                    <StatCard title="رزرو در انتظار پرداخت" value={formatNumber(stats.pending_reservations || 0)} icon={FaTicketAlt} color="blue" />
                    <StatCard title="قفل منقضی‌شده" value={formatNumber(stats.expired_holds || 0)} icon={FaClock} color="red" />
                </StatsGrid>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <form onSubmit={submit} className="rounded-2xl border bg-white p-6 space-y-4 lg:col-span-1">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">مدت قفل موقت (دقیقه)</label>
                            <input
                                type="number"
                                min="5"
                                max="30"
                                value={form.data.default_hold_minutes}
                                onChange={(e) => form.setData('default_hold_minutes', e.target.value)}
                                className="w-40 rounded-lg border-gray-300"
                            />
                            <p className="mt-2 text-xs text-gray-500">بین ۵ تا ۳۰ دقیقه. پس از انقضا، کرون صندلی را آزاد می‌کند.</p>
                        </div>
                        <button type="submit" disabled={form.processing} className="px-5 py-2.5 rounded-xl bg-sky-700 text-white font-semibold">
                            ذخیره تنظیمات
                        </button>
                        <ul className="text-sm text-gray-600 list-disc pr-5 space-y-1 pt-2 border-t">
                            <li>صندلی free → hold (موقت، قبل از صدور)</li>
                            <li>صدور بلیت → booked (Pending پرداخت)</li>
                            <li>تأیید کیف پول → paid</li>
                        </ul>
                    </form>

                    <div className="rounded-2xl border bg-white overflow-hidden lg:col-span-2">
                        <div className="px-4 py-3 border-b bg-gray-50 flex items-center justify-between">
                            <h3 className="font-semibold text-gray-900">لیست زنده قفل و رزرو</h3>
                            <span className="text-xs text-gray-500">به‌روزرسانی خودکار هر ۱۰ ثانیه</span>
                        </div>
                        <div className="overflow-x-auto max-h-[32rem]">
                            <table className="w-full text-sm">
                                <thead className="bg-white sticky top-0">
                                    <tr className="border-b">
                                        {['نوع', 'صندلی', 'مسیر', 'حرکت', 'آژانس', 'مسافر/PNR', 'انقضا'].map((h) => (
                                            <th key={h} className="p-3 text-right font-semibold text-gray-700 whitespace-nowrap">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {holdItems.map((row) => (
                                        <tr key={`${row.lock_type}-${row.id}`} className={row.is_expired ? 'bg-red-50/60' : ''}>
                                            <td className="p-3 whitespace-nowrap">
                                                <span className={`inline-flex px-2 py-0.5 rounded-lg text-xs font-medium ${
                                                    row.lock_type === 'hold'
                                                        ? 'bg-amber-100 text-amber-800'
                                                        : 'bg-sky-100 text-sky-800'
                                                }`}>
                                                    {row.lock_label}
                                                </span>
                                            </td>
                                            <td className="p-3 font-medium tabular-nums">{row.seat_no}</td>
                                            <td className="p-3 whitespace-nowrap">
                                                {(row.route?.origin || '—')} ← {(row.route?.destination || '—')}
                                            </td>
                                            <td className="p-3 whitespace-nowrap">
                                                {formatDate(row.departure_date)}
                                                {row.departure_time ? ` ${String(row.departure_time).slice(0, 5)}` : ''}
                                            </td>
                                            <td className="p-3">{row.agency || '—'}</td>
                                            <td className="p-3">
                                                <div>{row.passenger || '—'}</div>
                                                {row.pnr && <div className="text-xs text-gray-500">{row.pnr}</div>}
                                            </td>
                                            <td className="p-3 whitespace-nowrap">
                                                {row.lock_type === 'hold'
                                                    ? (row.hold_expires_at ? formatDateTime(row.hold_expires_at) : '—')
                                                    : 'تا تأیید/انقضای بلیت'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {holdItems.length === 0 && (
                                <p className="p-8 text-center text-gray-500">در حال حاضر قفل موقت یا رزرو معلقی وجود ندارد.</p>
                            )}
                        </div>
                        <ModernPagination links={paginationLinks(holds)} meta={paginationMeta(holds)} />
                    </div>
                </div>
            </ListPage>
        </TransportOperatorLayout>
    );
}

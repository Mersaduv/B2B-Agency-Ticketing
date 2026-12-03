import { Head, Link, router } from '@inertiajs/react';
import { useState } from 'react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import { formatCurrency, formatDateTime, formatNumber } from '@/Utils/formatters';
import ModernPagination from '@/Components/ModernPagination';
import JalaliDateInput from '@/Components/JalaliDateInput';
import { asList, paginationLinks, paginationMeta } from '@/Utils/pageList';

export default function AgencyShow({ agency, stats = {}, recentBookings = { data: [] }, tickets = [], filters = {} }) {
    const bookingItems = asList(recentBookings);
    const ticketItems = asList(tickets);
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');

    const apply = () => {
        router.get(route('transport.crm.agencies.show', agency.id), {
            date_from: dateFrom || undefined,
            date_to: dateTo || undefined,
        }, { preserveState: true, replace: true });
    };

    return (
        <TransportOperatorLayout title={agency.name}>
            <Head title={agency.name} />
            <ListPage>
                <ListPageHeader
                    title={agency.name}
                    description={[agency.phone, agency.email].filter(Boolean).join(' | ') || 'کارت عملکرد آژانس'}
                    actions={(
                        <div className="flex gap-2">
                            <Link href={route('transport.crm.agencies')} className="px-4 py-2 rounded-xl border bg-white text-sm">بازگشت</Link>
                            <Link href={route('transport.support.index')} className="px-4 py-2 rounded-xl bg-sky-700 text-white text-sm">ثبت اختلاف</Link>
                        </div>
                    )}
                />

                <div className="rounded-2xl border bg-white p-4 flex flex-wrap gap-3 items-end">
                    <JalaliDateInput value={dateFrom} onChange={setDateFrom} inputClass="rounded-lg border-gray-300" />
                    <JalaliDateInput value={dateTo} onChange={setDateTo} inputClass="rounded-lg border-gray-300" />
                    <button type="button" onClick={apply} className="px-4 py-2 rounded-lg bg-sky-700 text-white">اعمال بازه</button>
                </div>

                <StatsGrid columns={5}>
                    <StatCard title="بلیت" value={formatNumber(stats.tickets)} color="blue" />
                    <StatCard title="تأییدشده" value={formatNumber(stats.confirmed)} color="green" />
                    <StatCard title="لغو" value={formatNumber(stats.cancelled)} color="red" />
                    <StatCard title="درآمد" value={formatCurrency(stats.revenue)} color="sky" />
                    <StatCard title="کمیسیون" value={formatCurrency(stats.commission)} color="amber" />
                </StatsGrid>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="rounded-2xl border bg-white overflow-hidden">
                        <div className="px-4 py-3 border-b font-semibold flex justify-between">
                            <span>بلیت‌های اخیر</span>
                            <Link href={route('transport.bookings.index', { agency_id: agency.id })} className="text-sm text-sky-700">همه</Link>
                        </div>
                        <table className="w-full text-sm">
                            <tbody>
                                {bookingItems.map((b) => (
                                    <tr key={b.id} className="border-t">
                                        <td className="p-3">
                                            <Link href={route('transport.bookings.show', b.id)} className="font-mono text-xs text-sky-700">{b.pnr}</Link>
                                            <div className="text-gray-500 text-xs">{b.route}</div>
                                        </td>
                                        <td className="p-3">{b.status}</td>
                                        <td dir="rtl" className="p-3 text-right tabular-nums">{formatCurrency(b.amount)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {bookingItems.length === 0 && <p className="p-6 text-gray-500">بلیتی نیست.</p>}
                        <ModernPagination links={paginationLinks(recentBookings)} meta={paginationMeta(recentBookings)} />
                    </div>

                    <div className="rounded-2xl border bg-white overflow-hidden">
                        <div className="px-4 py-3 border-b font-semibold">تیکت‌های مرتبط</div>
                        <table className="w-full text-sm">
                            <tbody>
                                {ticketItems.map((t) => (
                                    <tr key={t.id} className="border-t">
                                        <td className="p-3">
                                            <Link href={route('transport.support.show', t.id)} className="text-sky-700 hover:underline">
                                                {t.ticket_number || `#${t.id}`}
                                            </Link>
                                            <div className="text-xs text-gray-500">{t.subject}</div>
                                        </td>
                                        <td className="p-3">{t.status}</td>
                                        <td className="p-3 text-xs text-gray-500">{formatDateTime(t.created_at)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {tickets.length === 0 && <p className="p-6 text-gray-500">تیکتی نیست.</p>}
                    </div>
                </div>
            </ListPage>
        </TransportOperatorLayout>
    );
}

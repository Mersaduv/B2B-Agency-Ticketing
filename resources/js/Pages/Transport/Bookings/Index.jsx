import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import FilterSelect from '@/Components/FilterSelect';
import ModernPagination from '@/Components/ModernPagination';
import { Badge } from '@/Components/ui/badge';
import { formatCurrency, formatNumber } from '@/Utils/formatters';
import { Eye, Ticket, Clock, CheckCircle, XCircle, DollarSign, RotateCcw } from 'lucide-react';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import JalaliDateInput from '@/Components/JalaliDateInput';
import { asList, paginationLinks, paginationMeta } from '@/Utils/pageList';

const statusLabel = {
    pending: 'در انتظار پرداخت',
    confirmed: 'تأیید شده',
    cancelled: 'لغو شده',
    completed: 'تکمیل شده',
};

const paymentLabel = {
    pending: 'در انتظار',
    completed: 'پرداخت شده',
    refunded: 'استرداد',
    failed: 'ناموفق',
};

const fieldClass =
    'w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent';

function FilterField({ label, children }) {
    return (
        <div className="space-y-1.5 min-w-0">
            <label className="block text-xs font-medium text-gray-600">{label}</label>
            {children}
        </div>
    );
}

export default function BookingsIndex({
    stats = {},
    bookings,
    agencies = [],
    filters = {},
    statusOptions = [],
    paymentStatusOptions = [],
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [paymentStatus, setPaymentStatus] = useState(filters.payment_status || '');
    const [agencyId, setAgencyId] = useState(filters.agency_id || '');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const first = useRef(true);

    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        const t = setTimeout(() => {
            router.get(route('transport.bookings.index'), {
                search: search || undefined,
                status: status || undefined,
                payment_status: paymentStatus || undefined,
                agency_id: agencyId || undefined,
                date_from: dateFrom || undefined,
                date_to: dateTo || undefined,
            }, { preserveState: true, replace: true });
        }, 400);
        return () => clearTimeout(t);
    }, [search, status, paymentStatus, agencyId, dateFrom, dateTo]);

    const resetFilters = () => {
        setSearch('');
        setStatus('');
        setPaymentStatus('');
        setAgencyId('');
        setDateFrom('');
        setDateTo('');
    };

    const rows = asList(bookings);
    const agencyItems = asList(agencies);

    return (
        <TransportOperatorLayout title="دفتر بلیت‌ها">
            <Head title="دفتر بلیت‌ها" />
            <ListPage>
                <ListPageHeader
                    title="دفتر بلیت‌های شرکت"
                    description="جستجو، پیگیری وضعیت، کمیسیون و لغو بلیت‌های صادرشده توسط آژانس‌ها"
                />

                <StatsGrid columns={5}>
                    <StatCard title="کل" value={formatNumber(stats.total)} icon={Ticket} color="blue" />
                    <StatCard title="در انتظار" value={formatNumber(stats.pending)} icon={Clock} color="amber" />
                    <StatCard title="تأییدشده" value={formatNumber(stats.confirmed)} icon={CheckCircle} color="green" />
                    <StatCard title="لغو" value={formatNumber(stats.cancelled)} icon={XCircle} color="red" />
                    <StatCard title="درآمد پرداخت‌شده" value={formatCurrency(stats.revenue)} icon={DollarSign} color="sky" />
                </StatsGrid>

                <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 items-end">
                        <FilterField label="جستجو">
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="PNR / مسافر / تلفن"
                                className={fieldClass}
                            />
                        </FilterField>

                        <FilterSelect
                            label="وضعیت"
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            options={statusOptions}
                            placeholder="همه"
                        />

                        <FilterSelect
                            label="پرداخت"
                            value={paymentStatus}
                            onChange={(e) => setPaymentStatus(e.target.value)}
                            options={paymentStatusOptions}
                            placeholder="همه"
                        />

                        <FilterSelect
                            label="آژانس"
                            value={agencyId ? String(agencyId) : ''}
                            onChange={(e) => setAgencyId(e.target.value)}
                            options={agencyItems.map((a) => ({ value: String(a.id), label: a.name }))}
                            placeholder="همه"
                        />

                        <FilterField label="از تاریخ">
                            <JalaliDateInput
                                value={dateFrom}
                                onChange={setDateFrom}
                                inputClass={fieldClass}
                                placeholder="از تاریخ"
                            />
                        </FilterField>

                        <FilterField label="تا تاریخ">
                            <JalaliDateInput
                                value={dateTo}
                                onChange={setDateTo}
                                inputClass={fieldClass}
                                placeholder="تا تاریخ"
                                minDate={dateFrom || null}
                            />
                        </FilterField>
                    </div>

                    <div className="mt-3 flex justify-end">
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                            <RotateCcw className="h-4 w-4" />
                            پاک کردن فیلترها
                        </button>
                    </div>
                </div>

                <div className="rounded-2xl border bg-white overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm min-w-[900px]">
                            <thead className="bg-gray-50">
                                <tr>
                                    {['PNR', 'مسافر', 'آژانس', 'مسیر', 'صندلی', 'وضعیت', 'پرداخت', 'مبلغ', 'عملیات'].map((h) => (
                                        <th key={h} className="p-3 text-right font-medium text-gray-600 whitespace-nowrap">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((row) => (
                                    <tr key={row.id} className="border-t hover:bg-sky-50/40">
                                        <td className="p-3 font-mono text-xs">{row.pnr}</td>
                                        <td className="p-3">
                                            <div className="font-medium">{row.passenger_name}</div>
                                            <div className="text-xs text-gray-500" dir="ltr">{row.passenger_phone}</div>
                                        </td>
                                        <td className="p-3">{row.agency || '—'}</td>
                                        <td className="p-3">{row.route}</td>
                                        <td className="p-3">{row.seat}</td>
                                        <td className="p-3"><Badge>{statusLabel[row.status] || row.status}</Badge></td>
                                        <td className="p-3">{paymentLabel[row.payment_status] || row.payment_status}</td>
                                        <td dir="rtl" className="p-3 tabular-nums text-right">{formatCurrency(row.final_amount)}</td>
                                        <td className="p-3 whitespace-nowrap">
                                            <TableRowActions>
                                                <RowAction
                                                    href={route('transport.bookings.show', row.id)}
                                                    icon={Eye}
                                                    label="جزئیات"
                                                    variant="primary"
                                                />
                                            </TableRowActions>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {rows.length === 0 && <p className="p-8 text-center text-gray-500">بلیتی یافت نشد.</p>}
                </div>

                <ModernPagination links={paginationLinks(bookings)} meta={paginationMeta(bookings)} />
            </ListPage>
        </TransportOperatorLayout>
    );
}

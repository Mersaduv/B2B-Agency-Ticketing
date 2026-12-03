import { Head, Link, router } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import InfoCard from '@/Components/InfoCard';
import { FaBus, FaLock } from 'react-icons/fa';
import { formatDate, formatTime, formatNumber } from '@/Utils/formatters';
import ModernPagination from '@/Components/ModernPagination';
import JalaliDateInput from '@/Components/JalaliDateInput';
import { useState } from 'react';
import { asList, paginationLinks, paginationMeta } from '@/Utils/pageList';

const SEAT_TYPE_LABELS = {
    standard: 'عادی',
    vip: 'ویژه',
    accessible: 'معیوبین',
};

const TRIP_STATUS = {
    scheduled: 'برنامه‌ریزی شده',
    boarding: 'در حال سوار شدن',
    departed: 'حرکت کرده',
    completed: 'تکمیل شده',
    delayed: 'تأخیر',
};

export default function BlockedSeats({ blockedSeats = { data: [] }, stats = {}, filters = {} }) {
    const seatItems = asList(blockedSeats);
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [showPast, setShowPast] = useState(filters.show_past || false);

    const applyFilters = () => {
        router.get(route('transport.inventory.blocked-seats'), {
            date_from: dateFrom || undefined,
            show_past: showPast ? 1 : undefined,
        }, { preserveState: true, replace: true });
    };

    return (
        <TransportOperatorLayout title="صندلی‌های مسدود">
            <Head title="صندلی‌های مسدود" />

            <ListPage>
                <ListPageHeader
                    title="صندلی‌های مسدود"
                    description="لیست صندلی‌های مسدودشده در seat-map هر سفر — همگام با داده واقعی"
                />

                <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                    <div className="flex flex-wrap items-end gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-600 mb-1">از تاریخ سفر</label>
                            <JalaliDateInput
                                value={dateFrom}
                                onChange={setDateFrom}
                                disabled={showPast}
                                placeholder="از تاریخ سفر"
                                inputClass="rounded-lg border-gray-300 text-sm focus:border-sky-500 focus:ring-sky-500 disabled:bg-gray-100 h-10 px-3"
                            />
                        </div>
                        <label className="flex items-center gap-2 text-sm text-gray-700 pb-2">
                            <input
                                type="checkbox"
                                checked={showPast}
                                onChange={(e) => setShowPast(e.target.checked)}
                                className="rounded border-gray-300 text-sky-600 focus:ring-sky-500"
                            />
                            نمایش سفرهای گذشته
                        </label>
                        <button
                            type="button"
                            onClick={applyFilters}
                            className="px-4 py-2 rounded-lg bg-sky-700 text-white text-sm font-medium hover:bg-sky-800"
                        >
                            اعمال فیلتر
                        </button>
                    </div>
                </div>

                <StatsGrid columns={2}>
                    <StatCard title="صندلی مسدود" value={formatNumber(stats.total_blocked)} icon={FaLock} color="red" />
                    <StatCard title="سفرهای تأثیرپذیر" value={formatNumber(stats.trips_affected)} icon={FaBus} color="blue" />
                </StatsGrid>

                <InfoCard icon={FaLock} title="لیست صندلی‌های مسدود">
                    <div className="overflow-x-auto rounded-xl border border-gray-200">
                        <table className="min-w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    {['صندلی', 'نوع', 'مسیر', 'تاریخ و ساعت', 'اتوبوس', 'وضعیت سفر', 'عملیات'].map((h) => (
                                        <th key={h} className="px-3 py-2 text-right font-semibold text-gray-700 whitespace-nowrap">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {seatItems.map((seat) => (
                                    <tr key={seat.id} className="hover:bg-gray-50">
                                        <td className="px-3 py-2 font-bold tabular-nums">{seat.seat_no}</td>
                                        <td className="px-3 py-2">{SEAT_TYPE_LABELS[seat.seat_type] || seat.seat_type}</td>
                                        <td className="px-3 py-2 whitespace-nowrap">
                                            {seat.route?.origin || '—'} → {seat.route?.destination || '—'}
                                        </td>
                                        <td className="px-3 py-2 tabular-nums whitespace-nowrap">
                                            {formatDate(seat.departure_date)}
                                            {seat.departure_time ? ` — ${formatTime(seat.departure_time)}` : ''}
                                        </td>
                                        <td className="px-3 py-2 whitespace-nowrap">
                                            {seat.vehicle || seat.bus_number || '—'}
                                        </td>
                                        <td className="px-3 py-2">
                                            {TRIP_STATUS[seat.trip_status] || seat.trip_status || '—'}
                                        </td>
                                        <td className="px-3 py-2">
                                            <button
                                                type="button"
                                                className="text-red-600 hover:underline text-sm font-medium"
                                                onClick={() => router.post(route('transport.inventory.toggle-block', seat.id))}
                                            >
                                                رفع انسداد
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {seatItems.length === 0 && (
                            <p className="p-8 text-center text-gray-500">صندلی مسدودی یافت نشد.</p>
                        )}
                        <ModernPagination links={paginationLinks(blockedSeats)} meta={paginationMeta(blockedSeats)} />
                    </div>
                </InfoCard>
            </ListPage>
        </TransportOperatorLayout>
    );
}

import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import ModernPagination from '@/Components/ModernPagination';
import { formatCurrency, formatDeparture, formatNumber, formatTime } from '@/Utils/formatters';
import { asList, paginationLinks, paginationMeta } from '@/Utils/pageList';

export default function Commission({
    company = {},
    schedules = { data: [] },
    trips = { data: [] },
}) {
    const scheduleItems = asList(schedules);
    const tripItems = asList(trips);

    const defaultForm = useForm({
        default_commission_percent: company.default_commission_percent ?? 0,
    });

    const saveDefault = (e) => {
        e.preventDefault();
        defaultForm.put(route('transport.pricing.commission.default'));
    };

    const saveSchedule = (id, value) => {
        router.put(route('transport.pricing.commission.schedule', id), {
            commission_percent: Number(value),
        }, { preserveScroll: true });
    };

    const saveTrip = (id, value) => {
        router.put(route('transport.pricing.commission.trip', id), {
            agent_commission_percent: Number(value),
        }, { preserveScroll: true });
    };

    return (
        <TransportOperatorLayout title="کمیسیون">
            <Head title="مدیریت کمیسیون" />
            <ListPage>
                <ListPageHeader
                    title="سیستم کمیسیون آژانس"
                    description="درصد کمیسیون هنگام تأیید پرداخت از کیف پول محاسبه و در تسویه لحاظ می‌شود"
                />

                <form onSubmit={saveDefault} className="rounded-2xl border bg-white p-5 flex flex-wrap items-end gap-4">
                    <div>
                        <label className="block text-sm text-gray-600 mb-1">کمیسیون پیش‌فرض شرکت (%)</label>
                        <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="50"
                            value={defaultForm.data.default_commission_percent}
                            onChange={(e) => defaultForm.setData('default_commission_percent', e.target.value)}
                            className="rounded-lg border-gray-300 w-40"
                        />
                    </div>
                    <button type="submit" className="px-4 py-2 rounded-lg bg-sky-700 text-white">ذخیره پیش‌فرض</button>
                    <p className="text-sm text-gray-500">قفل موقت فعلی شرکت: {formatNumber(company.default_hold_minutes)} دقیقه</p>
                </form>

                <div className="rounded-2xl border bg-white overflow-hidden">
                    <div className="px-4 py-3 border-b font-semibold">زمان‌بندی‌ها</div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    {['مسیر', 'ساعت', 'قیمت پایه', 'کمیسیون %', ''].map((h) => (
                                        <th key={h || 'x'} className="p-3 text-right">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {scheduleItems.map((s) => (
                                    <ScheduleRow key={s.id} schedule={s} onSave={saveSchedule} />
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {scheduleItems.length === 0 && <p className="p-6 text-gray-500">زمان‌بندی‌ای نیست.</p>}
                    <ModernPagination links={paginationLinks(schedules)} meta={paginationMeta(schedules)} />
                </div>

                <div className="rounded-2xl border bg-white overflow-hidden">
                    <div className="px-4 py-3 border-b font-semibold">سفرهای آینده</div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    {['مسیر', 'حرکت', 'قیمت', 'کمیسیون %', ''].map((h) => (
                                        <th key={h || 'x'} className="p-3 text-right">{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {tripItems.map((t) => (
                                    <TripRow key={t.id} trip={t} onSave={saveTrip} />
                                ))}
                            </tbody>
                        </table>
                    </div>
                    {tripItems.length === 0 && <p className="p-6 text-gray-500">سفر آینده‌ای نیست.</p>}
                    <ModernPagination links={paginationLinks(trips)} meta={paginationMeta(trips)} />
                </div>
            </ListPage>
        </TransportOperatorLayout>
    );
}

function ScheduleRow({ schedule, onSave }) {
    const [value, setValue] = useState(schedule.commission_percent);
    return (
        <tr className="border-t">
            <td className="p-3">{schedule.route}</td>
            <td className="p-3 whitespace-nowrap">{formatTime(schedule.departure_time) || '—'}</td>
            <td dir="rtl" className="p-3 tabular-nums text-right">{formatCurrency(schedule.base_price)}</td>
            <td className="p-3">
                <input type="number" step="0.01" min="0" max="50" value={value} onChange={(e) => setValue(e.target.value)} className="w-24 rounded border-gray-300" />
            </td>
            <td className="p-3">
                <button type="button" onClick={() => onSave(schedule.id, value)} className="text-sky-700 hover:underline">ذخیره</button>
            </td>
        </tr>
    );
}

function TripRow({ trip, onSave }) {
    const [value, setValue] = useState(trip.agent_commission_percent);
    return (
        <tr className="border-t">
            <td className="p-3">{trip.route}</td>
            <td className="p-3 whitespace-nowrap">{formatDeparture(trip.departure_date, trip.departure_time) || '—'}</td>
            <td dir="rtl" className="p-3 tabular-nums text-right">{formatCurrency(trip.base_price)}</td>
            <td className="p-3">
                <input type="number" step="0.01" min="0" max="50" value={value} onChange={(e) => setValue(e.target.value)} className="w-24 rounded border-gray-300" />
            </td>
            <td className="p-3">
                <button type="button" onClick={() => onSave(trip.id, value)} className="text-sky-700 hover:underline">ذخیره</button>
            </td>
        </tr>
    );
}

import { Head, Link, router } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
    FaFilter,
    FaMapMarkerAlt,
    FaSyncAlt,
    FaUsers,
    FaListUl,
    FaSort,
    FaSortUp,
    FaSortDown,
    FaCog,
    FaCalendarAlt,
} from 'react-icons/fa';
import ModernPagination from '@/Components/ModernPagination';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSelect from '@/Components/FilterSelect';
import { formatDate, formatTime, formatNumber, formatDateTime } from '@/Utils/formatters';
import DatePicker from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';

// Afghan Persian locale with Afghan month names
const afghanPersianLocale = {
    name: "afghan_persian",
    months: [
        ["حمل", "حمل"],
        ["ثور", "ثور"],
        ["جوزا", "جوزا"],
        ["سرطان", "سرطان"],
        ["اسد", "اسد"],
        ["سنبله", "سنبله"],
        ["میزان", "میزان"],
        ["عقرب", "عقرب"],
        ["قوس", "قوس"],
        ["جدی", "جدی"],
        ["دلو", "دلو"],
        ["حوت", "حوت"]
    ],
    weekDays: [
        ["شنبه", "ش"],
        ["یکشنبه", "ی"],
        ["دوشنبه", "د"],
        ["سه‌شنبه", "س"],
        ["چهارشنبه", "چ"],
        ["پنج‌شنبه", "پ"],
        ["جمعه", "ج"]
    ],
    digits: ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"],
    meridiems: [
        ["قبل از ظهر", "ق.ظ"],
        ["بعد از ظهر", "ب.ظ"]
    ]
};

const statusStyles = {
    upcoming: { label: 'آماده حرکت', badge: 'bg-blue-100 text-blue-700 border border-blue-200' },
    boarding: { label: 'چک‌این در جریان', badge: 'bg-indigo-100 text-indigo-700 border border-indigo-200' },
    in_progress: { label: 'در مسیر', badge: 'bg-green-100 text-green-700 border border-green-200' },
    completed: { label: 'اتمام یافته', badge: 'bg-gray-100 text-gray-600 border border-gray-200' },
    cancelled: { label: 'لغو شده', badge: 'bg-red-100 text-red-700 border border-red-200' },
    draft: { label: 'پیش‌نویس', badge: 'bg-slate-100 text-slate-700 border border-slate-200' },
    unknown: { label: 'نامشخص', badge: 'bg-yellow-100 text-yellow-700 border border-yellow-200' },
};

function LiveStatusBadge({ status }) {
    if (!status) {
        return (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                نامشخص
            </span>
        );
    }

    const config = statusStyles[status.key] ?? { label: status.label ?? 'نامشخص', badge: 'bg-gray-100 text-gray-600' };

    return (
        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium transition ${status.badge_class ?? config.badge}`}>
            {status.label ?? config.label}
        </span>
    );
}

export default function TripStatusIndex({ trips, routes = [], stats = {}, filters = {}, now }) {
    const [searchTerm, setSearchTerm] = useState(filters.search ?? '');
    const [routeFilter, setRouteFilter] = useState(filters.route ?? 'all');
    const [statusFilter, setStatusFilter] = useState(filters.live_status ?? 'all');
    const [dateFromFilter, setDateFromFilter] = useState(filters?.date_from ? new Date(filters.date_from) : null);
    const [dateToFilter, setDateToFilter] = useState(filters?.date_to ? new Date(filters.date_to) : null);
    const [isLoading, setIsLoading] = useState(false);
    const [sortBy, setSortBy] = useState('departure');
    const [sortOrder, setSortOrder] = useState('asc');

    const isFirstRender = useRef(true);

    useEffect(() => {
        setSearchTerm(filters.search ?? '');
        setRouteFilter(filters.route ?? 'all');
        setStatusFilter(filters.live_status ?? 'all');
        setDateFromFilter(filters?.date_from ? new Date(filters.date_from) : null);
        setDateToFilter(filters?.date_to ? new Date(filters.date_to) : null);
    }, [filters.search, filters.route, filters.live_status, filters.date_from, filters.date_to]);

    const getDateParam = (value) => {
        if (!value) return undefined;

        let dateValue = value;
        if (typeof value === 'object' && value !== null && 'toDate' in value) {
            dateValue = value.toDate();
        }

        if (dateValue instanceof Date && !Number.isNaN(dateValue.getTime())) {
            return dateValue.toISOString().split('T')[0];
        }

        return undefined;
    };

    const applyFilters = () => {
        const params = {
            search: searchTerm || undefined,
            route: routeFilter !== 'all' ? routeFilter : undefined,
            live_status: statusFilter !== 'all' ? statusFilter : undefined,
            date_from: getDateParam(dateFromFilter),
            date_to: getDateParam(dateToFilter),
            per_page: filters.per_page || undefined,
            page: 1,
        };

        setIsLoading(true);
        router.get('/transport/trips/status', params, {
            preserveState: true,
            replace: true,
            onFinish: () => setIsLoading(false),
        });
    };

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timeout = setTimeout(() => {
            applyFilters();
        }, 500);

        return () => clearTimeout(timeout);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchTerm, routeFilter, statusFilter, dateFromFilter, dateToFilter]);

    const statusOptions = [
        { value: 'upcoming', label: 'آماده حرکت' },
        { value: 'boarding', label: 'چک‌این در جریان' },
        { value: 'in_progress', label: 'در مسیر' },
        { value: 'completed', label: 'اتمام یافته' },
        { value: 'cancelled', label: 'لغو شده' },
        { value: 'draft', label: 'پیش‌نویس' },
    ];

    const routeOptions = (routes || []).map((route) => ({
        value: String(route.id),
        label: `${route.origin_city?.name || ''} ← ${route.destination_city?.name || ''}`,
    }));

    const activeFilterCount = [
        statusFilter !== 'all' ? statusFilter : '',
        routeFilter !== 'all' ? routeFilter : '',
        dateFromFilter ? 'date_from' : '',
        dateToFilter ? 'date_to' : '',
    ].filter(Boolean).length;

    const resetFilters = () => {
        setSearchTerm('');
        setStatusFilter('all');
        setRouteFilter('all');
        setDateFromFilter(null);
        setDateToFilter(null);
        setSortBy('departure');
        setSortOrder('asc');
    };

    const statusBreakdown = useMemo(() => {
        return Array.isArray(stats.status_breakdown) ? stats.status_breakdown : [];
    }, [stats.status_breakdown]);

    const tripRows = trips?.data ?? [];

    const sortedTrips = useMemo(() => {
        const data = Array.isArray(tripRows) ? [...tripRows] : [];

        const compare = (a, b) => {
            if (sortBy === 'departure') {
                const dateA = new Date(`${a.departure_date ?? ''}T${a.departure_time ?? '00:00'}`);
                const dateB = new Date(`${b.departure_date ?? ''}T${b.departure_time ?? '00:00'}`);
                return dateA.getTime() - dateB.getTime();
            }

            if (sortBy === 'passengers') {
                return (a.passengers_count ?? 0) - (b.passengers_count ?? 0);
            }

            if (sortBy === 'occupancy') {
                return (a.occupancy_rate ?? 0) - (b.occupancy_rate ?? 0);
            }

            return 0;
        };

        data.sort((a, b) => {
            const result = compare(a, b);
            return sortOrder === 'asc' ? result : -result;
        });

        return data;
    }, [tripRows, sortBy, sortOrder]);

    const handleSort = (field) => {
        setSortBy((prev) => {
            if (prev === field) {
                setSortOrder((order) => (order === 'asc' ? 'desc' : 'asc'));
                return prev;
            }
            setSortOrder('asc');
            return field;
        });
    };

    const getSortIcon = (field) => {
        if (sortBy !== field) return <FaSort className="w-3 h-3 text-gray-400" />;
        return sortOrder === 'asc' ? <FaSortUp className="w-3 h-3 text-blue-600" /> : <FaSortDown className="w-3 h-3 text-blue-600" />;
    };

    const lastUpdated = useMemo(() => {
        if (!now) return null;
        try {
            return new Date(now);
        } catch (error) {
            return null;
        }
    }, [now]);

    const formatPassengersSummary = (trip) => {
        const confirmed = trip.confirmed_passengers_count ?? 0;
        const total = trip.passengers_count ?? 0;
        const pending = trip.pending_passengers_count ?? 0;
        const parts = [`${formatNumber(confirmed)} تأیید شده`];
        parts.push(`/ ${formatNumber(total)} کل`);
        if (pending > 0) {
            parts.push(`| ${formatNumber(pending)} در انتظار`);
        }
        return parts.join(' ');
    };

    return (
        <TransportOperatorLayout title="وضعیت سفرها">
            <Head title="وضعیت سفرها" />

            <div className="py-6">
                <style
                    dangerouslySetInnerHTML={{
                        __html: `
                            .rmdp-container {
                                z-index: 99999 !important;
                            }
                            .rmdp-calendar {
                                z-index: 99999 !important;
                            }
                        `,
                    }}
                />
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">وضعیت سفرها</h1>
                            <p className="mt-2 text-gray-600">
                                پیگیری لحظه‌ای سفرهای دارای مسافر و آخرین موقعیت ثبت شده آن‌ها
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-500">تعداد سفرها</span>
                                <FaListUl className="w-5 h-5 text-blue-500" />
                            </div>
                            <div className="text-3xl font-bold text-gray-900">
                                {formatNumber(stats.total_trips ?? 0)}
                            </div>
                            <p className="text-xs text-gray-400">سفرهای دارای مسافر در بازه انتخابی</p>
                        </div>

                        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-gray-500">تعداد مسافران</span>
                                <FaUsers className="w-5 h-5 text-green-500" />
                            </div>
                            <div className="text-3xl font-bold text-gray-900">
                                {formatNumber(stats.total_passengers ?? 0)}
                            </div>
                            <p className="text-xs text-gray-400">مسافران رزرو شده در این سفرها</p>
                        </div>

                        <div className="md:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                            <div className="flex items-center justify-between mb-3">
                                <span className="text-sm text-gray-500">تقسیم‌بندی وضعیت سفرها</span>
                                <FaFilter className="w-5 h-5 text-indigo-500" />
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {statusBreakdown.length === 0 && (
                                    <span className="text-sm text-gray-400">اطلاعاتی برای نمایش وجود ندارد.</span>
                                )}
                                {statusBreakdown.map((item) => {
                                    const style = statusStyles[item.key] ?? statusStyles.unknown;
                                    return (
                                        <span
                                            key={item.key}
                                            className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium ${style.badge}`}
                                        >
                                            {style.label}: <span className="font-bold mr-1">{formatNumber(item.count ?? 0)}</span>
                                        </span>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <AdvancedFilter
                        searchValue={searchTerm}
                        onSearchChange={setSearchTerm}
                        searchPlaceholder="جستجو در مسیر، شماره اتوبوس..."
                        onReset={resetFilters}
                        resultCount={trips?.total ?? sortedTrips.length}
                        activeCount={activeFilterCount}
                    >
                        <FilterSelect
                            label="وضعیت زنده"
                            value={statusFilter === 'all' ? '' : statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value || 'all')}
                            options={statusOptions}
                            placeholder="همه وضعیت‌ها"
                            icon={FaCog}
                        />
                        <FilterSelect
                            label="مسیر"
                            value={routeFilter === 'all' ? '' : routeFilter}
                            onChange={(e) => setRouteFilter(e.target.value || 'all')}
                            options={routeOptions}
                            placeholder="همه مسیرها"
                            icon={FaMapMarkerAlt}
                        />
                        <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-gray-600">از تاریخ</label>
                            <div className="relative">
                                <DatePicker
                                    portal
                                    value={dateFromFilter}
                                    onChange={setDateFromFilter}
                                    calendar={persian}
                                    locale={afghanPersianLocale}
                                    calendarPosition="bottom-center"
                                    className="w-full"
                                    inputClass="w-full pr-4 pl-10 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 cursor-pointer text-right"
                                    placeholder="انتخاب"
                                    format="YYYY/MM/DD"
                                    editable={false}
                                    showOtherDays
                                    highlightToday
                                    style={{ zIndex: 99999 }}
                                />
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                                    <FaCalendarAlt className="h-3.5 w-3.5 text-gray-400" />
                                </div>
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-xs font-medium text-gray-600">تا تاریخ</label>
                            <div className="relative">
                                <DatePicker
                                    portal
                                    value={dateToFilter}
                                    onChange={setDateToFilter}
                                    calendar={persian}
                                    locale={afghanPersianLocale}
                                    calendarPosition="bottom-center"
                                    className="w-full"
                                    inputClass="w-full pr-4 pl-10 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 cursor-pointer text-right"
                                    placeholder="انتخاب"
                                    format="YYYY/MM/DD"
                                    editable={false}
                                    showOtherDays
                                    highlightToday
                                    minDate={dateFromFilter}
                                    style={{ zIndex: 99999 }}
                                />
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                                    <FaCalendarAlt className="h-3.5 w-3.5 text-gray-400" />
                                </div>
                            </div>
                        </div>
                    </AdvancedFilter>

                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            مسیر
                                        </th>
                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <button
                                                type="button"
                                                onClick={() => handleSort('departure')}
                                                className="inline-flex items-center gap-2 text-gray-600 hover:text-blue-600 transition"
                                            >
                                                زمان حرکت
                                                {getSortIcon('departure')}
                                            </button>
                                        </th>
                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <button
                                                type="button"
                                                onClick={() => handleSort('passengers')}
                                                className="inline-flex items-center gap-2 text-gray-600 hover:text-blue-600 transition"
                                            >
                                                مسافران
                                                {getSortIcon('passengers')}
                                            </button>
                                        </th>
                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            <button
                                                type="button"
                                                onClick={() => handleSort('occupancy')}
                                                className="inline-flex items-center gap-2 text-gray-600 hover:text-blue-600 transition"
                                            >
                                                ظرفیت/اشغال
                                                {getSortIcon('occupancy')}
                                            </button>
                                        </th>
                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            وضعیت زنده
                                        </th>
                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            آخرین موقعیت ثبت شده
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                            اقدامات
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {sortedTrips.length === 0 && (
                                        <tr>
                                            <td colSpan="7" className="px-6 py-10 text-center text-sm text-gray-500">
                                                سفری برای نمایش وجود ندارد. فیلترها را تغییر دهید.
                                            </td>
                                        </tr>
                                    )}
                                    {sortedTrips.map((trip) => {
                                        const occupancyValue = Number.isFinite(Number(trip.occupancy_rate))
                                            ? Number(trip.occupancy_rate)
                                            : null;
                                        const occupancyClass = (occupancyValue ?? 0) >= 90
                                            ? 'text-red-600'
                                            : (occupancyValue ?? 0) >= 70
                                                ? 'text-yellow-600'
                                                : 'text-green-600';

                                        const lastScan = trip.latest_scan;
                                        const departureDateLabel = formatDate(trip.departure_datetime ?? trip.departure_date);
                                        const departureTimeLabel = trip.departure_time;
                                        const arrivalTimeLabel = trip.arrival_time;

                                        return (
                                            <tr key={trip.id} className="hover:bg-gray-50 transition">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex flex-col space-y-1">
                                                        <span className="text-sm font-semibold text-gray-900">{trip.route?.name ?? 'نامشخص'}</span>
                                                        <span className="text-xs text-gray-500">
                                                            کد سفر: {trip.trip_code || 'نامشخص'}
                                                        </span>
                                                        <span className="text-xs text-gray-400">
                                                            {trip.bus_number ? `شماره بس: ${trip.bus_number}` : ''}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                    <div className="flex flex-col">
                                                        <span>{departureDateLabel || '—'}</span>
                                                        <span className="text-xs text-gray-500">
                                                            {departureTimeLabel || '—'} تا {arrivalTimeLabel || '—'}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                                                    <div className="flex items-center space-x-2 space-x-reverse">
                                                        <FaUsers className="w-4 h-4 text-blue-500" />
                                                        <span>{formatPassengersSummary(trip)}</span>
                                                    </div>
                                                    {trip.pending_passengers_count > 0 && (
                                                        <div className="text-xs text-orange-500 mt-1">
                                                            {formatNumber(trip.pending_passengers_count)} مسافر در انتظار
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center space-x-2 space-x-reverse text-sm">
                                                        <span className={occupancyClass}>
                                                            {occupancyValue !== null ? `${occupancyValue.toFixed(1)}%` : '—'}
                                                        </span>
                                                        <span className="text-gray-400 text-xs">
                                                            ظرفیت کل: {formatNumber(trip.total_seats ?? 0)}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <LiveStatusBadge status={trip.live_status} />
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                    {lastScan ? (
                                                        <div className="flex flex-col space-y-1">
                                                            <div className="flex items-center text-gray-700">
                                                                <FaMapMarkerAlt className="w-4 h-4 text-red-500 ml-2" />
                                                                <span>{lastScan.location_name ?? 'بدون نام'}</span>
                                                            </div>
                                                            <span className="text-xs text-gray-400">
                                                                {lastScan.scanned_at ? formatDateTime(lastScan.scanned_at) : '—'}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-gray-400">هیچ موقعیتی ثبت نشده است</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-left">
                                                    <Link
                                                        href={`/transport/trips/status/${trip.id}`}
                                                        className="inline-flex items-center px-3 py-1.5 border border-blue-100 text-blue-600 text-xs font-medium rounded-lg hover:bg-blue-50 transition"
                                                    >
                                                        مشاهده جزئیات
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        <ModernPagination
                            links={trips?.links}
                            meta={trips}
                            onPageChange={() => setIsLoading(true)}
                        />
                    </div>
                </div>
            </div>
        </TransportOperatorLayout>
    );
}


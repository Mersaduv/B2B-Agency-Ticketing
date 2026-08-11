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
    FaSearch,
    FaCog,
    FaCalendarAlt,
} from 'react-icons/fa';
import ModernPagination from '@/Components/ModernPagination';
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
    const [showFilters, setShowFilters] = useState(false);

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

                    {!showFilters && (
                        <div className="mb-6 w-full">
                            <button
                                onClick={() => setShowFilters(true)}
                                className="inline-flex w-full items-center px-6 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl hover:from-blue-100 hover:to-indigo-100 hover:border-blue-300 transition-all duration-300 shadow-sm hover:shadow-md"
                            >
                                <div className="p-2 bg-blue-100 rounded-lg ml-3">
                                    <FaFilter className="h-5 w-5 text-blue-600" />
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-semibold text-gray-900">فیلترها</div>
                                </div>
                            </button>
                        </div>
                    )}

                    <div
                        className={`transition-all duration-700 ease-in-out overflow-hidden ${
                            showFilters
                                ? 'max-h-screen opacity-100 mb-6 transform scale-100'
                                : 'max-h-0 opacity-0 mb-0 transform scale-95'
                        }`}
                    >
                        <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-2xl border border-gray-200 shadow-lg overflow-visible transform transition-all duration-500">
                            <div className="bg-white px-6 py-4 border-b border-gray-100">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3 space-x-reverse">
                                        <div className="p-2 bg-blue-100 rounded-lg">
                                            <FaFilter className="h-5 w-5 text-blue-600" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-semibold text-gray-900">فیلترهای پیشرفته</h3>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setShowFilters(!showFilters)}
                                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                        title={showFilters ? 'بستن فیلترها' : 'باز کردن فیلترها'}
                                    >
                                        <FaCog className={`h-4 w-4 transition-transform duration-300 ${showFilters ? 'rotate-45' : 'rotate-0'}`} />
                                    </button>
                                </div>
                            </div>

                            <div
                                className={`p-6 transition-all duration-500 delay-200 ${
                                    showFilters ? 'opacity-100 transform translate-y-0 scale-100' : 'opacity-0 transform -translate-y-8 scale-95'
                                }`}
                            >
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                                    <div
                                        className={`space-y-2 transition-all duration-500 delay-300 ${
                                            showFilters ? 'opacity-100 transform translate-y-0' : 'opacity-0 transform translate-y-4'
                                        }`}
                                    >
                                        <label className="block text-sm font-medium text-gray-700 mb-2">جستجو</label>
                                        <div className="relative group">
                                            <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                                                <FaSearch className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                                            </div>
                                            <input
                                                type="text"
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                onKeyPress={(e) => e.key === 'Enter' && applyFilters()}
                                                placeholder="جستجو در مسیر، شماره اتوبوس..."
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400"
                                            />
                                        </div>
                                    </div>

                                    <div
                                        className={`space-y-2 transition-all duration-500 delay-400 ${
                                            showFilters ? 'opacity-100 transform translate-y-0' : 'opacity-0 transform translate-y-4'
                                        }`}
                                    >
                                        <label className="block text-sm font-medium text-gray-700 mb-2">وضعیت زنده</label>
                                        <div className="relative">
                                            <select
                                                value={statusFilter}
                                                onChange={(e) => setStatusFilter(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer custom-select"
                                            >
                                                <option value="all">همه وضعیت‌ها</option>
                                                <option value="upcoming">آماده حرکت</option>
                                                <option value="boarding">چک‌این در جریان</option>
                                                <option value="in_progress">در مسیر</option>
                                                <option value="completed">اتمام یافته</option>
                                                <option value="cancelled">لغو شده</option>
                                                <option value="draft">پیش‌نویس</option>
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaCog className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>

                                    <div
                                        className={`space-y-2 transition-all duration-500 delay-500 ${
                                            showFilters ? 'opacity-100 transform translate-y-0' : 'opacity-0 transform translate-y-4'
                                        }`}
                                    >
                                        <label className="block text-sm font-medium text-gray-700 mb-2">مسیر</label>
                                        <div className="relative">
                                            <select
                                                value={routeFilter}
                                                onChange={(e) => setRouteFilter(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer custom-select"
                                            >
                                                <option value="all">همه مسیرها</option>
                                                {routes?.map((route) => (
                                                    <option key={route.id} value={route.id}>
                                                        🚌 {route.origin_city?.name} ← {route.destination_city?.name}
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaMapMarkerAlt className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>

                                    <div
                                        className={`space-y-2 transition-all duration-500 delay-600 ${
                                            showFilters ? 'opacity-100 transform translate-y-0' : 'opacity-0 transform translate-y-4'
                                        }`}
                                    >
                                        <label className="block text-sm font-medium text-gray-700 mb-2">از تاریخ</label>
                                        <div className="relative group">
                                            <DatePicker
                                                portal
                                                value={dateFromFilter}
                                                onChange={setDateFromFilter}
                                                calendar={persian}
                                                locale={afghanPersianLocale}
                                                calendarPosition="bottom-center"
                                                className="w-full"
                                                inputClass="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 cursor-pointer text-right"
                                                placeholder="انتخاب"
                                                title="تاریخ شروع جستجو را انتخاب کنید"
                                                format="YYYY/MM/DD"
                                                editable={false}
                                                showOtherDays
                                                highlightToday
                                                style={{ zIndex: 99999 }}
                                            />
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                                                <FaCalendarAlt className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                                            </div>
                                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none z-10">
                                                <div className="w-2 h-2 bg-sky-500 rounded-full" />
                                            </div>
                                        </div>
                                    </div>

                                    <div
                                        className={`space-y-2 transition-all duration-500 delay-700 ${
                                            showFilters ? 'opacity-100 transform translate-y-0' : 'opacity-0 transform translate-y-4'
                                        }`}
                                    >
                                        <label className="flex items-center text-sm font-medium text-gray-700 mb-2">تا تاریخ</label>
                                        <div className="relative group">
                                            <DatePicker
                                                portal
                                                value={dateToFilter}
                                                onChange={setDateToFilter}
                                                calendar={persian}
                                                locale={afghanPersianLocale}
                                                calendarPosition="bottom-center"
                                                className="w-full"
                                                inputClass="w-full pr-12 pl-4 py-3 border border-indigo-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-300 transition-all duration-200 from-white to-indigo-50 hover:border-indigo-400 cursor-pointer shadow-sm hover:shadow-md text-right"
                                                placeholder="انتخاب"
                                                title="تاریخ پایان جستجو را انتخاب کنید"
                                                format="YYYY/MM/DD"
                                                editable={false}
                                                showOtherDays
                                                highlightToday
                                                minDate={dateFromFilter}
                                                style={{ zIndex: 99999 }}
                                            />
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                                                <FaCalendarAlt className="h-4 w-4 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
                                            </div>
                                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none z-10">
                                                <div className="w-2 h-2 bg-sky-500 rounded-full" />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div
                                    className={`flex items-center justify-between mt-6 pt-6 border-t border-gray-200 transition-all duration-500 delay-700 ${
                                        showFilters ? 'opacity-100 transform translate-y-0' : 'opacity-0 transform translate-y-4'
                                    }`}
                                >
                                    <div className="flex items-center space-x-4 space-x-reverse">
                                        <button
                                            onClick={() => {
                                                setSearchTerm('');
                                                setStatusFilter('all');
                                                setRouteFilter('all');
                                                setDateFromFilter(null);
                                                setDateToFilter(null);
                                                setSortBy('departure');
                                                setSortOrder('asc');
                                            }}
                                            className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200"
                                        >
                                            <FaCog className="w-4 h-4 ml-2 rotate-180" />
                                            پاک کردن همه
                                        </button>
                                    </div>

                                    <div className="flex items-center space-x-4 space-x-reverse">
                                        <div className="flex items-center space-x-2 space-x-reverse">
                                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                                            <span className="text-sm font-medium text-gray-700">{sortedTrips.length} نتیجه یافت شد</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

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


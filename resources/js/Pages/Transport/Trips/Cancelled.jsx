import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { useState, useMemo, useEffect } from 'react';
import { FaBus, FaCalendarAlt, FaClock, FaMapMarkerAlt, FaSearch, FaFilter, FaTimesCircle, FaExclamationTriangle, FaRedo, FaInfoCircle, FaUndo, FaTrash } from 'react-icons/fa';
import DatePicker from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import ReusableModal from '@/Components/ReusableModal';
import { useAlert, AlertContainer } from '@/Components/Alert';
import { formatTime } from '@/Utils/formatters';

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

export default function CancelledTrips({ trips, routes, stats, filters }) {
    const { flash } = usePage().props;
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [routeFilter, setRouteFilter] = useState(filters?.route || 'all');
    const [dateFromFilter, setDateFromFilter] = useState(filters?.date_from ? new Date(filters.date_from) : null);
    const [dateToFilter, setDateToFilter] = useState(filters?.date_to ? new Date(filters.date_to) : null);
    const [cancellationTypeFilter, setCancellationTypeFilter] = useState(filters?.cancellation_type || 'all');
    const [showFilters, setShowFilters] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const { delete: destroy } = useForm();

    // Modal states
    const [showUncancelModal, setShowUncancelModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedTrip, setSelectedTrip] = useState(null);
    const [isProcessing, setIsProcessing] = useState(false);

    // Alert system - using modal alerts for consistency
    const {
        alerts,
        showSuccessModal,
        showErrorModal,
        hideAlert
    } = useAlert();

    // Handle flash messages
    useEffect(() => {
        if (flash?.success) {
            showSuccessModal('موفقیت', flash.success, { duration: 0 });
        }
        if (flash?.error) {
            showErrorModal('خطا', flash.error, { duration: 0 });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [flash?.success, flash?.error]);

    // Apply filters function
    const applyFilters = () => {
        setIsLoading(true);
        const params = new URLSearchParams();

        if (searchTerm) params.set('search', searchTerm);
        if (routeFilter !== 'all') params.set('route', routeFilter);
        if (cancellationTypeFilter !== 'all') params.set('cancellation_type', cancellationTypeFilter);

        if (dateFromFilter) {
            let dateFrom = dateFromFilter;
            if (dateFromFilter && typeof dateFromFilter === 'object' && 'toDate' in dateFromFilter) {
                dateFrom = dateFromFilter.toDate();
            } else if (dateFromFilter instanceof Date) {
                dateFrom = dateFromFilter;
            }
            if (dateFrom instanceof Date) {
                params.set('date_from', dateFrom.toISOString().split('T')[0]);
            }
        }

        if (dateToFilter) {
            let dateTo = dateToFilter;
            if (dateToFilter && typeof dateToFilter === 'object' && 'toDate' in dateToFilter) {
                dateTo = dateToFilter.toDate();
            } else if (dateToFilter instanceof Date) {
                dateTo = dateToFilter;
            }
            if (dateTo instanceof Date) {
                params.set('date_to', dateTo.toISOString().split('T')[0]);
            }
        }

        router.get('/transport/trips/cancelled', params, {
            preserveState: false,
            onFinish: () => setIsLoading(false),
        });
    };

    // Filter trips locally for search
    const filteredTrips = useMemo(() => {
        // Ensure trips is an array
        const tripsArray = Array.isArray(trips) ? trips : (trips ? [trips] : []);

        if (tripsArray.length === 0) return [];

        return tripsArray.filter(trip => {
            if (!trip) return false;

            if (searchTerm && trip.route) {
                const search = searchTerm.toLowerCase();
                const origin = trip.route?.origin_city?.name?.toLowerCase() || '';
                const destination = trip.route?.destination_city?.name?.toLowerCase() || '';
                const busNumber = (trip.bus_number || '').toLowerCase();
                const busType = (trip.bus_type || '').toLowerCase();

                return origin.includes(search) ||
                       destination.includes(search) ||
                       busNumber.includes(search) ||
                       busType.includes(search);
            }
            return true;
        });
    }, [trips, searchTerm]);

    const getCancellationTypeBadge = (type) => {
        const badges = {
            'cancelled': {
                icon: FaTimesCircle,
                bg: 'bg-red-100',
                text: 'text-red-700',
                border: 'border-red-300',
                label: 'لغو شده'
            },
            'missing_recurring': {
                icon: FaExclamationTriangle,
                bg: 'bg-orange-100',
                text: 'text-orange-700',
                border: 'border-orange-300',
                label: 'سفر ایجاد نشده'
            },
            'cancelled_recurring': {
                icon: FaTimesCircle,
                bg: 'bg-red-100',
                text: 'text-red-700',
                border: 'border-red-300',
                label: 'هروز لغو شده'
            },
            'invalid_date': {
                icon: FaInfoCircle,
                bg: 'bg-gray-100',
                text: 'text-gray-700',
                border: 'border-gray-300',
                label: 'تاریخ نامعتبر'
            }
        };

        const badge = badges[type] || badges['cancelled'];
        const Icon = badge.icon;

        return (
            <span className={`inline-flex items-center px-3 py-1 text-xs font-semibold ${badge.text} ${badge.bg} border ${badge.border} rounded-full`}>
                <Icon className="w-3 h-3 ml-1" />
                {badge.label}
            </span>
        );
    };


    return (
        <TransportOperatorLayout title="سفرهای لغو شده">
            <Head title="سفرهای لغو شده" />

            <style dangerouslySetInnerHTML={{
                __html: `
                    .rmdp-container {
                        z-index: 99999 !important;
                    }
                    .rmdp-calendar {
                        z-index: 99999 !important;
                    }
                `
            }} />

            <div className="">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between bg-white px-8 py-6 rounded-2xl shadow-lg border border-gray-200">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">سفرهای لغو شده</h1>
                                <p className="mt-2 text-gray-600">سفرهای لغو شده و سفرهای هروز که در تاریخ مشخص ایجاد نشده‌اند</p>
                            </div>
                            <Link
                                href="/transport/trips/cancel"
                                className="inline-flex items-center px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                            >
                                <FaTimesCircle className="w-5 h-5 ml-2" />
                                لغو کردن سفر
                            </Link>
                        </div>
                    </div>


                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="p-3 bg-red-100 rounded-lg">
                                    <FaTimesCircle className="h-6 w-6 text-red-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">کل لغو شده‌ها</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats?.total_cancelled || 0}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="p-3 bg-orange-100 rounded-lg">
                                    <FaExclamationTriangle className="h-6 w-6 text-orange-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">سفرهای ایجاد نشده</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats?.recurring_missing || 0}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="p-3 bg-gray-100 rounded-lg">
                                    <FaInfoCircle className="h-6 w-6 text-gray-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">تاریخ‌های نامعتبر</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats?.recurring_invalid || 0}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="p-3 bg-purple-100 rounded-lg">
                                    <FaRedo className="h-6 w-6 text-purple-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">مجموع هروز</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats?.total_virtual || 0}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Filter Toggle Button */}
                    {!showFilters && (
                        <div className="mb-6 w-full">
                            <button
                                onClick={() => setShowFilters(true)}
                                className="inline-flex w-full items-center px-6 py-3 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl hover:from-red-100 hover:to-orange-100 hover:border-red-300 transition-all duration-300 shadow-sm hover:shadow-md"
                            >
                                <div className="p-2 bg-red-100 rounded-lg ml-3">
                                    <FaFilter className="h-5 w-5 text-red-600" />
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-semibold text-gray-900">فیلترها</div>
                                </div>
                            </button>
                        </div>
                    )}

                    {/* Advanced Filters */}
                    <div className={`transition-all duration-700 ease-in-out overflow-hidden ${
                        showFilters
                            ? 'max-h-screen opacity-100 mb-6 transform scale-100'
                            : 'max-h-0 opacity-0 mb-0 transform scale-95'
                    }`}>
                        <div className="bg-gradient-to-br from-gray-50 to-red-50 rounded-2xl border border-gray-200 shadow-lg overflow-visible transform transition-all duration-500">
                            <div className="bg-white px-6 py-4 border-b border-gray-100">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3 space-x-reverse">
                                        <div className="p-2 bg-red-100 rounded-lg">
                                            <FaFilter className="h-5 w-5 text-red-600" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-semibold text-gray-900">فیلترهای پیشرفته</h3>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setShowFilters(!showFilters)}
                                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                    >
                                        <FaFilter className={`h-4 w-4 transition-transform duration-300 ${showFilters ? 'rotate-180' : 'rotate-0'}`} />
                                    </button>
                                </div>
                            </div>

                            <div className={`p-6 transition-all duration-500 delay-200 ${
                                showFilters
                                    ? 'opacity-100 transform translate-y-0 scale-100'
                                    : 'opacity-0 transform -translate-y-8 scale-95'
                            }`}>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                    {/* Search Field */}
                                    <div className="space-y-2">
                                        <label className="block text-sm font-medium text-gray-700">جستجو</label>
                                        <div className="relative">
                                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                                                <FaSearch className="h-5 w-5 text-gray-400" />
                                            </div>
                                            <input
                                                type="text"
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                onKeyPress={(e) => e.key === 'Enter' && applyFilters()}
                                                placeholder="جستجو بر اساس مسیر، شماره اتوبوس..."
                                                className="block w-full pr-10 pl-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                                            />
                                        </div>
                                    </div>

                                    {/* Route Filter */}
                                    <div className="space-y-2">
                                        <label className="block text-sm font-medium text-gray-700">مسیر</label>
                                        <select
                                            value={routeFilter}
                                            onChange={(e) => setRouteFilter(e.target.value)}
                                            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                                        >
                                            <option value="all">همه مسیرها</option>
                                            {routes && routes.map(route => (
                                                <option key={route.id} value={route.id}>
                                                    {route.origin_city?.name} ← {route.destination_city?.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    {/* Cancellation Type Filter */}
                                    <div className="space-y-2">
                                        <label className="block text-sm font-medium text-gray-700">نوع لغو</label>
                                        <select
                                            value={cancellationTypeFilter}
                                            onChange={(e) => setCancellationTypeFilter(e.target.value)}
                                            className="block w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500"
                                        >
                                            <option value="all">همه انواع</option>
                                            <option value="cancelled">لغو شده</option>
                                            <option value="recurring">هروز</option>
                                        </select>
                                    </div>

                                    {/* Date Range Filters */}
                                    <div className="space-y-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            از تاریخ
                                        </label>
                                        <div className="relative group">
                                            <DatePicker
                                                portal
                                                value={dateFromFilter}
                                                onChange={setDateFromFilter}
                                                calendar={persian}
                                                locale={afghanPersianLocale}
                                                calendarPosition="bottom-center"
                                                className="w-full"
                                                inputClass="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 cursor-pointer text-right"
                                                placeholder="انتخاب"
                                                title="تاریخ شروع جستجو را انتخاب کنید"
                                                format="YYYY/MM/DD"
                                                editable={false}
                                                showOtherDays={true}
                                                highlightToday={true}
                                                style={{ zIndex: 99999 }}
                                            />
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                                                <FaCalendarAlt className="h-4 w-4 text-gray-400 group-focus-within:text-red-500 transition-colors" />
                                            </div>
                                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none z-10">
                                                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                                            تا تاریخ
                                        </label>
                                        <div className="relative group">
                                            <DatePicker
                                                portal
                                                value={dateToFilter}
                                                onChange={setDateToFilter}
                                                calendar={persian}
                                                locale={afghanPersianLocale}
                                                calendarPosition="bottom-center"
                                                className="w-full"
                                                inputClass="w-full pr-12 pl-4 py-3 border border-red-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-300 transition-all duration-200 from-white to-red-50 hover:border-red-400 cursor-pointer shadow-sm hover:shadow-md text-right"
                                                placeholder="انتخاب"
                                                title="تاریخ پایان جستجو را انتخاب کنید"
                                                format="YYYY/MM/DD"
                                                editable={false}
                                                showOtherDays={true}
                                                highlightToday={true}
                                                minDate={dateFromFilter}
                                                style={{ zIndex: 99999 }}
                                            />
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                                                <FaCalendarAlt className="h-4 w-4 text-gray-400 group-focus-within:text-red-600 transition-colors" />
                                            </div>
                                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none z-10">
                                                <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-200">
                                    <button
                                        onClick={() => {
                                            setSearchTerm('');
                                            setRouteFilter('all');
                                            setDateFromFilter(null);
                                            setDateToFilter(null);
                                            setCancellationTypeFilter('all');
                                        }}
                                        className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                                    >
                                        پاک کردن همه
                                    </button>

                                    <button
                                        onClick={applyFilters}
                                        className="inline-flex items-center px-6 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                                    >
                                        اعمال فیلترها
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Cancelled Trips List */}
                    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 relative overflow-hidden">
                        {isLoading && (
                            <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center z-20 backdrop-blur-sm">
                                <div className="flex flex-col items-center space-y-4">
                                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-red-200 border-t-red-600"></div>
                                    <p className="text-sm font-medium text-gray-600">در حال بارگذاری...</p>
                                </div>
                            </div>
                        )}

                        <div className="p-6">

                            {Array.isArray(filteredTrips) && filteredTrips.length > 0 ? (
                                <div className="space-y-4">
                                    {filteredTrips.map((trip, index) => (
                                        <div
                                            key={trip.id || `${trip.schedule_id}-${trip.departure_date}-${index}`}
                                            className={`border rounded-xl p-6 transition-all duration-200 ${
                                                trip.is_virtual
                                                    ? 'bg-orange-50 border-orange-200 hover:border-orange-300'
                                                    : 'bg-red-50 border-red-200 hover:border-red-300'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-start space-x-4 space-x-reverse flex-1">
                                                    <div className={`flex-shrink-0 p-3 rounded-lg ${
                                                        trip.is_virtual ? 'bg-orange-100' : 'bg-red-100'
                                                    }`}>
                                                        {trip.is_virtual ? (
                                                            <FaExclamationTriangle className="w-6 h-6 text-orange-600" />
                                                        ) : (
                                                            <FaTimesCircle className="w-6 h-6 text-red-600" />
                                                        )}
                                                    </div>

                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center space-x-3 space-x-reverse mb-2">
                                                            <h3 className="text-lg font-semibold text-gray-900">
                                                                {trip.route?.origin_city?.name} ← {trip.route?.destination_city?.name}
                                                            </h3>
                                                            {trip.schedule_id && (
                                                                <span className="inline-flex items-center px-2 py-1 text-xs font-semibold text-purple-700 bg-purple-100 border border-purple-300 rounded-full">
                                                                    <FaRedo className="w-3 h-3 ml-1" />
                                                                    هروز
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaCalendarAlt className="w-4 h-4 text-gray-500" />
                                                                <span className="text-sm text-gray-700">
                                                                    {trip.is_virtual || trip.schedule_id ? (
                                                                        <>نوع: سفر همیشگی (هرروز)</>
                                                                    ) : (
                                                                        <>تاریخ: {new Date(trip.departure_date).toLocaleDateString('fa-IR')}</>
                                                                    )}
                                                                </span>
                                                            </div>

                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaClock className="w-4 h-4 text-gray-500" />
                                                                <span className="text-sm text-gray-700">
                                                                    زمان: {formatTime(trip.departure_time)} - {trip.arrival_time ? formatTime(trip.arrival_time) : 'نامشخص'}
                                                                </span>
                                                            </div>

                                                            {trip.bus_type && (
                                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                                    <FaBus className="w-4 h-4 text-gray-500" />
                                                                    <span className="text-sm text-gray-700">
                                                                        {trip.bus_type} {trip.bus_number ? `- ${trip.bus_number}` : ''}
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="mt-4 p-3 bg-white rounded-lg border border-gray-200">
                                                            <div className="flex items-center justify-between">
                                                                <span className="text-sm font-medium text-gray-700">دلیل لغو:</span>
                                                                {getCancellationTypeBadge(trip.cancellation_type)}
                                                            </div>
                                                            <p className="text-sm text-gray-600 mt-2">{trip.reason}</p>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="ml-4 flex flex-col space-y-2 space-y-reverse">
                                                    {!trip.is_virtual && trip.id && (
                                                        <Link
                                                            href={`/transport/trips/${trip.id}`}
                                                            className="inline-flex items-center px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                                                        >
                                                            مشاهده جزئیات
                                                        </Link>
                                                    )}
                                                    {(trip.is_virtual || trip.id) && (
                                                        <button
                                                            onClick={() => {
                                                                setSelectedTrip(trip);
                                                                setShowUncancelModal(true);
                                                            }}
                                                            className="inline-flex items-center px-4 py-2 text-sm font-medium text-green-600 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
                                                        >
                                                            <FaUndo className="w-4 h-4 ml-2" />
                                                            حذف لغو
                                                        </button>
                                                    )}
                                                    {!trip.is_virtual && trip.id && (
                                                        <button
                                                            onClick={() => {
                                                                setSelectedTrip(trip);
                                                                setShowDeleteModal(true);
                                                            }}
                                                            className="inline-flex items-center px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                                                        >
                                                            <FaTrash className="w-4 h-4 ml-2" />
                                                            حذف سفر
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-16">
                                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <FaTimesCircle className="w-8 h-8 text-gray-400" />
                                    </div>
                                    <p className="text-lg font-semibold text-gray-900">هیچ سفر لغو شده‌ای یافت نشد</p>
                                    <p className="text-sm text-gray-600 mt-2">لطفاً فیلترهای جستجو را تغییر دهید</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Alert Container */}
            <AlertContainer alerts={alerts} onClose={hideAlert} />

            {/* Uncancel Confirmation Modal */}
            <ReusableModal
                isOpen={showUncancelModal}
                onClose={() => {
                    setShowUncancelModal(false);
                    setSelectedTrip(null);
                }}
                title={selectedTrip?.is_virtual ? "حذف تاریخ از لیست استثناء‌ها" : "لغو کردن لغو سفر"}
                type="warning"
                size="md"
            >
                <div className="text-center">
                    <div className="mb-4">
                        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-yellow-100 mb-4">
                            <FaUndo className="h-6 w-6 text-yellow-600" />
                        </div>
                        <p className="text-gray-700 text-lg mb-2">
                            {selectedTrip?.is_virtual
                                ? 'آیا از حذف این تاریخ از لیست استثناء‌ها اطمینان دارید؟'
                                : 'آیا از لغو کردن لغو این سفر اطمینان دارید؟'}
                        </p>
                        {selectedTrip && (
                            <div className="text-sm text-gray-600 space-y-1 mt-3">
                                {selectedTrip.route && (
                                    <p>
                                        مسیر: {selectedTrip.route.origin_city?.name} ← {selectedTrip.route.destination_city?.name}
                                    </p>
                                )}
                                {selectedTrip.is_virtual || selectedTrip.schedule_id ? (
                                    <p>نوع سفر: سفر همیشگی (هرروز)</p>
                                ) : (
                                    <p>تاریخ: {new Date(selectedTrip.departure_date).toLocaleDateString('fa-IR')}</p>
                                )}
                                {selectedTrip.departure_time && (
                                    <p>زمان حرکت: {formatTime(selectedTrip.departure_time)} - {selectedTrip.arrival_time ? formatTime(selectedTrip.arrival_time) : 'نامشخص'}</p>
                                )}
                                {selectedTrip.is_virtual && selectedTrip.departure_date && (
                                    <p className="text-blue-600 font-medium">تاریخ استثناء: {new Date(selectedTrip.departure_date).toLocaleDateString('fa-IR')}</p>
                                )}
                            </div>
                        )}
                        <p className="text-gray-500 text-sm mt-3">
                            {selectedTrip?.is_virtual
                                ? 'سفر برای این تاریخ دوباره فعال می‌شود.'
                                : 'این سفر دوباره فعال می‌شود.'}
                        </p>
                    </div>
                    <div className="flex justify-center space-x-3 space-x-reverse">
                        <button
                            onClick={() => {
                                setShowUncancelModal(false);
                                setSelectedTrip(null);
                            }}
                            className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                            disabled={isProcessing}
                        >
                            انصراف
                        </button>
                        <button
                            onClick={() => {
                                if (!selectedTrip) return;

                                setIsProcessing(true);

                                if (selectedTrip.is_virtual && selectedTrip.schedule_id) {
                                    // Handle virtual trip (exception date)
                                    router.post('/transport/trips/uncancel-exception', {
                                        schedule_id: selectedTrip.schedule_id,
                                        date: selectedTrip.departure_date
                                    }, {
                                        preserveScroll: true,
                                        onSuccess: () => {
                                            setShowUncancelModal(false);
                                            setSelectedTrip(null);
                                            setIsProcessing(false);
                                            // Flash message from server will be shown in useEffect
                                            router.reload();
                                        },
                                        onError: (errors) => {
                                            setIsProcessing(false);
                                            showErrorModal(
                                                'خطا',
                                                errors.schedule || errors.date || 'خطا در حذف لغو. لطفاً دوباره تلاش کنید.',
                                                { duration: 0 }
                                            );
                                        }
                                    });
                                } else if (selectedTrip.id) {
                                    // Handle real trip
                                    router.post(`/transport/trips/${selectedTrip.id}/uncancel`, {}, {
                                        preserveScroll: true,
                                        onSuccess: () => {
                                            setShowUncancelModal(false);
                                            setSelectedTrip(null);
                                            setIsProcessing(false);
                                            // Flash message from server will be shown in useEffect
                                            router.reload();
                                        },
                                        onError: (errors) => {
                                            setIsProcessing(false);
                                            showErrorModal(
                                                'خطا',
                                                errors.trip || 'خطا در لغو کردن لغو سفر. لطفاً دوباره تلاش کنید.',
                                                { duration: 0 }
                                            );
                                        }
                                    });
                                }
                            }}
                            className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center"
                            disabled={isProcessing}
                        >
                            {isProcessing ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin ml-2"></div>
                                    در حال پردازش...
                                </>
                            ) : (
                                'تأیید'
                            )}
                        </button>
                    </div>
                </div>
            </ReusableModal>

            {/* Delete Confirmation Modal */}
            <ReusableModal
                isOpen={showDeleteModal}
                onClose={() => {
                    setShowDeleteModal(false);
                    setSelectedTrip(null);
                }}
                title="تأیید حذف سفر"
                type="error"
                size="md"
            >
                <div className="text-center">
                    <div className="mb-4">
                        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                            <FaTrash className="h-6 w-6 text-red-600" />
                        </div>
                        <p className="text-gray-700 text-lg mb-2">
                            آیا از حذف کامل این سفر لغو شده اطمینان دارید؟
                        </p>
                        {selectedTrip && (
                            <div className="text-sm text-gray-600 space-y-1 mt-3">
                                {selectedTrip.route && (
                                    <p>
                                        مسیر: {selectedTrip.route.origin_city?.name} ← {selectedTrip.route.destination_city?.name}
                                    </p>
                                )}
                                {selectedTrip.schedule_id ? (
                                    <p>نوع سفر: سفر همیشگی (هرروز)</p>
                                ) : (
                                    <p>تاریخ: {new Date(selectedTrip.departure_date).toLocaleDateString('fa-IR')}</p>
                                )}
                                {selectedTrip.departure_time && (
                                    <p>زمان حرکت: {formatTime(selectedTrip.departure_time)} - {selectedTrip.arrival_time ? formatTime(selectedTrip.arrival_time) : 'نامشخص'}</p>
                                )}
                            </div>
                        )}
                        <p className="text-red-600 text-sm mt-3 font-semibold">
                            این عمل غیرقابل بازگشت است!
                        </p>
                    </div>
                    <div className="flex justify-center space-x-3 space-x-reverse">
                        <button
                            onClick={() => {
                                setShowDeleteModal(false);
                                setSelectedTrip(null);
                            }}
                            className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                            disabled={isProcessing}
                        >
                            انصراف
                        </button>
                        <button
                            onClick={() => {
                                if (!selectedTrip || !selectedTrip.id) return;

                                setIsProcessing(true);

                                destroy(`/transport/trips/${selectedTrip.id}`, {
                                    preserveScroll: true,
                                    onSuccess: () => {
                                        setShowDeleteModal(false);
                                        setSelectedTrip(null);
                                        setIsProcessing(false);
                                        showSuccessModal(
                                            'موفقیت',
                                            'سفر با موفقیت حذف شد.',
                                            { duration: 0 }
                                        );
                                        setTimeout(() => {
                                            router.reload();
                                        }, 1000);
                                    },
                                    onError: (errors) => {
                                        setIsProcessing(false);
                                        showErrorModal(
                                            'خطا',
                                            errors.message || 'خطا در حذف سفر. لطفاً دوباره تلاش کنید.',
                                            { duration: 0 }
                                        );
                                    }
                                });
                            }}
                            className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center"
                            disabled={isProcessing}
                        >
                            {isProcessing ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin ml-2"></div>
                                    در حال پردازش...
                                </>
                            ) : (
                                'حذف سفر'
                            )}
                        </button>
                    </div>
                </div>
            </ReusableModal>
        </TransportOperatorLayout>
    );
}


import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { useState, useMemo, useEffect, useRef } from 'react';
import { FaBus, FaCalendarAlt, FaClock, FaMapMarkerAlt, FaTimesCircle, FaExclamationTriangle, FaRedo, FaInfoCircle, FaUndo, FaTrash } from 'react-icons/fa';
import DatePicker from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import ReusableModal from '@/Components/ReusableModal';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSelect from '@/Components/FilterSelect';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import PageActionButton from '@/Components/PageActionButton';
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
    const [isLoading, setIsLoading] = useState(false);
    const { delete: destroy } = useForm();
    const isFirstRender = useRef(true);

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

        router.get('/transport/trips/cancelled', Object.fromEntries(params), {
            preserveState: false,
            onFinish: () => setIsLoading(false),
        });
    };

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timeoutId = setTimeout(() => {
            applyFilters();
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [searchTerm, routeFilter, cancellationTypeFilter, dateFromFilter, dateToFilter]);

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

    const routeOptions = (routes || []).map((route) => ({
        value: String(route.id),
        label: `${route.origin_city?.name || ''} ← ${route.destination_city?.name || ''}`,
    }));

    const cancellationTypeOptions = [
        { value: 'cancelled', label: 'لغو شده' },
        { value: 'recurring', label: 'هروز' },
    ];

    const activeFilterCount = [
        routeFilter !== 'all' ? routeFilter : '',
        cancellationTypeFilter !== 'all' ? cancellationTypeFilter : '',
        dateFromFilter ? 'date_from' : '',
        dateToFilter ? 'date_to' : '',
    ].filter(Boolean).length;

    const resetFilters = () => {
        setSearchTerm('');
        setRouteFilter('all');
        setDateFromFilter(null);
        setDateToFilter(null);
        setCancellationTypeFilter('all');
    };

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

            <ListPage>
                <ListPageHeader
                    title="سفرهای لغو شده"
                    description="سفرهای لغو شده و سفرهای هروز که در تاریخ مشخص ایجاد نشده‌اند"
                    actions={
                        <PageActionButton href="/transport/trips/cancel" icon={FaTimesCircle} variant="danger">
                            لغو کردن سفر
                        </PageActionButton>
                    }
                />

                <StatsGrid>
                    <StatCard title="کل لغو شده‌ها" value={stats?.total_cancelled || 0} icon={FaTimesCircle} color="red" />
                    <StatCard title="سفرهای ایجاد نشده" value={stats?.recurring_missing || 0} icon={FaExclamationTriangle} color="orange" />
                    <StatCard title="تاریخ‌های نامعتبر" value={stats?.recurring_invalid || 0} icon={FaInfoCircle} color="gray" />
                    <StatCard title="مجموع هروز" value={stats?.total_virtual || 0} icon={FaRedo} color="purple" />
                </StatsGrid>

                    <AdvancedFilter
                        searchValue={searchTerm}
                        onSearchChange={setSearchTerm}
                        searchPlaceholder="جستجو بر اساس مسیر، شماره اتوبوس..."
                        onReset={resetFilters}
                        resultCount={filteredTrips.length}
                        activeCount={activeFilterCount}
                    >
                        <FilterSelect
                            label="مسیر"
                            value={routeFilter === 'all' ? '' : routeFilter}
                            onChange={(e) => setRouteFilter(e.target.value || 'all')}
                            options={routeOptions}
                            placeholder="همه مسیرها"
                            icon={FaMapMarkerAlt}
                        />
                        <FilterSelect
                            label="نوع لغو"
                            value={cancellationTypeFilter === 'all' ? '' : cancellationTypeFilter}
                            onChange={(e) => setCancellationTypeFilter(e.target.value || 'all')}
                            options={cancellationTypeOptions}
                            placeholder="همه انواع"
                            icon={FaTimesCircle}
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
            </ListPage>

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


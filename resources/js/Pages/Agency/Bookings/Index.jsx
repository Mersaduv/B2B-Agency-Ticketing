import React, { useState, useEffect, useRef } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSearchInput from '@/Components/FilterSearchInput';
import FilterSelect from '@/Components/FilterSelect';
import ModernPagination from '@/Components/ModernPagination';
import DatePicker from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import {
    Calendar,
    Users,
    DollarSign,
    TrendingUp,
    Plus,
    Search,
    Filter,
    Download,
    Eye,
    CheckCircle,
    XCircle,
    Clock,
    MapPin,
    CreditCard,
    FileText
} from 'lucide-react';
import { FaCalendarAlt } from 'react-icons/fa';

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

export default function BookingsIndex({ stats, bookings, filters, statusOptions, paymentStatusOptions, bookingTypeOptions }) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [paymentStatus, setPaymentStatus] = useState(filters.payment_status || '');
    const [bookingType, setBookingType] = useState(filters.booking_type || '');
    const [dateFrom, setDateFrom] = useState(filters.date_from ? new Date(filters.date_from) : null);
    const [dateTo, setDateTo] = useState(filters.date_to ? new Date(filters.date_to) : null);
    const [sortBy, setSortBy] = useState(filters.sort_by || 'created_at');
    const [sortOrder, setSortOrder] = useState(filters.sort_order || 'desc');
    const [isLoading, setIsLoading] = useState(false);
    const isFirstRender = useRef(true);

    // Auto-apply filters with debounce
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timeoutId = setTimeout(() => {
            applyFilters();
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [search, status, paymentStatus, bookingType, dateFrom, dateTo, sortBy, sortOrder]);

    const applyFilters = () => {
        setIsLoading(true);

        const params = {};
        if (search) params.search = search;
        if (status && status !== '') params.status = status;
        if (paymentStatus && paymentStatus !== '') params.payment_status = paymentStatus;
        if (bookingType && bookingType !== '') params.booking_type = bookingType;

        // Handle dateFromFilter - convert to Date object if it's a DateObject from DatePicker
        if (dateFrom) {
            let dateFromValue = dateFrom;
            if (dateFrom && typeof dateFrom === 'object' && 'toDate' in dateFrom) {
                dateFromValue = dateFrom.toDate();
            } else if (dateFrom instanceof Date) {
                dateFromValue = dateFrom;
            }
            if (dateFromValue instanceof Date) {
                params.date_from = dateFromValue.toISOString().split('T')[0];
            }
        }

        // Handle dateToFilter - convert to Date object if it's a DateObject from DatePicker
        if (dateTo) {
            let dateToValue = dateTo;
            if (dateTo && typeof dateTo === 'object' && 'toDate' in dateTo) {
                dateToValue = dateTo.toDate();
            } else if (dateTo instanceof Date) {
                dateToValue = dateTo;
            }
            if (dateToValue instanceof Date) {
                params.date_to = dateToValue.toISOString().split('T')[0];
            }
        }

        if (sortBy) params.sort_by = sortBy;
        if (sortOrder) params.sort_order = sortOrder;

        router.get(route('agency.bookings.index'), params, {
            preserveState: true,
            replace: true,
            onFinish: () => setIsLoading(false)
        });
    };

    const resetFilters = () => {
        setSearch('');
        setStatus('');
        setPaymentStatus('');
        setBookingType('');
        setDateFrom('');
        setDateTo('');
        setSortBy('created_at');
        setSortOrder('desc');
    };

    const statusColors = {
        pending: 'bg-yellow-100 text-yellow-800',
        confirmed: 'bg-green-100 text-green-800',
        cancelled: 'bg-red-100 text-red-800',
        completed: 'bg-blue-100 text-blue-800',
    };

    const paymentStatusColors = {
        pending: 'bg-yellow-100 text-yellow-800',
        paid: 'bg-green-100 text-green-800',
        failed: 'bg-red-100 text-red-800',
        refunded: 'bg-blue-100 text-blue-800',
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'confirmed':
                return <CheckCircle className="w-4 h-4" />;
            case 'cancelled':
                return <XCircle className="w-4 h-4" />;
            case 'pending':
                return <Clock className="w-4 h-4" />;
            default:
                return <CheckCircle className="w-4 h-4" />;
        }
    };

    const formatCurrency = (amount) => {
        if (amount === null || amount === undefined || isNaN(amount)) {
            return '0';
        }
        return new Intl.NumberFormat('fa-IR').format(Number(amount));
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <AgencyLayout>
            <Head title="Bookings Dashboard" />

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

            <div className="space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">داشبورد بلیت‌ها</h1>
                        <p className="text-gray-600 mt-1">مدیریت بلیت‌ها و رزروهای شما</p>
                    </div>
                    <div className="flex space-x-3 space-x-reverse">
                        <Button className="flex items-center gap-2" onClick={() => router.get('/agency/bookings/create')}>
                            <Plus className="w-4 h-4 mr-2" />
                            <span className="">صدور بلیت جدید</span>
                        </Button>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <Users className="w-6 h-6 text-blue-600" />
                                </div>
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">کل بلیت‌ها</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.total_bookings}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <div className="p-2 bg-green-100 rounded-lg">
                                    <CheckCircle className="w-6 h-6 text-green-600" />
                                </div>
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">تایید شده</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.confirmed_bookings}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <div className="p-2 bg-yellow-100 rounded-lg">
                                    <Clock className="w-6 h-6 text-yellow-600" />
                                </div>
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">در انتظار</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.pending_bookings}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <div className="p-2 bg-green-100 rounded-lg">
                                    <DollarSign className="w-6 h-6 text-green-600" />
                                </div>
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">کل درآمد</p>
                                    <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.total_revenue)}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Advanced Filters */}
                <AdvancedFilter
                    onReset={resetFilters}
                    resultCount={bookings?.total || 0}
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {/* Search Field */}
                        <FilterSearchInput
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="نام، کد PNR، شماره تلفن..."
                            delay={300}
                        />

                        {/* Status Filter */}
                        <FilterSelect
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            options={statusOptions}
                            placeholder="همه وضعیت‌ها"
                            icon={CheckCircle}
                            delay={400}
                        />

                        {/* Payment Status Filter */}
                        <FilterSelect
                            value={paymentStatus}
                            onChange={(e) => setPaymentStatus(e.target.value)}
                            options={paymentStatusOptions}
                            placeholder="همه وضعیت‌های پرداخت"
                            icon={CreditCard}
                            delay={500}
                        />

                        {/* Booking Type Filter */}
                        <FilterSelect
                            value={bookingType}
                            onChange={(e) => setBookingType(e.target.value)}
                            options={bookingTypeOptions}
                            placeholder="همه انواع بلیت"
                            icon={FileText}
                            delay={600}
                        />
                    </div>

                    {/* Date Range Filters */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                        <div className="space-y-2">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                از تاریخ
                            </label>
                            <div className="relative group">
                                <DatePicker
                                    portal
                                    value={dateFrom}
                                    onChange={setDateFrom}
                                    calendar={persian}
                                    locale={afghanPersianLocale}
                                    calendarPosition="bottom-center"
                                    className="w-full"
                                    inputClass="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 cursor-pointer text-right"
                                    placeholder="انتخاب"
                                    title="تاریخ شروع جستجو را انتخاب کنید"
                                    format="YYYY/MM/DD"
                                    editable={false}
                                    showOtherDays={true}
                                    highlightToday={true}
                                    style={{ zIndex: 99999 }}
                                />
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                                    <FaCalendarAlt className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                                </div>
                                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none z-10">
                                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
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
                                    value={dateTo}
                                    onChange={setDateTo}
                                    calendar={persian}
                                    locale={afghanPersianLocale}
                                    calendarPosition="bottom-center"
                                    className="w-full"
                                    inputClass="w-full pr-12 pl-4 py-3 border border-blue-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-300 transition-all duration-200 from-white to-blue-50 hover:border-blue-400 cursor-pointer shadow-sm hover:shadow-md text-right"
                                    placeholder="انتخاب"
                                    title="تاریخ پایان جستجو را انتخاب کنید"
                                    format="YYYY/MM/DD"
                                    editable={false}
                                    showOtherDays={true}
                                    highlightToday={true}
                                    minDate={dateFrom}
                                    style={{ zIndex: 99999 }}
                                />
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                                    <FaCalendarAlt className="h-4 w-4 text-gray-400 group-focus-within:text-blue-600 transition-colors" />
                                </div>
                                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none z-10">
                                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                </div>
                            </div>
                        </div>
                    </div>
                </AdvancedFilter>

                {/* Bookings Table */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 relative overflow-hidden">
                    {isLoading && (
                        <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center z-20 backdrop-blur-sm">
                            <div className="flex flex-col items-center space-y-4">
                                <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
                                <p className="text-sm font-medium text-gray-600">در حال بارگذاری...</p>
                            </div>
                        </div>
                    )}

                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                                <tr>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                        <div className="flex items-center space-x-2 space-x-reverse">
                                            <Users className="w-4 h-4 text-gray-500" />
                                            <span>مسافر</span>
                                        </div>
                                    </th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                        <div className="flex items-center space-x-2 space-x-reverse">
                                            <MapPin className="w-4 h-4 text-gray-500" />
                                            <span>مسیر</span>
                                        </div>
                                    </th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                        <div className="flex items-center space-x-2 space-x-reverse">
                                            <CheckCircle className="w-4 h-4 text-gray-500" />
                                            <span>وضعیت</span>
                                        </div>
                                    </th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                        <div className="flex items-center space-x-2 space-x-reverse">
                                            <CreditCard className="w-4 h-4 text-gray-500" />
                                            <span>پرداخت</span>
                                        </div>
                                    </th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                        <div className="flex items-center space-x-2 space-x-reverse">
                                            <DollarSign className="w-4 h-4 text-gray-500" />
                                            <span>مبلغ</span>
                                        </div>
                                    </th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                        <div className="flex items-center space-x-2 space-x-reverse">
                                            <Calendar className="w-4 h-4 text-gray-500" />
                                            <span>تاریخ</span>
                                        </div>
                                    </th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                        <span>عملیات</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {bookings?.data && bookings.data.length > 0 ? (
                                    bookings.data.map((booking, index) => (
                                        <tr key={booking.id} className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                                            <td className="px-6 py-5 border-l border-gray-100">
                                                <div className="flex items-center space-x-3 space-x-reverse">
                                                    <div className="flex-shrink-0">
                                                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                                                            <span className="text-white font-semibold text-sm">
                                                                {booking.passenger_name?.charAt(0).toUpperCase() || 'P'}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="text-sm font-semibold text-gray-900 truncate">
                                                            {booking.group_size > 1 ?
                                                                `${booking.passenger_name.replace(/\s-\sمسافر\s\d+/, '')} (${booking.group_size} نفر)` :
                                                                booking.passenger_name
                                                            }
                                                        </div>
                                                        <div className="text-xs text-gray-500 mt-1">
                                                            PNR: {booking.pnr_code}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5 border-l border-gray-100">
                                                <div className="text-sm">
                                                    <div className="font-medium text-gray-900">
                                                        {booking.trip?.route?.origin_city?.name || booking.trip?.route?.origin || 'نامشخص'}
                                                    </div>
                                                    <div className="text-gray-500 text-xs">به</div>
                                                    <div className="font-medium text-gray-900">
                                                        {booking.trip?.route?.destination_city?.name || booking.trip?.route?.destination || 'نامشخص'}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-5 border-l border-gray-100">
                                                <Badge className={statusColors[booking.status]}>
                                                    {booking.status === 'pending' ? 'در انتظار' :
                                                     booking.status === 'confirmed' ? 'تایید شده' :
                                                     booking.status === 'cancelled' ? 'لغو شده' :
                                                     booking.status === 'completed' ? 'تکمیل شده' :
                                                     booking.status}
                                                </Badge>
                                            </td>
                                            <td className="px-6 py-5 border-l border-gray-100">
                                                <Badge className={paymentStatusColors[booking.payment_status]}>
                                                    {booking.payment_status === 'pending' ? 'در انتظار' :
                                                     booking.payment_status === 'paid' ? 'پرداخت شده' :
                                                     booking.payment_status === 'failed' ? 'ناموفق' :
                                                     booking.payment_status === 'refunded' ? 'بازگشتی' :
                                                     booking.payment_status}
                                                </Badge>
                                            </td>
                                            <td className="px-6 py-5 border-l border-gray-100">
                                                <div className="text-sm font-semibold text-gray-900">
                                                    {formatCurrency(booking.display_amount || booking.final_amount)} افغانی
                                                </div>
                                            </td>
                                            <td className="px-6 py-5 border-l border-gray-100">
                                                <div className="text-sm text-gray-600">
                                                    {formatDate(booking.booking_date)}
                                                </div>
                                            </td>
                                            <td className="px-6 py-5">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => router.get(`/agency/bookings/${booking.id}`)}
                                                    className="inline-flex items-center px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all duration-200"
                                                >
                                                    <Eye className="w-4 h-4 ml-2" />
                                                    مشاهده
                                                </Button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="7" className="px-6 py-16 text-center">
                                            <div className="flex flex-col items-center space-y-4">
                                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                                                    <Users className="w-8 h-8 text-gray-400" />
                                                </div>
                                                <div className="text-center">
                                                    <p className="text-lg font-semibold text-gray-900">هیچ بلیتی یافت نشد</p>
                                                    <p className="text-sm text-gray-600 mt-2">لطفاً فیلترهای جستجو را تغییر دهید یا بلیت جدیدی صادر کنید</p>
                                                </div>
                                                <Button
                                                    onClick={() => router.get('/agency/bookings/create')}
                                                    className="mt-4"
                                                >
                                                    <Plus className="w-4 h-4 mr-2" />
                                                    صدور بلیت جدید
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {bookings?.data && bookings.data.length > 0 && (
                        <div className="px-6 py-4 border-t border-gray-200">
                            <ModernPagination
                                links={bookings.links}
                                meta={bookings.meta}
                            />
                        </div>
                    )}
                </div>
            </div>
        </AgencyLayout>
    );
}

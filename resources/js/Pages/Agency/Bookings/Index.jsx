import React, { useState, useEffect, useRef } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import PageActionButton from '@/Components/PageActionButton';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSelect from '@/Components/FilterSelect';
import ModernPagination from '@/Components/ModernPagination';
import DatePicker from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import {
    Calendar,
    Users,
    DollarSign,
    Plus,
    Eye,
    CheckCircle,
    XCircle,
    Clock,
    MapPin,
    CreditCard,
    FileText
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/Utils/formatters';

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

    const activeFilterCount = [status, paymentStatus, bookingType, dateFrom, dateTo].filter(Boolean).length;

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
        setStatus('');
        setPaymentStatus('');
        setBookingType('');
        setDateFrom(null);
        setDateTo(null);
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

            <ListPage>
                <ListPageHeader
                    title="داشبورد بلیت‌ها"
                    description="مدیریت بلیت‌ها و رزروهای شما"
                    actions={
                        <PageActionButton onClick={() => router.get('/agency/bookings/create')} icon={Plus}>
                            صدور بلیت جدید
                        </PageActionButton>
                    }
                />

                <StatsGrid>
                    <StatCard title="کل بلیت‌ها" value={stats.total_bookings} icon={Users} color="blue" />
                    <StatCard title="تایید شده" value={stats.confirmed_bookings} icon={CheckCircle} color="green" />
                    <StatCard title="در انتظار" value={stats.pending_bookings} icon={Clock} color="yellow" />
                    <StatCard title="کل درآمد" value={formatCurrency(stats.total_revenue)} icon={DollarSign} color="emerald" />
                </StatsGrid>

                {/* Advanced Filters */}
                <AdvancedFilter
                    searchValue={search}
                    onSearchChange={setSearch}
                    searchPlaceholder="نام، کد PNR، شماره تلفن..."
                    onReset={resetFilters}
                    resultCount={bookings?.total || 0}
                    activeCount={activeFilterCount}
                >
                    <FilterSelect
                        label="وضعیت"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        options={statusOptions}
                        placeholder="همه وضعیت‌ها"
                        icon={CheckCircle}
                    />

                    <FilterSelect
                        label="وضعیت پرداخت"
                        value={paymentStatus}
                        onChange={(e) => setPaymentStatus(e.target.value)}
                        options={paymentStatusOptions}
                        placeholder="همه وضعیت‌های پرداخت"
                        icon={CreditCard}
                    />

                    <FilterSelect
                        label="نوع بلیت"
                        value={bookingType}
                        onChange={(e) => setBookingType(e.target.value)}
                        options={bookingTypeOptions}
                        placeholder="همه انواع بلیت"
                        icon={FileText}
                    />

                    <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-gray-600">از تاریخ</label>
                        <DatePicker
                            portal
                            value={dateFrom}
                            onChange={setDateFrom}
                            calendar={persian}
                            locale={afghanPersianLocale}
                            calendarPosition="bottom-center"
                            className="w-full"
                            inputClass="w-full pr-4 pl-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 cursor-pointer text-right"
                            placeholder="انتخاب"
                            title="تاریخ شروع جستجو را انتخاب کنید"
                            format="YYYY/MM/DD"
                            editable={false}
                            showOtherDays={true}
                            highlightToday={true}
                            style={{ zIndex: 99999 }}
                        />
                    </div>

                    <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-gray-600">تا تاریخ</label>
                        <DatePicker
                            portal
                            value={dateTo}
                            onChange={setDateTo}
                            calendar={persian}
                            locale={afghanPersianLocale}
                            calendarPosition="bottom-center"
                            className="w-full"
                            inputClass="w-full pr-4 pl-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 cursor-pointer text-right"
                            placeholder="انتخاب"
                            title="تاریخ پایان جستجو را انتخاب کنید"
                            format="YYYY/MM/DD"
                            editable={false}
                            showOtherDays={true}
                            highlightToday={true}
                            minDate={dateFrom}
                            style={{ zIndex: 99999 }}
                        />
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
                                                    {formatCurrency(booking.display_amount || booking.final_amount)}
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
            </ListPage>
        </AgencyLayout>
    );
}

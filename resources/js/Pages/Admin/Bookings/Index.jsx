import React, { useState, useEffect, useRef } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Card, CardContent } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Input } from '@/Components/ui/input';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSearchInput from '@/Components/FilterSearchInput';
import FilterSelect from '@/Components/FilterSelect';
import ModernPagination from '@/Components/ModernPagination';
import {
    Calendar, Users, DollarSign, TrendingUp, Download, Eye,
    CheckCircle, Clock, Building2, Ticket, BadgeCheck, RefreshCw, Package
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/Utils/formatters';

export default function BookingsIndex({ 
    stats, bookings, agencies, companies, filters, 
    statusOptions, paymentStatusOptions, bookingTypeOptions 
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [agencyId, setAgencyId] = useState(filters.agency_id || '');
    const [status, setStatus] = useState(filters.status || '');
    const [paymentStatus, setPaymentStatus] = useState(filters.payment_status || '');
    const [bookingType, setBookingType] = useState(filters.booking_type || '');
    const [companyId, setCompanyId] = useState(filters.company_id || '');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const [isLoading, setIsLoading] = useState(false);
    const isFirstRender = useRef(true);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        const timeoutId = setTimeout(() => applyFilters(), 500);
        return () => clearTimeout(timeoutId);
    }, [search, agencyId, status, paymentStatus, bookingType, companyId, dateFrom, dateTo]);

    const applyFilters = () => {
        setIsLoading(true);
        const params = {};
        if (search) params.search = search;
        if (agencyId) params.agency_id = agencyId;
        if (status) params.status = status;
        if (paymentStatus) params.payment_status = paymentStatus;
        if (bookingType) params.booking_type = bookingType;
        if (companyId) params.company_id = companyId;
        if (dateFrom) params.date_from = dateFrom;
        if (dateTo) params.date_to = dateTo;

        router.get(route('admin.bookings.index'), params, {
            preserveState: true,
            replace: true,
            onFinish: () => setIsLoading(false)
        });
    };

    const resetFilters = () => {
        setSearch(''); setAgencyId(''); setStatus(''); setPaymentStatus('');
        setBookingType(''); setCompanyId(''); setDateFrom(''); setDateTo('');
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

    // const formatCurrency = (amount) => {
    //     return new Intl.NumberFormat('fa-IR').format(Number(amount || 0));
    // };

    // const formatDate = (date) => {
    //     return new Date(date).toLocaleDateString('fa-IR');
    // };

    return (
        <AdminLayout>
            <Head title="همه بلیت‌ها" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">همه بلیت‌ها</h1>
                        <p className="text-gray-600 mt-1">مدیریت جامع تمام بلیت‌های صادر شده</p>
                    </div>
                </div>

                {/* Statistics */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                    <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-blue-700">کل بلیت‌ها</p>
                                    <p className="text-2xl font-bold text-blue-900">{formatCurrency(stats.total_bookings)}</p>
                                </div>
                                <div className="p-3 bg-blue-200 rounded-lg">
                                    <Ticket className="w-6 h-6 text-blue-700" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-green-700">کل درآمد</p>
                                    <p className="text-xl font-bold text-green-900">{formatCurrency(stats.total_revenue)}</p>
                                </div>
                                <div className="p-3 bg-green-200 rounded-lg">
                                    <DollarSign className="w-6 h-6 text-green-700" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-yellow-700">در انتظار</p>
                                    <p className="text-2xl font-bold text-yellow-900">{formatCurrency(stats.pending_bookings)}</p>
                                </div>
                                <div className="p-3 bg-yellow-200 rounded-lg">
                                    <Clock className="w-6 h-6 text-yellow-700" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100 border-emerald-200">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-emerald-700">تایید شده</p>
                                    <p className="text-2xl font-bold text-emerald-900">{formatCurrency(stats.confirmed_bookings)}</p>
                                </div>
                                <div className="p-3 bg-emerald-200 rounded-lg">
                                    <BadgeCheck className="w-6 h-6 text-emerald-700" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-purple-700">درآمد امروز</p>
                                    <p className="text-xl font-bold text-purple-900">{formatCurrency(stats.today_revenue)}</p>
                                </div>
                                <div className="p-3 bg-purple-200 rounded-lg">
                                    <TrendingUp className="w-6 h-6 text-purple-700" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-gradient-to-br from-indigo-50 to-indigo-100 border-indigo-200">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-indigo-700">رزرو گروهی</p>
                                    <p className="text-2xl font-bold text-indigo-900">{formatCurrency(stats.group_bookings)}</p>
                                </div>
                                <div className="p-3 bg-indigo-200 rounded-lg">
                                    <Users className="w-6 h-6 text-indigo-700" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Filters */}
                <AdvancedFilter onReset={resetFilters} resultCount={bookings?.total || 0}>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <FilterSearchInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جستجو..." delay={300} />
                        <FilterSelect value={agencyId} onChange={(e) => setAgencyId(e.target.value)} 
                            options={agencies.map(a => ({ value: a.id, label: a.name }))} placeholder="همه آژانس‌ها" icon={Building2} delay={400} />
                        <FilterSelect value={status} onChange={(e) => setStatus(e.target.value)} options={statusOptions} placeholder="همه وضعیت‌ها" icon={CheckCircle} delay={400} />
                        <FilterSelect value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} options={paymentStatusOptions} placeholder="وضعیت پرداخت" icon={DollarSign} delay={500} />
                        <FilterSelect value={bookingType} onChange={(e) => setBookingType(e.target.value)} options={bookingTypeOptions} placeholder="نوع رزرو" icon={Ticket} delay={600} />
                        <FilterSelect value={companyId} onChange={(e) => setCompanyId(e.target.value)} 
                            options={companies.map(c => ({ value: c.id, label: c.name }))} placeholder="همه شرکت‌ها" icon={Package} delay={700} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">از تاریخ</label>
                            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} 
                                className="w-full pr-4 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">تا تاریخ</label>
                            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} 
                                className="w-full pr-4 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
                        </div>
                    </div>
                </AdvancedFilter>

                {/* Table */}
                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                    {isLoading && (
                        <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center z-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
                        </div>
                    )}

                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                                <tr>
                                    {['PNR', 'مسافر', 'آژانس', 'مسیر', 'صندلی', 'وضعیت', 'پرداخت', 'مبلغ', 'تاریخ', 'عملیات'].map((header, i) => (
                                        <th key={i} className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase border-l border-gray-200">
                                            {header}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {bookings?.data?.length > 0 ? bookings.data.map((booking, index) => (
                                    <tr key={booking.id} className={`hover:bg-blue-50 transition-all ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                                        <td className="px-6 py-5 border-l border-gray-100">
                                            <div className="text-sm font-bold text-blue-600">{booking.pnr_code}</div>
                                            <div className="text-xs text-gray-500">{booking.booking_reference}</div>
                                        </td>
                                        <td className="px-6 py-5 border-l border-gray-100">
                                            <div className="text-sm font-semibold text-gray-900">
                                                {booking.passenger_name}
                                                {booking.group_size > 1 && <Badge className="mr-2 bg-purple-100 text-purple-800">{booking.group_size} نفر</Badge>}
                                            </div>
                                            <div className="text-xs text-gray-500">{booking.passenger_phone}</div>
                                        </td>
                                        <td className="px-6 py-5 border-l border-gray-100">
                                            <div className="text-sm font-medium text-gray-900">{booking.agency?.name || 'N/A'}</div>
                                        </td>
                                        <td className="px-6 py-5 border-l border-gray-100">
                                            <div className="text-sm font-medium text-gray-900">{booking.trip?.route?.origin || 'نامشخص'}</div>
                                            <div className="text-xs text-gray-500">↓</div>
                                            <div className="text-sm font-medium text-gray-900">{booking.trip?.route?.destination || 'نامشخص'}</div>
                                        </td>
                                        <td className="px-6 py-5 border-l border-gray-100">
                                            <div className="text-sm font-medium">
                                                {booking.seat_numbers?.length > 0 ? booking.seat_numbers.join(', ') : 'N/A'}
                                            </div>
                                        </td>
                                        <td className="px-6 py-5 border-l border-gray-100">
                                            <Badge className={statusColors[booking.status]}>
                                                {booking.status === 'pending' ? 'در انتظار' :
                                                 booking.status === 'confirmed' ? 'تایید' :
                                                 booking.status === 'cancelled' ? 'لغو' :
                                                 booking.status === 'completed' ? 'تکمیل' : booking.status}
                                            </Badge>
                                        </td>
                                        <td className="px-6 py-5 border-l border-gray-100">
                                            <Badge className={paymentStatusColors[booking.payment_status]}>
                                                {booking.payment_status === 'pending' ? 'در انتظار' :
                                                 booking.payment_status === 'paid' ? 'پرداخت' :
                                                 booking.payment_status === 'failed' ? 'ناموفق' :
                                                 booking.payment_status === 'refunded' ? 'بازگشتی' : booking.payment_status}
                                            </Badge>
                                        </td>
                                        <td className="px-6 py-5 border-l border-gray-100">
                                            <div className="text-sm font-semibold text-gray-900">{formatCurrency(booking.final_amount)}</div>
                                        </td>
                                        <td className="px-6 py-5 border-l border-gray-100">
                                            <div className="text-sm text-gray-600">{formatDate(booking.booking_date)}</div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <Button variant="outline" size="sm" 
                                                onClick={() => router.get(`/admin/bookings/${booking.id}`)}
                                                className="text-blue-600 bg-blue-50 hover:bg-blue-100">
                                                <Eye className="w-4 h-4 ml-2" />مشاهده
                                            </Button>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan="10" className="px-6 py-16 text-center">
                                            <div className="flex flex-col items-center space-y-4">
                                                <Ticket className="w-16 h-16 text-gray-300" />
                                                <p className="text-lg font-semibold text-gray-900">هیچ بلیتی یافت نشد</p>
                                                <p className="text-sm text-gray-600">لطفاً فیلترهای جستجو را تغییر دهید</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {bookings?.data?.length > 0 && (
                        <div className="px-6 py-4 border-t border-gray-200">
                            <ModernPagination links={bookings.links} meta={bookings.meta} />
                        </div>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}

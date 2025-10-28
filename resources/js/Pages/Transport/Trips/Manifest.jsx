import React, { useState, useRef } from 'react';
import { Head, router } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import {
    FileText,
    Download,
    Printer,
    Bus,
    Calendar,
    Clock,
    MapPin,
    User,
    Phone,
    CreditCard,
    CheckCircle,
    XCircle,
    AlertCircle,
    Users,
    ArrowRight,
    RefreshCw,
    ArrowLeft
} from 'lucide-react';
import { useReactToPrint } from 'react-to-print';
import { formatCurrency, formatDate } from '@/Utils/formatters';

export default function Manifest({ trip }) {
    const printRef = useRef();
    const [loading, setLoading] = useState(false);

    // بررسی اینکه آیا trip وجود دارد
    if (!trip) {
        return (
            <TransportOperatorLayout>
                <Head title="خطا" />
                <div className="container mx-auto p-6">
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                        <strong className="font-bold">خطا!</strong>
                        <span className="block sm:inline"> اطلاعات سفر یافت نشد.</span>
                    </div>
                </div>
            </TransportOperatorLayout>
        );
    }

    // جمع‌آوری تمام بلیط‌های صادر شده برای این سفر
    const bookings = trip.bookings || [];
    
    // محاسبه آمار
    const stats = {
        total: bookings.length,
        confirmed: bookings.filter(b => b.status === 'confirmed').length,
        pending: bookings.filter(b => b.status === 'pending').length,
        cancelled: bookings.filter(b => b.status === 'cancelled').length,
        revenue: bookings
            .filter(b => b.status === 'confirmed')
            .reduce((sum, b) => sum + parseFloat(b.final_amount || 0), 0)
    };

    // Format date function
    // const formatDate = (dateString) => {
    //     if (!dateString) return 'نامشخص';
    //     try {
    //         return new Date(dateString).toLocaleDateString('fa-IR');
    //     } catch (e) {
    //         return dateString;
    //     }
    // };

    // // Format time function
    const formatTime = (timeString) => {
        if (!timeString) return 'نامشخص';
        return timeString;
    };

    // Handle print
    const handlePrint = useReactToPrint({
        content: () => printRef.current,
    });

    // Get status badge
    const getStatusBadge = (status) => {
        const statusConfig = {
            confirmed: { label: 'تأیید شده', color: 'bg-green-100 text-green-800' },
            pending: { label: 'در انتظار', color: 'bg-yellow-100 text-yellow-800' },
            cancelled: { label: 'لغو شده', color: 'bg-red-100 text-red-800' },
            completed: { label: 'تکمیل شده', color: 'bg-blue-100 text-blue-800' }
        };

        const config = statusConfig[status] || { label: 'نامشخص', color: 'bg-gray-100 text-gray-800' };

        return (
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
                {config.label}
            </span>
        );
    };

    // Get payment status badge
    const getPaymentBadge = (paymentStatus) => {
        const paymentConfig = {
            completed: { label: 'پرداخت شده', color: 'bg-green-100 text-green-800' },
            pending: { label: 'در انتظار', color: 'bg-yellow-100 text-yellow-800' },
            failed: { label: 'ناموفق', color: 'bg-red-100 text-red-800' }
        };

        const config = paymentConfig[paymentStatus] || { label: 'نامشخص', color: 'bg-gray-100 text-gray-800' };

        return (
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
                {config.label}
            </span>
        );
    };

    return (
        <TransportOperatorLayout>
            <Head title={`مانیفست سفر ${trip.trip_code || trip.id}`} />

            <div className="container mx-auto p-6 space-y-6" dir="rtl">
                {/* Header Section */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                            <FileText className="w-8 h-8 text-blue-600" />
                            مانیفست سفر
                        </h1>
                        <p className="text-gray-600 mt-2">
                            لیست کامل مسافران و اطلاعات سفر
                        </p>
                    </div>
                    
                    <div className="flex gap-3">
                        <Button
                            variant="outline"
                            onClick={handlePrint}
                            className="flex items-center gap-2"
                        >
                            <Printer className="w-4 h-4" />
                            چاپ مانیفست
                        </Button>
                        <Button
                            className="flex items-center gap-2"
                            onClick={handlePrint}
                        >
                            <Download className="w-4 h-4" />
                            دانلود PDF
                        </Button>
                    </div>
                </div>

                {/* Statistics Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-600">کل مسافران</p>
                                    <p className="text-2xl font-bold text-blue-600">
                                        {stats.total}
                                    </p>
                                </div>
                                <Users className="w-10 h-10 text-blue-500" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-600">تأیید شده</p>
                                    <p className="text-2xl font-bold text-green-600">
                                        {stats.confirmed}
                                    </p>
                                </div>
                                <CheckCircle className="w-10 h-10 text-green-500" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-600">در انتظار</p>
                                    <p className="text-2xl font-bold text-yellow-600">
                                        {stats.pending}
                                    </p>
                                </div>
                                <AlertCircle className="w-10 h-10 text-yellow-500" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-600">درآمد کل</p>
                                    <p className="text-2xl font-bold text-purple-600">
                                        {formatCurrency(stats.revenue)}
                                    </p>
                                </div>
                                <CreditCard className="w-10 h-10 text-purple-500" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Trip Information Card */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Bus className="w-5 h-5" />
                            اطلاعات سفر
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            <div className="flex items-start gap-3">
                                <FileText className="w-5 h-5 text-gray-400 mt-1" />
                                <div>
                                    <p className="text-sm text-gray-600">کد سفر</p>
                                    <p className="font-semibold text-gray-900">{trip.trip_code || 'نامشخص'}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <MapPin className="w-5 h-5 text-gray-400 mt-1" />
                                <div>
                                    <p className="text-sm text-gray-600">مسیر</p>
                                    <p className="font-semibold text-gray-900 flex items-center gap-2">
                                        {trip.route?.origin_city?.name || trip.route?.origin || 'نامشخص'}
                                        <ArrowLeft className="w-4 h-4" />
                                        {trip.route?.destination_city?.name || trip.route?.destination || 'نامشخص'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <Calendar className="w-5 h-5 text-gray-400 mt-1" />
                                <div>
                                    <p className="text-sm text-gray-600">تاریخ حرکت</p>
                                    <p className="font-semibold text-gray-900">{formatDate(trip.departure_date)}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <Clock className="w-5 h-5 text-gray-400 mt-1" />
                                <div>
                                    <p className="text-sm text-gray-600">ساعت حرکت</p>
                                    <p className="font-semibold text-gray-900">{formatTime(trip.departure_time)}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <Bus className="w-5 h-5 text-gray-400 mt-1" />
                                <div>
                                    <p className="text-sm text-gray-600">نوع اتوبوس</p>
                                    <p className="font-semibold text-gray-900">{trip.bus_type || 'نامشخص'}</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <Bus className="w-5 h-5 text-gray-400 mt-1" />
                                <div>
                                    <p className="text-sm text-gray-600">شماره اتوبوس</p>
                                    <p className="font-semibold text-gray-900">{trip.bus_number || 'نامشخص'}</p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Passengers Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="w-5 h-5" />
                            لیست مسافران ({bookings.length} نفر)
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {bookings.length === 0 ? (
                            <div className="text-center py-12">
                                <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                                <p className="text-gray-600 text-lg">هیچ مسافری برای این سفر ثبت نشده است</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className="bg-gray-50 border-b-2 border-gray-200">
                                        <tr>
                                            <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">ردیف</th>
                                            <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">شماره بلیط (PNR)</th>
                                            <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">نام مسافر</th>
                                            <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">شماره تماس</th>
                                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">صندلی(ها)</th>
                                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">تعداد</th>
                                            <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">آژانس</th>
                                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">وضعیت بلیط</th>
                                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">وضعیت پرداخت</th>
                                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">مبلغ (AFN)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {bookings.map((booking, index) => (
                                            <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-4 py-4 text-sm text-gray-900">{index + 1}</td>
                                                <td className="px-4 py-4">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-medium text-blue-600">
                                                            {booking.pnr_code || booking.pnr || 'نامشخص'}
                                                        </span>
                                                        <span className="text-xs text-gray-500">
                                                            {booking.booking_reference}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <User className="w-4 h-4 text-gray-400" />
                                                        <span className="text-sm font-medium text-gray-900">
                                                            {booking.passenger_name}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <Phone className="w-4 h-4 text-gray-400" />
                                                        <span className="text-sm text-gray-700" dir="ltr">
                                                            {booking.passenger_phone}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 text-center">
                                                    <div className="flex flex-wrap gap-1 justify-center">
                                                        {booking.all_seats && booking.all_seats.length > 0 ? (
                                                            booking.all_seats.map((seat, idx) => (
                                                                <Badge key={idx} variant="outline" className="font-mono">
                                                                    {seat}
                                                                </Badge>
                                                            ))
                                                        ) : (
                                                            <Badge variant="outline" className="font-mono">
                                                                {booking.trip_seat?.seat_no || booking.seat?.seat_number || booking.seat_display || 'نامشخص'}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 text-center">
                                                    {booking.group_size > 1 ? (
                                                        <Badge className="bg-purple-100 text-purple-800 border-purple-300">
                                                            {booking.group_size} صندلی
                                                        </Badge>
                                                    ) : (
                                                        <span className="text-sm text-gray-500">1</span>
                                                    )}
                                                </td>
                                                <td className="px-4 py-4 text-sm text-gray-700">
                                                    {booking.agency?.agency_name || booking.agency?.name || 'نامشخص'}
                                                </td>
                                                <td className="px-4 py-4 text-center">
                                                    {getStatusBadge(booking.status)}
                                                </td>
                                                <td className="px-4 py-4 text-center">
                                                    {getPaymentBadge(booking.payment_status)}
                                                </td>
                                                <td className="px-4 py-4 text-center">
                                                    <span className="text-sm font-semibold text-gray-900">
                                                        {formatCurrency(booking.final_amount || 0)}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Printable Manifest - Hidden on screen */}
                <div className="hidden print:block" ref={printRef}>
                    <div className="p-8" dir="rtl">
                        {/* Print Header */}
                        <div className="text-center mb-8 border-b-2 border-gray-800 pb-6">
                            <h1 className="text-4xl font-bold mb-2">مانیفست سفر</h1>
                            <p className="text-lg text-gray-700">کد سفر: {trip.trip_code || trip.id}</p>
                            <p className="text-sm text-gray-600 mt-2">تاریخ چاپ: {new Date().toLocaleDateString('fa-IR')}</p>
                        </div>

                        {/* Print Trip Info */}
                        <div className="mb-6 grid grid-cols-2 gap-4 text-sm">
                            <div>
                                <strong>مسیر:</strong> {trip.route?.origin_city?.name || 'نامشخص'} به {trip.route?.destination_city?.name || 'نامشخص'}
                            </div>
                            <div>
                                <strong>تاریخ حرکت:</strong> {formatDate(trip.departure_date)}
                            </div>
                            <div>
                                <strong>ساعت حرکت:</strong> {formatTime(trip.departure_time)}
                            </div>
                            <div>
                                <strong>نوع اتوبوس:</strong> {trip.bus_type || 'نامشخص'}
                            </div>
                            <div>
                                <strong>شماره اتوبوس:</strong> {trip.bus_number || 'نامشخص'}
                            </div>
                            <div>
                                <strong>ظرفیت کل:</strong> {trip.total_seats} صندلی
                            </div>
                        </div>

                        {/* Print Statistics */}
                        <div className="mb-6 bg-gray-100 p-4 rounded text-sm grid grid-cols-4 gap-4">
                            <div>
                                <strong>کل مسافران:</strong> {stats.total}
                            </div>
                            <div>
                                <strong>تایید شده:</strong> {stats.confirmed}
                            </div>
                            <div>
                                <strong>در انتظار:</strong> {stats.pending}
                            </div>
                            <div>
                                <strong>درآمد:</strong> {stats.revenue.toLocaleString('fa-IR')} AFN
                            </div>
                        </div>

                        {/* Print Table */}
                        <table className="w-full border-collapse border border-gray-800 text-sm">
                            <thead>
                                <tr className="bg-gray-800 text-white">
                                    <th className="border border-gray-700 px-2 py-2 text-right">ردیف</th>
                                    <th className="border border-gray-700 px-2 py-2 text-right">شماره بلیط</th>
                                    <th className="border border-gray-700 px-2 py-2 text-right">نام مسافر</th>
                                    <th className="border border-gray-700 px-2 py-2 text-right">شماره تماس</th>
                                    <th className="border border-gray-700 px-2 py-2 text-center">صندلی(ها)</th>
                                    <th className="border border-gray-700 px-2 py-2 text-center">تعداد</th>
                                    <th className="border border-gray-700 px-2 py-2 text-right">آژانس</th>
                                    <th className="border border-gray-700 px-2 py-2 text-center">وضعیت</th>
                                </tr>
                            </thead>
                            <tbody>
                                {bookings.map((booking, index) => (
                                    <tr key={booking.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                                        <td className="border border-gray-300 px-2 py-2">{index + 1}</td>
                                        <td className="border border-gray-300 px-2 py-2 font-mono text-xs">
                                            {booking.pnr_code || booking.pnr}
                                        </td>
                                        <td className="border border-gray-300 px-2 py-2">{booking.passenger_name}</td>
                                        <td className="border border-gray-300 px-2 py-2" dir="ltr">{booking.passenger_phone}</td>
                                        <td className="border border-gray-300 px-2 py-2 text-center font-bold">
                                            {booking.all_seats && booking.all_seats.length > 0 
                                                ? booking.all_seats.join(', ') 
                                                : (booking.trip_seat?.seat_no || booking.seat?.seat_number || booking.seat_display || '-')}
                                        </td>
                                        <td className="border border-gray-300 px-2 py-2 text-center font-bold">
                                            {booking.group_size > 1 ? `${booking.group_size} صندلی` : '1'}
                                        </td>
                                        <td className="border border-gray-300 px-2 py-2 text-xs">
                                            {booking.agency?.agency_name || booking.agency?.name || 'نامشخص'}
                                        </td>
                                        <td className="border border-gray-300 px-2 py-2 text-center text-xs">
                                            {booking.status === 'confirmed' ? '✓' : booking.status === 'pending' ? '⏳' : '✗'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {/* Print Footer */}
                        <div className="mt-8 pt-6 border-t border-gray-400">
                            <div className="grid grid-cols-2 gap-8">
                                <div>
                                    <p className="text-sm font-semibold mb-4">امضای راننده:</p>
                                    <div className="border-b border-gray-400 w-48"></div>
                                </div>
                                <div>
                                    <p className="text-sm font-semibold mb-4">مهر شرکت:</p>
                                    <div className="border border-gray-400 w-32 h-32 rounded"></div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 text-center text-xs text-gray-600">
                            <p>این مانیفست توسط سیستم مدیریت حمل و نقل تولید شده است</p>
                            <p>تاریخ و زمان چاپ: {new Date().toLocaleString('fa-IR')}</p>
                        </div>
                    </div>
                </div>

                <style>{`
                    @media print {
                        body * {
                            visibility: hidden;
                        }
                        #printable-manifest, #printable-manifest * {
                            visibility: visible;
                        }
                        #printable-manifest {
                            position: absolute;
                            left: 0;
                            top: 0;
                            width: 100%;
                            font-size: 9px !important;
                        }
                        @page {
                            size: A4;
                            margin: 10mm 8mm;
                        }
                        body {
                            print-color-adjust: exact;
                            -webkit-print-color-adjust: exact;
                        }
                        
                        /* بهینه‌سازی برای 55 ردیف */
                        #printable-manifest h1 {
                            font-size: 18px !important;
                            margin-bottom: 4px !important;
                        }
                        #printable-manifest p {
                            font-size: 8px !important;
                            margin: 2px 0 !important;
                        }
                        #printable-manifest .mb-6 {
                            margin-bottom: 8px !important;
                        }
                        #printable-manifest .mb-8 {
                            margin-bottom: 8px !important;
                        }
                        #printable-manifest .pb-6 {
                            padding-bottom: 4px !important;
                        }
                        #printable-manifest table {
                            font-size: 7px !important;
                        }
                        #printable-manifest th {
                            padding: 3px 2px !important;
                            font-size: 7px !important;
                        }
                        #printable-manifest td {
                            padding: 2px 2px !important;
                            font-size: 7px !important;
                            line-height: 1.2 !important;
                        }
                        #printable-manifest .grid {
                            gap: 4px !important;
                        }
                        #printable-manifest strong {
                            font-size: 7px !important;
                        }
                        #printable-manifest .mt-8 {
                            margin-top: 6px !important;
                        }
                        #printable-manifest .pt-6 {
                            padding-top: 4px !important;
                        }
                    }
                `}</style>
            </div>
        </TransportOperatorLayout>
    );
}

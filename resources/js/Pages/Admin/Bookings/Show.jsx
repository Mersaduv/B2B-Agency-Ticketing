import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import {
    ArrowLeft, User, Phone, Mail, MapPin, Calendar, Clock,
    CreditCard, DollarSign, FileText, Building2, Bus, Ticket,
    CheckCircle, XCircle, Users, Package, QrCode
} from 'lucide-react';
import BackButton from '@/Components/BackButton';
import { formatCurrency, formatDate, formatDateTime } from '@/Utils/formatters';

export default function BookingShow({ booking, groupBookings }) {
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
    //     return new Date(date).toLocaleDateString('fa-IR', {
    //         year: 'numeric',
    //         month: 'long',
    //         day: 'numeric',
    //     });
    // };

    // const formatDateTime = (date) => {
    //     return new Date(date).toLocaleDateString('fa-IR', {
    //         year: 'numeric',
    //         month: 'long',
    //         day: 'numeric',
    //         hour: '2-digit',
    //         minute: '2-digit',
    //     });
    // };

    return (
        <AdminLayout>
            <Head title={`بلیت ${booking.pnr_code}`} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <BackButton
                            href={route("admin.bookings.index")}
                            label="بازگشت"
                        />
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">جزئیات بلیت</h1>
                            <p className="text-gray-600 mt-1">کد PNR: {booking.pnr_code}</p>
                        </div>
                    </div>
                    <div className="flex gap-2">
                        <Badge className={statusColors[booking.status]} size="lg">
                            {booking.status === 'pending' ? 'در انتظار' :
                             booking.status === 'confirmed' ? 'تایید شده' :
                             booking.status === 'cancelled' ? 'لغو شده' :
                             booking.status === 'completed' ? 'تکمیل شده' : booking.status}
                        </Badge>
                        <Badge className={paymentStatusColors[booking.payment_status]} size="lg">
                            {booking.payment_status === 'pending' ? 'در انتظار پرداخت' :
                             booking.payment_status === 'paid' ? 'پرداخت شده' :
                             booking.payment_status === 'failed' ? 'پرداخت ناموفق' :
                             booking.payment_status === 'refunded' ? 'بازگشت داده شده' : booking.payment_status}
                        </Badge>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column - Main Details */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Passenger Information */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <User className="w-5 h-5" />
                                    اطلاعات مسافر
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-gray-500">نام مسافر</p>
                                        <p className="text-base font-semibold text-gray-900">{booking.passenger_name}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">شماره تماس</p>
                                        <p className="text-base font-semibold text-gray-900">{booking.passenger_phone}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">کد ملی</p>
                                        <p className="text-base font-semibold text-gray-900">{booking.passenger_national_id}</p>
                                    </div>
                                    {booking.passenger_email && (
                                        <div>
                                            <p className="text-sm text-gray-500">ایمیل</p>
                                            <p className="text-base font-semibold text-gray-900">{booking.passenger_email}</p>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Trip Information */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Bus className="w-5 h-5" />
                                    اطلاعات سفر
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-gray-500">مبدا</p>
                                        <p className="text-lg font-bold text-gray-900">{booking.trip?.route?.origin || 'نامشخص'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">مقصد</p>
                                        <p className="text-lg font-bold text-gray-900">{booking.trip?.route?.destination || 'نامشخص'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">تاریخ حرکت</p>
                                        <p className="text-base font-semibold text-gray-900">
                                            {booking.trip?.departure_date ? formatDate(booking.trip.departure_date) : 'نامشخص'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">ساعت حرکت</p>
                                        <p className="text-base font-semibold text-gray-900">{booking.trip?.departure_time || 'نامشخص'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">شرکت حمل و نقل</p>
                                        <p className="text-base font-semibold text-gray-900">{booking.trip?.company?.name || 'نامشخص'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">نوع اتوبوس</p>
                                        <p className="text-base font-semibold text-gray-900">{booking.trip?.bus_type || 'نامشخص'}</p>
                                    </div>
                                </div>

                                {booking.seat_numbers && booking.seat_numbers.length > 0 && (
                                    <div className="pt-4 border-t">
                                        <p className="text-sm text-gray-500 mb-2">شماره صندلی‌ها</p>
                                        <div className="flex flex-wrap gap-2">
                                            {booking.seat_numbers.map((seat, index) => (
                                                <Badge key={index} className="bg-blue-100 text-blue-800 text-base px-3 py-1">
                                                    صندلی {seat}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Group Bookings */}
                        {booking.group_booking_id && groupBookings && groupBookings.length > 1 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Users className="w-5 h-5" />
                                        رزرو گروهی ({groupBookings.length} نفر)
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        {groupBookings.map((gb) => (
                                            <div key={gb.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                                                        <span className="text-white font-semibold">{gb.passenger_name.charAt(0)}</span>
                                                    </div>
                                                    <div>
                                                        <p className="font-semibold text-gray-900">{gb.passenger_name}</p>
                                                        <p className="text-sm text-gray-500">{gb.passenger_phone}</p>
                                                    </div>
                                                </div>
                                                <div className="text-left">
                                                    <p className="text-sm text-gray-500">صندلی</p>
                                                    <p className="font-semibold text-gray-900">
                                                        {gb.seat_numbers?.join(', ') || 'N/A'}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Agency Information */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Building2 className="w-5 h-5" />
                                    اطلاعات آژانس
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <p className="text-sm text-gray-500">نام آژانس</p>
                                        <p className="text-base font-semibold text-gray-900">{booking.agency?.name || 'نامشخص'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">شماره تماس</p>
                                        <p className="text-base font-semibold text-gray-900">{booking.agency?.phone || 'نامشخص'}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500">ایمیل</p>
                                        <p className="text-base font-semibold text-gray-900">{booking.agency?.email || 'نامشخص'}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right Column - Summary */}
                    <div className="space-y-6">
                        {/* Payment Summary */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <DollarSign className="w-5 h-5" />
                                    خلاصه پرداخت
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">مبلغ پایه</span>
                                    <span className="font-semibold">{formatCurrency(booking.total_amount)}</span>
                                </div>
                                {booking.discount_amount > 0 && (
                                    <div className="flex justify-between text-red-600">
                                        <span>تخفیف</span>
                                        <span className="font-semibold">-{formatCurrency(booking.discount_amount)}</span>
                                    </div>
                                )}
                                {booking.tax_amount > 0 && (
                                    <div className="flex justify-between text-gray-600">
                                        <span>مالیات</span>
                                        <span className="font-semibold">+{formatCurrency(booking.tax_amount)}</span>
                                    </div>
                                )}
                                <div className="border-t pt-3 flex justify-between">
                                    <span className="text-lg font-bold text-gray-900">مبلغ نهایی</span>
                                    <span className="text-lg font-bold text-green-600">
                                        {formatCurrency(booking.final_amount)}
                                    </span>
                                </div>
                                <div className="pt-3 border-t">
                                    <p className="text-sm text-gray-500 mb-1">روش پرداخت</p>
                                    <p className="font-semibold text-gray-900">
                                        {booking.payment_method === 'wallet' ? 'کیف پول' :
                                         booking.payment_method === 'cash' ? 'نقدی' :
                                         booking.payment_method === 'card' ? 'کارت بانکی' : booking.payment_method}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Booking Details */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Ticket className="w-5 h-5" />
                                    جزئیات رزرو
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div>
                                    <p className="text-sm text-gray-500">کد رزرو</p>
                                    <p className="font-mono font-semibold text-gray-900">{booking.booking_reference}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">کد PNR</p>
                                    <p className="font-mono font-semibold text-gray-900">{booking.pnr_code}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">نوع رزرو</p>
                                    <p className="font-semibold text-gray-900">
                                        {booking.booking_type === 'regular' ? 'عادی' :
                                         booking.booking_type === 'group' ? 'گروهی' :
                                         booking.booking_type === 'corporate' ? 'سازمانی' : booking.booking_type}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">تاریخ رزرو</p>
                                    <p className="font-semibold text-gray-900">{formatDateTime(booking.booking_date)}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-gray-500">تاریخ ایجاد</p>
                                    <p className="font-semibold text-gray-900">{formatDateTime(booking.created_at)}</p>
                                </div>
                                {booking.group_booking_id && (
                                    <div>
                                        <p className="text-sm text-gray-500">شناسه گروه</p>
                                        <p className="font-mono text-xs text-gray-900">{booking.group_booking_id}</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Actions */}
                        <Card>
                            <CardHeader>
                                <CardTitle>عملیات</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <Button className="w-full" variant="outline">
                                    <FileText className="w-4 h-4 ml-2" />
                                    دانلود بلیت PDF
                                </Button>
                                <Button className="w-full" variant="outline">
                                    <QrCode className="w-4 h-4 ml-2" />
                                    نمایش QR Code
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

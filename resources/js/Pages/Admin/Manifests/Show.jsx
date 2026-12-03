import React, { useMemo } from 'react';
import { Head } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import {
    FileText,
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
    ArrowLeft
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/Utils/formatters';

const formatTime = (timeString) => {
    if (!timeString) return 'نامشخص';
    return timeString;
};

const getStatusBadge = (status) => {
    const statusConfig = {
        confirmed: { label: 'تأیید شده', color: 'bg-green-100 text-green-800' },
        pending: { label: 'در انتظار', color: 'bg-yellow-100 text-yellow-800' },
        cancelled: { label: 'لغو شده', color: 'bg-red-100 text-red-800' },
        completed: { label: 'تکمیل شده', color: 'bg-blue-100 text-blue-800' }
    };

    const config = statusConfig[status] || { label: 'نامشخص', color: 'bg-gray-100 text-gray-800' };

    return (
        <Badge className={`${config.color} px-3 py-1 rounded-full text-xs font-medium`}>
            {config.label}
        </Badge>
    );
};

const getPaymentBadge = (paymentStatus) => {
    const paymentConfig = {
        completed: { label: 'پرداخت شده', color: 'bg-green-100 text-green-800' },
        pending: { label: 'در انتظار', color: 'bg-yellow-100 text-yellow-800' },
        failed: { label: 'ناموفق', color: 'bg-red-100 text-red-800' }
    };

    const config = paymentConfig[paymentStatus] || { label: 'نامشخص', color: 'bg-gray-100 text-gray-800' };

    return (
        <Badge className={`${config.color} px-3 py-1 rounded-full text-xs font-medium`}>
            {config.label}
        </Badge>
    );
};

const sanitizePassengerName = (name) => {
    if (!name || typeof name !== 'string') return '';
    return name
        .replace(/\s-\sمسافر\s\d+/, '')
        .replace(/\s-\sPassenger\s\d+/i, '')
        .trim();
};

const formatSeatTypeLabel = (type) => {
    if (!type) return '';
    const normalized = String(type).toLowerCase();
    if (normalized === 'vip') return 'VIP';
    if (['standard', 'normal', 'regular', 'premium'].includes(normalized)) return '';
    return type;
};

const getSeatNumbers = (booking) => {
    if (Array.isArray(booking.all_seats) && booking.all_seats.length > 0) {
        return Array.from(new Set(booking.all_seats.filter(Boolean))).sort((a, b) => {
            const aNum = parseInt(a, 10);
            const bNum = parseInt(b, 10);
            if (!isNaN(aNum) && !isNaN(bNum)) {
                return aNum - bNum;
            }
            return String(a).localeCompare(String(b), undefined, { numeric: true });
        });
    }

    const fallbackSeats = [
        [booking.trip_seat?.seat_no],
        [booking.seat?.seat_number],
        [booking.seat_display],
        [booking.seat_number],
        Array.isArray(booking?.seat_numbers) ? booking.seat_numbers : null
    ]
        .filter(Boolean)
        .map((seats) =>
            Array.from(
                new Set(
                    [seats]
                        .flat()
                        .filter(Boolean)
                        .map((value) => String(value).trim())
                )
            )
        )
        .filter((seats) => seats.length > 0);

    const fallbackFlattened = Array.from(new Set(fallbackSeats.flat()));

    return fallbackFlattened.sort((a, b) => {
        const aNum = parseInt(a, 10);
        const bNum = parseInt(b, 10);
        if (!isNaN(aNum) && !isNaN(bNum)) {
            return aNum - bNum;
        }
        return String(a).localeCompare(String(b), undefined, { numeric: true });
    });
};

const getPassengerEntries = (booking) => {
    const seatDetails = Array.isArray(booking.booking_metadata?.seat_details)
        ? booking.booking_metadata.seat_details
        : [];

    const supervisorDetail = seatDetails.find((detail) => detail?.is_supervisor === true);
    const companionDetails = seatDetails.filter((detail) => detail && detail.is_supervisor === false);

    const entries = [];

    const supervisorName = sanitizePassengerName(
        supervisorDetail?.passenger_name || booking.passenger_name
    );

    entries.push({
        name: supervisorName || 'نامشخص',
        typeLabel: formatSeatTypeLabel(
            supervisorDetail?.type ||
                booking.trip_seat?.seat_type ||
                booking.seat?.seat_type
        ),
        role: 'supervisor'
    });

    const mappedCompanions = companionDetails
        .map((detail) => ({
            name: sanitizePassengerName(detail?.passenger_name),
            typeLabel: formatSeatTypeLabel(detail?.type),
            role: 'companion'
        }))
        .filter((entry) => entry.name);

    if (mappedCompanions.length > 0) {
        entries.push(...mappedCompanions);
    } else if (Array.isArray(booking.booking_metadata?.companion_passengers)) {
        const fallbackCompanions = booking.booking_metadata.companion_passengers
            .map((passenger) => ({
                name: sanitizePassengerName(passenger?.full_name),
                typeLabel: formatSeatTypeLabel(passenger?.seat_type || passenger?.type),
                role: 'companion'
            }))
            .filter((entry) => entry.name);

        entries.push(...fallbackCompanions);
    }

    const uniqueEntries = [];
    const seen = new Set();

    entries.forEach((entry) => {
        const key = `${entry.name}-${entry.typeLabel}-${entry.role}`;
        if (!seen.has(key)) {
            seen.add(key);
            uniqueEntries.push(entry);
        }
    });

    return uniqueEntries.length > 0
        ? uniqueEntries
        : [
              {
                  name: sanitizePassengerName(booking.passenger_name) || 'نامشخص',
                  typeLabel: null,
                  role: 'supervisor'
              }
          ];
};

export default function AdminManifestShow({ trip, stats, seatSummary, generatedAt, meta }) {
    if (!trip) {
        return (
            <AdminLayout title="خطا">
                <Head title="خطا" />
                <div className="container mx-auto p-6" dir="rtl">
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
                        <strong className="font-bold">خطا!</strong>
                        <span className="block sm:inline"> اطلاعات سفر یافت نشد.</span>
                    </div>
                </div>
            </AdminLayout>
        );
    }

    const bookings = trip.bookings || [];

    const manifestRows = useMemo(() => {
        return bookings.map((booking) => {
            const passengers = getPassengerEntries(booking);
            const seatNumbers = getSeatNumbers(booking);

            return {
                booking,
                passengers,
                seatNumbers
            };
        });
    }, [bookings]);

    const computedStats = useMemo(() => {
        const totalPassengers = manifestRows.reduce((sum, row) => {
            const passengerCount = row.passengers.length || row.booking.group_size || 1;
            return sum + passengerCount;
        }, 0);

        const confirmed = manifestRows.filter((row) => row.booking.status === 'confirmed').length;
        const pending = manifestRows.filter((row) => row.booking.status === 'pending').length;
        const cancelled = manifestRows.filter((row) => row.booking.status === 'cancelled').length;
        const revenue = manifestRows
            .filter((row) => row.booking.status === 'confirmed')
            .reduce((sum, row) => sum + parseFloat(row.booking.final_amount ?? 0), 0);

        return {
            totalPassengers,
            confirmed,
            pending,
            cancelled,
            revenue
        };
    }, [manifestRows]);

    const summary = seatSummary || {
        total_seats: trip.total_seats,
        occupied_seats: (trip.total_seats ?? 0) - (trip.available_seats ?? 0),
        available_seats: trip.available_seats
    };

    return (
        <AdminLayout title={`مانیفست سفر ${trip.trip_code || trip.id}`}>
            <Head title={`مانیفست سفر ${trip.trip_code || trip.id}`} />

            <div className="container mx-auto p-6 space-y-6" dir="rtl">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                            <FileText className="w-8 h-8 text-blue-600" />
                            مانیفست سفر
                        </h1>
                        <p className="text-gray-600 mt-2">
                            لیست کامل مسافران و اطلاعات سفر
                        </p>
                    </div>
                    <div className="text-sm text-gray-500">
                        تولید شده در: {meta?.generated_at_label || (generatedAt ? formatDate(generatedAt) : '---')}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-600">کل مسافران</p>
                                    <p className="text-2xl font-bold text-blue-600">
                                        {computedStats.totalPassengers}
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
                                        {computedStats.confirmed}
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
                                        {computedStats.pending}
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
                                        {formatCurrency(computedStats.revenue)}
                                    </p>
                                </div>
                                <CreditCard className="w-10 h-10 text-purple-500" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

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
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
                            <div>
                                <p className="text-sm text-gray-600">شرکت</p>
                                <p className="font-semibold text-gray-900">{trip.company?.name || 'نامشخص'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">راننده</p>
                                <p className="font-semibold text-gray-900">{meta?.driver_name || 'نامشخص'}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">آمار صندلی‌ها</p>
                                <p className="font-semibold text-gray-900">
                                    {summary.occupied_seats} صندلی پر از {summary.total_seats} • {summary.available_seats} خالی
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="w-5 h-5" />
                            لیست مسافران ({manifestRows.length} نفر)
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {manifestRows.length === 0 ? (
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
                                            <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">PNR</th>
                                            <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">نام مسافر</th>
                                            <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">شماره تماس</th>
                                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">صندلی(ها)</th>
                                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">تعداد</th>
                                            <th className="px-4 py-3 text-right text-sm font-semibold text-gray-700">آژانس</th>
                                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">وضعیت بلیت</th>
                                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">وضعیت پرداخت</th>
                                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">مبلغ (AFN)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {manifestRows.map((row, index) => {
                                            const { booking, passengers, seatNumbers } = row;
                                            const pnrCode = booking.pnr_code || booking.pnr || 'نامشخص';
                                            const seatsDisplay = seatNumbers.join(', ');

                                            return (
                                                <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                                                    <td className="px-4 py-4 text-sm text-gray-900 align-top">{index + 1}</td>
                                                    <td className="px-4 py-4 align-top">
                                                        <span className="text-sm font-semibold text-blue-600">
                                                            {pnrCode}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-4 align-top">
                                                        <div className="space-y-1">
                                                            {passengers.map((passenger, idx) => (
                                                                <div key={`${passenger.name}-${idx}`} className="leading-relaxed">
                                                                    <span
                                                                        className={`text-sm ${passenger.role === 'supervisor'
                                                                            ? 'font-medium text-gray-900'
                                                                            : 'text-gray-700'
                                                                        }`}
                                                                    >
                                                                        {passenger.name || 'نامشخص'}
                                                                    </span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div className="flex items-center gap-2">
                                                            <Phone className="w-4 h-4 text-gray-400" />
                                                            <span className="text-sm text-gray-700" dir="ltr">
                                                                {booking.passenger_phone || booking.contact_phone || '---'}
                                                            </span>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4 text-center align-top">
                                                        <span className="text-sm font-mono text-gray-900" dir="ltr">
                                                            {seatsDisplay || '---'}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-4 text-center align-top">
                                                        {passengers.length > 1 ? (
                                                            <Badge className="bg-purple-100 text-purple-800 border-purple-300">
                                                                {passengers.length} نفر
                                                            </Badge>
                                                        ) : (
                                                            <span className="text-sm text-gray-500">1</span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4 text-sm text-gray-700 align-top">
                                                        {booking.agency?.agency_name || booking.agency?.name || 'نامشخص'}
                                                    </td>
                                                    <td className="px-4 py-4 text-center align-top">
                                                        {getStatusBadge(booking.status)}
                                                    </td>
                                                    <td className="px-4 py-4 text-center align-top">
                                                        {getPaymentBadge(booking.payment_status)}
                                                    </td>
                                                    <td dir="rtl" className="px-4 py-4 text-right align-top tabular-nums">
                                                        <span className="text-sm font-semibold text-gray-900">
                                                            {formatCurrency(booking.final_amount || 0)}
                                                        </span>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AdminLayout>
    );
}

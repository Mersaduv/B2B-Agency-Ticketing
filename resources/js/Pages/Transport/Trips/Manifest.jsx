import React, { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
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
    ArrowLeft,
    Printer,
    Download
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/Utils/formatters';
import { useAlert, AlertContainer } from '@/Components/Alert';

export default function Manifest({ trip, meta = {} }) {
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

    const bookings = trip.bookings || [];

    const [actionInProgress, setActionInProgress] = useState(null); // 'print' | 'download' | null
    const { alerts, showErrorModal, hideAlert } = useAlert();

    const isProcessing = (action) => actionInProgress === action;
    const isAnyProcessing = actionInProgress !== null;

    const handlePrintManifest = () => {
        if (isAnyProcessing) {
            return;
        }

        try {
            setActionInProgress('print');
            const printUrl = `/transport/trips/${trip.id}/manifest/print`;
            const printWindow = window.open(printUrl, '_blank');

            if (!printWindow || printWindow.closed) {
                showErrorModal(
                    'چاپ مانیفست امکان‌پذیر نیست',
                    'لطفاً پاپ‌آپ‌ها را در مرورگر خود فعال کنید تا چاپ مانیفست انجام شود.',
                    { duration: 0 }
                );
            } else {
                printWindow.focus();
            }
        } catch (error) {
            console.error('Error printing manifest:', error);
            showErrorModal(
                'خطا در چاپ مانیفست',
                'خطایی در چاپ مانیفست رخ داد. لطفاً دوباره تلاش کنید.',
                { duration: 0 }
            );
        } finally {
            setActionInProgress(null);
        }
    };

    const handleDownloadManifest = async () => {
        if (isAnyProcessing) {
            return;
        }

        try {
            setActionInProgress('download');
            const downloadUrl = `/transport/trips/${trip.id}/manifest/download`;
            const response = await fetch(downloadUrl);

            if (!response.ok) {
                let message = 'خطا در دانلود مانیفست';
                try {
                    const data = await response.json();
                    if (data?.message) {
                        message = data.message;
                    }
                } catch (jsonError) {
                    const text = await response.text();
                    if (text) {
                        message = text;
                    }
                }
                throw new Error(message);
            }

            const contentDisposition = response.headers.get('content-disposition');
            let filename = `manifest-${trip.trip_code || trip.id}.pdf`;

            if (contentDisposition) {
                const filenameMatch = contentDisposition.match(/filename="?(.+)"?/i);
                if (filenameMatch && filenameMatch[1]) {
                    filename = filenameMatch[1];
                }
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Error downloading manifest:', error);
            showErrorModal(
                'خطا در دانلود مانیفست',
                error.message || 'خطایی در دانلود مانیفست رخ داد. لطفاً دوباره تلاش کنید.',
                { duration: 0 }
            );
        } finally {
            setActionInProgress(null);
        }
    };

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
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
                {config.label}
            </span>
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
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
                {config.label}
            </span>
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
            return Array.from(new Set(booking.all_seats.filter(Boolean)));
        }

        const metadataSeatSets = Array.isArray(booking.booking_metadata?.seat_details)
            ? booking.booking_metadata.seat_details
                  .map((detail) => {
                      if (!detail) return [];
                      const seats = [];

                      if (detail.seat_number) seats.push(detail.seat_number);
                      if (detail.seat_no) seats.push(detail.seat_no);
                      if (detail.seat_display) seats.push(detail.seat_display);
                      if (Array.isArray(detail.seat_numbers)) seats.push(...detail.seat_numbers);

                      const uniqueSeats = Array.from(new Set(seats.filter(Boolean).map((value) => String(value).trim())));

                      return {
                          seats: uniqueSeats,
                          isSupervisor: detail.is_supervisor === true
                      };
                  })
                  .filter((detail) => detail.seats.length > 0)
            : [];

        const supervisorSeatSets = metadataSeatSets.filter((detail) => detail.isSupervisor).map((detail) => detail.seats);
        const companionSeatSets = metadataSeatSets.filter((detail) => !detail.isSupervisor).map((detail) => detail.seats);

        let collectedSeats = [];

        if (supervisorSeatSets.length > 0) {
            collectedSeats.push(supervisorSeatSets[0]);
            if (companionSeatSets.length > 0) {
                collectedSeats.push(...companionSeatSets);
            }
        } else if (metadataSeatSets.length > 0) {
            collectedSeats = metadataSeatSets.map((detail) => detail.seats);
        }

        if (collectedSeats.length === 0 && Array.isArray(booking.booking_metadata?.seat_details)) {
            collectedSeats = booking.booking_metadata.seat_details
                .map((detail) => {
                    const seats = [];

                    if (detail?.seat_number) seats.push(detail.seat_number);
                    if (detail?.seat_no) seats.push(detail.seat_no);
                    if (detail?.seat_display) seats.push(detail.seat_display);

                    return Array.from(new Set(seats.filter(Boolean).map((value) => String(value).trim())));
                })
                .filter((seats) => seats.length > 0);
        }

        if (collectedSeats.length === 0 && Array.isArray(booking.booking_metadata?.companion_passengers)) {
            collectedSeats = booking.booking_metadata.companion_passengers
                .map((passenger) => {
                    const seats = [];

                    if (passenger?.seat_number) seats.push(passenger.seat_number);
                    if (passenger?.seat_no) seats.push(passenger.seat_no);
                    if (passenger?.seat_display) seats.push(passenger.seat_display);

                    return Array.from(new Set(seats.filter(Boolean).map((value) => String(value).trim())));
                })
                .filter((seats) => seats.length > 0);
        }

        const flattenedSeats = Array.from(
            new Set(
                collectedSeats
                    .flat()
                    .filter(Boolean)
                    .map((value) => String(value).trim())
            )
        );

        if (flattenedSeats.length > 0) {
            return flattenedSeats.sort((a, b) => {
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

        return uniqueEntries;
    };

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

    const stats = useMemo(() => {
        const totalPassengers = manifestRows.reduce((sum, row) => {
            const passengerCount = row.passengers.length || row.booking.group_size || 1;
            return sum + passengerCount;
        }, 0);

        const confirmed = manifestRows.filter((row) => row.booking.status === 'confirmed').length;
        const pending = manifestRows.filter((row) => row.booking.status === 'pending').length;
        const cancelled = manifestRows.filter((row) => row.booking.status === 'cancelled').length;
        const revenue = manifestRows
            .filter((row) => row.booking.status === 'confirmed')
            .reduce((sum, row) => sum + parseFloat(row.booking.final_amount || 0), 0);

        return {
            totalPassengers,
            confirmed,
            pending,
            cancelled,
            revenue
        };
    }, [manifestRows]);

    return (
        <TransportOperatorLayout>
            <Head title={`مانیفست سفر ${trip.trip_code || trip.id}`} />

            <div className="container mx-auto p-6 space-y-6" dir="rtl">
                <AlertContainer alerts={alerts} onClose={hideAlert} />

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
                    <div className="flex items-center gap-3">
                        <button
                            onClick={handlePrintManifest}
                            disabled={isAnyProcessing}
                            className={`px-5 py-2 rounded-lg font-semibold transition-all duration-200 flex items-center ${
                                isProcessing('print')
                                    ? 'bg-blue-200 text-blue-600 cursor-not-allowed'
                                    : 'bg-blue-600 hover:bg-blue-700 text-white shadow'
                            }`}
                        >
                            <Printer className="w-4 h-4 ml-2" />
                            {isProcessing('print') ? 'در حال چاپ...' : 'چاپ مانیفست'}
                        </button>
                        <button
                            onClick={handleDownloadManifest}
                            disabled={isAnyProcessing}
                            className={`px-5 py-2 rounded-lg font-semibold transition-all duration-200 flex items-center ${
                                isProcessing('download')
                                    ? 'bg-white border border-gray-200 text-gray-400 cursor-not-allowed'
                                    : 'bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 shadow-sm'
                            }`}
                        >
                            <Download className="w-4 h-4 ml-2" />
                            {isProcessing('download') ? 'در حال دانلود...' : 'دانلود PDF'}
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-600">کل مسافران</p>
                                    <p className="text-2xl font-bold text-blue-600">
                                        {stats.totalPassengers}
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

                            <div className="flex items-start gap-3">
                                <User className="w-5 h-5 text-gray-400 mt-1" />
                                <div>
                                    <p className="text-sm text-gray-600">راننده</p>
                                    <p className="font-semibold text-gray-900">
                                        {meta.driver_name
                                            || trip.driver?.name
                                            || trip.driver_name
                                            || 'نامشخص'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="w-5 h-5" />
                            لیست مسافران ({bookings.length} نفر)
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
                                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">وضعیت بلیط</th>
                                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">وضعیت پرداخت</th>
                                            <th className="px-4 py-3 text-center text-sm font-semibold text-gray-700">مبلغ (AFN)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {manifestRows.map((row, index) => {
                                            const { booking, passengers, seatNumbers } = row;
                                            const seatsDisplay =seatNumbers.join(',');
                                            console.log(row , "row--row");
                                            const pnrCode = booking.pnr_code || booking.pnr || 'نامشخص';

                                            return (
                                                <tr key={booking.id} className="hover:bg-gray-50 transition-colors">
                                                    <td className="px-4 py-4 text-sm text-gray-900 align-top">{index + 1}</td>
                                                    <td className="px-4 py-4 align-top">
                                                        <span className="text-sm font-semibold text-blue-600">
                                                            {pnrCode}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-4 align-top">
                                                        <div className="flex items-start gap-2">
                                                            <User className="w-4 h-4 text-gray-400 mt-1" />
                                                            <div className="space-y-1">
                                                                {passengers.map((passenger, idx) => (
                                                                    <div key={`${passenger.name}-${idx}`} className="leading-relaxed">
                                                                        <span
                                                                            className={`text-sm ${
                                                                                passenger.role === 'supervisor'
                                                                                    ? 'font-medium text-gray-900'
                                                                                    : 'text-gray-700'
                                                                            }`}
                                                                        >
                                                                            {passenger.name || 'نامشخص'}
                                                                        </span>
                                                                        {passenger.typeLabel && (
                                                                            <span className="text-xs text-gray-500 mr-1">
                                                                                ({passenger.typeLabel})
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                ))}
                                                            </div>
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
                                                    <td className="px-4 py-4 text-center align-top">
                                                        <span className="text-sm font-mono text-gray-900" dir="ltr">
                                                            {seatsDisplay}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-4 text-center align-top">
                                                        {booking.group_size > 1 ? (
                                                            <Badge className="bg-purple-100 text-purple-800 border-purple-300">
                                                                {booking.group_size} صندلی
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
        </TransportOperatorLayout>
    );
}

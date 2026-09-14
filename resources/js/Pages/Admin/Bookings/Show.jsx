import React, { useMemo, useState } from 'react';
import { Head } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import BackButton from '@/Components/BackButton';
import InfoCard from '@/Components/InfoCard';
import SeatMap from '@/Components/SeatMap';
import {
    collectBookedSeatNumbers,
    normalizeTripSeats,
    resolveBusTypeFromTrip,
} from '@/Utils/seatMapData';
import { Badge } from '@/Components/ui/badge';
import {
    User,
    Phone,
    Mail,
    MapPin,
    Calendar,
    Clock,
    Bus,
    DollarSign,
    Download,
    CheckCircle,
    XCircle,
    Clock as ClockIcon,
    Building2,
    Users,
    Ticket,
    Square,
} from 'lucide-react';
import {
    formatCurrency,
    formatDate,
    formatDateWithTime,
    formatTime,
} from '@/Utils/formatters';

export default function BookingShow({ booking, groupBookings = [] }) {
    const [loading, setLoading] = useState(false);

    const seatDetails = booking.booking_metadata?.seat_details || [];

    const companionPassengers = useMemo(() => {
        let companions = seatDetails
            .filter((detail) => detail && detail.is_supervisor === false)
            .map((detail) => ({
                seat_id: detail.seat_id,
                seat_number: detail.seat_number,
                full_name: detail.passenger_name,
                gender: detail.passenger_gender,
                price: detail.price,
                type: detail.type,
            }));

        if (companions.length === 0 && Array.isArray(booking.booking_metadata?.companion_passengers)) {
            companions = booking.booking_metadata.companion_passengers.map((passenger) => ({
                seat_id: passenger.seat_id,
                seat_number: passenger.seat_number,
                full_name: passenger.full_name,
                gender: passenger.gender,
                price: passenger.price,
                type: passenger.type,
            }));
        }

        return companions;
    }, [booking.booking_metadata, seatDetails]);

    const seatPriceRows = useMemo(() => {
        if (seatDetails.length > 0) {
            return seatDetails.map((seat) => ({
                seat: seat.seat_number || seat.seat_no || 'نامشخص',
                passenger: seat.passenger_name
                    || (seat.is_supervisor ? booking.passenger_name : null)
                    || '—',
                type: String(seat.type || '').toLowerCase() === 'vip' ? 'ویژه' : 'عادی',
                price: Number(seat.price || 0),
            }));
        }

        if (groupBookings.length > 0) {
            return groupBookings.map((gb) => ({
                seat: gb.seat_display || gb.tripSeat?.seat_no || 'نامشخص',
                passenger: gb.passenger_name || '—',
                type: 'عادی',
                price: Number(gb.final_amount || gb.total_amount || 0),
            }));
        }

        return [{
            seat: booking.seat_display || booking.tripSeat?.seat_no || 'نامشخص',
            passenger: booking.passenger_name || '—',
            type: String(booking.tripSeat?.seat_metadata?.type || '').toLowerCase() === 'vip' ? 'ویژه' : 'عادی',
            price: Number(
                booking.tripSeat?.seat_metadata?.price
                || booking.total_amount
                || booking.trip?.base_price
                || 0
            ),
        }];
    }, [seatDetails, groupBookings, booking]);

    const seatsSubtotal = seatPriceRows.reduce((sum, row) => sum + (Number(row.price) || 0), 0);
    const discountAmount = Number(booking.discount_amount || 0);
    const taxAmount = Number(booking.tax_amount || 0);
    const finalAmount = Number(booking.final_amount || seatsSubtotal - discountAmount + taxAmount);

    const tripSeats = useMemo(() => normalizeTripSeats(booking.trip), [booking.trip]);
    const bookedSeatNumbers = useMemo(
        () => collectBookedSeatNumbers(booking, groupBookings),
        [booking, groupBookings]
    );
    const highlightedSeats = useMemo(
        () => tripSeats.filter((seat) => bookedSeatNumbers.includes(String(seat.seat_number))),
        [tripSeats, bookedSeatNumbers]
    );

    const isBatch = !!booking.booking_metadata?.is_batch_booking;
    const seatCount = isBatch
        ? (booking.booking_metadata?.seat_count || seatPriceRows.length)
        : (groupBookings.length > 0 ? groupBookings.length : 1);

    const canDownload = ['confirmed', 'completed'].includes(booking.status);

    const formatGenderLabel = (gender) => {
        if (!gender) return 'نامشخص';
        if (gender === 'male') return 'مرد';
        if (gender === 'female') return 'زن';
        if (gender === 'other') return 'سایر';
        return 'نامشخص';
    };

    const getStatusBadgeColor = (status) => {
        switch (status) {
            case 'confirmed': return 'bg-green-500 text-white';
            case 'cancelled': return 'bg-red-500 text-white';
            case 'pending': return 'bg-yellow-500 text-white';
            case 'completed': return 'bg-blue-500 text-white';
            default: return 'bg-gray-500 text-white';
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case 'confirmed': return 'تأیید شده';
            case 'cancelled': return 'لغو شده';
            case 'pending': return 'در انتظار تأیید';
            case 'completed': return 'تکمیل شده';
            default: return status;
        }
    };

    const getPaymentStatusText = (status) => {
        switch (status) {
            case 'paid':
            case 'completed':
                return 'پرداخت شده';
            case 'pending':
                return 'در انتظار پرداخت';
            case 'failed':
                return 'ناموفق';
            case 'refunded':
                return 'بازگشت داده شده';
            default:
                return status || 'نامشخص';
        }
    };

    const handleDownload = () => {
        if (!canDownload) return;
        setLoading(true);
        const iframe = document.createElement('iframe');
        iframe.style.display = 'none';
        iframe.src = `/admin/bookings/${booking.id}/download`;
        document.body.appendChild(iframe);
        window.setTimeout(() => {
            iframe.remove();
            setLoading(false);
        }, 3000);
    };

    const titleLabel = (() => {
        if (isBatch && seatCount > 1) return `بلیت گروهی — ${seatCount} مسافر`;
        if (groupBookings.length > 1) return `بلیت گروهی — ${groupBookings.length} مسافر`;
        return `شماره بلیت ${booking.booking_reference || booking.pnr_code}`;
    })();

    return (
        <AdminLayout>
            <Head title={`جزئیات بلیت - ${booking.pnr_code || booking.id}`} />

            <div className="min-h-screen bg-gray-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6" dir="rtl">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                        <div>
                            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">جزئیات بلیت</h1>
                            <p className="text-gray-600 mt-1">اطلاعات کامل بلیت، صندلی‌ها و مبلغ نهایی</p>
                        </div>
                        <BackButton href="/admin/bookings" label="بازگشت به لیست بلیت‌ها" />
                    </div>

                    <div className="bg-gradient-to-l from-sky-500 to-sky-700 rounded-2xl p-6 mb-8 text-white shadow-xl">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center shrink-0">
                                    <Bus className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold">{titleLabel}</h2>
                                    <p className="text-sky-100 mt-1">PNR: {booking.pnr_code || 'نامشخص'}</p>
                                    <div className="flex flex-wrap items-center gap-3 mt-3">
                                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadgeColor(booking.status)}`}>
                                            {getStatusText(booking.status)}
                                        </span>
                                        <span className="text-sm text-sky-100">
                                            مسافر: <span className="font-medium text-white">{booking.passenger_name}</span>
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-col items-stretch sm:items-end gap-2">
                                <button
                                    type="button"
                                    onClick={handleDownload}
                                    disabled={loading || !canDownload}
                                    className={`inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-semibold transition-colors ${
                                        canDownload && !loading
                                            ? 'bg-white/20 hover:bg-white/30 text-white'
                                            : 'bg-white/10 text-white/60 cursor-not-allowed'
                                    }`}
                                >
                                    <Download className="w-4 h-4" />
                                    {loading ? 'در حال آماده‌سازی...' : 'دانلود بلیت PDF'}
                                </button>
                                {!canDownload && (
                                    <p className="text-xs text-white/80 bg-white/10 border border-white/20 rounded-lg px-3 py-2">
                                        دانلود PDF فقط برای بلیت‌های تأییدشده یا تکمیل‌شده فعال است.
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <InfoCard icon={Bus} title="اطلاعات سفر">
                            <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-4 h-4 text-gray-500 shrink-0" />
                                    <span className="font-medium">
                                        {booking.trip?.route?.originCity?.name
                                            || booking.trip?.route?.origin
                                            || 'نامشخص'}
                                        {' ← '}
                                        {booking.trip?.route?.destinationCity?.name
                                            || booking.trip?.route?.destination
                                            || 'نامشخص'}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Calendar className="w-4 h-4 text-gray-500 shrink-0" />
                                    <span>{formatDate(booking.trip?.departure_date) || 'نامشخص'}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-gray-500 shrink-0" />
                                    <span>
                                        {formatTime(booking.trip?.departure_time) || 'نامشخص'}
                                        {booking.trip?.arrival_time ? ` — ${formatTime(booking.trip.arrival_time)}` : ''}
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Bus className="w-4 h-4 text-gray-500 shrink-0" />
                                    <span>
                                        {booking.trip?.company?.name || 'نامشخص'}
                                        {booking.trip?.bus_type ? ` — ${booking.trip.bus_type}` : ''}
                                    </span>
                                </div>

                                <div className="pt-4 border-t border-gray-100 space-y-2">
                                    <div className="flex justify-between gap-3 text-sm">
                                        <span className="text-gray-600">نوع رزرو</span>
                                        <span className="font-medium text-blue-700">
                                            {seatCount > 1 ? `گروهی (${seatCount} صندلی)` : 'فردی (۱ صندلی)'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between gap-3 text-sm">
                                        <span className="text-gray-600">شماره صندلی‌ها</span>
                                        <span className="font-semibold text-gray-900 tabular-nums text-left">
                                            {seatPriceRows.map((row) => row.seat).join('، ')}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </InfoCard>

                        <InfoCard icon={User} title="اطلاعات مسافر / سرپرست">
                            <div className="space-y-4">
                                <div>
                                    <p className="text-sm text-gray-600 mb-1">نام کامل</p>
                                    <p className="font-medium text-lg text-gray-900">{booking.passenger_name}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Phone className="w-4 h-4 text-gray-500 shrink-0" />
                                    <span>{booking.passenger_phone || '—'}</span>
                                </div>
                                {booking.passenger_email && (
                                    <div className="flex items-center gap-2">
                                        <Mail className="w-4 h-4 text-gray-500 shrink-0" />
                                        <span>{booking.passenger_email}</span>
                                    </div>
                                )}
                                <div>
                                    <p className="text-sm text-gray-600 mb-1">شماره تذکره / ملی</p>
                                    <p className="font-medium">{booking.passenger_national_id || '—'}</p>
                                </div>
                                {booking.passenger_gender && (
                                    <div>
                                        <p className="text-sm text-gray-600 mb-1">جنسیت</p>
                                        <p className="font-medium">{formatGenderLabel(booking.passenger_gender)}</p>
                                    </div>
                                )}
                            </div>
                        </InfoCard>

                        <InfoCard icon={Building2} title="اطلاعات آژانس">
                            <div className="space-y-3">
                                <div className="flex justify-between gap-3">
                                    <span className="text-sm text-gray-600">نام آژانس</span>
                                    <span className="font-semibold text-gray-900">{booking.agency?.name || 'نامشخص'}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-sm text-gray-600">تلفن</span>
                                    <span className="font-medium text-gray-900">{booking.agency?.phone || '—'}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-sm text-gray-600">ایمیل</span>
                                    <span className="font-medium text-gray-900 break-all">{booking.agency?.email || '—'}</span>
                                </div>
                            </div>
                        </InfoCard>

                        <InfoCard icon={Ticket} title="جزئیات رزرو">
                            <div className="space-y-3">
                                <div className="flex justify-between gap-3">
                                    <span className="text-sm text-gray-600">کد رزرو</span>
                                    <span className="font-mono font-semibold">{booking.booking_reference || '—'}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-sm text-gray-600">PNR</span>
                                    <span className="font-mono font-semibold">{booking.pnr_code || '—'}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-sm text-gray-600">تاریخ رزرو</span>
                                    <span className="font-medium">{formatDateWithTime(booking.booking_date || booking.created_at)}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-sm text-gray-600">روش پرداخت</span>
                                    <span className="font-medium">
                                        {booking.payment_method === 'wallet' ? 'کیف پول'
                                            : booking.payment_method === 'cash' ? 'نقدی'
                                                : booking.payment_method === 'card' ? 'کارت بانکی'
                                                    : (booking.payment_method || '—')}
                                    </span>
                                </div>
                                <div className="flex justify-between gap-3 items-center">
                                    <span className="text-sm text-gray-600">وضعیت پرداخت</span>
                                    <Badge className={
                                        ['paid', 'completed'].includes(booking.payment_status)
                                            ? 'bg-green-100 text-green-800'
                                            : 'bg-yellow-100 text-yellow-800'
                                    }>
                                        {getPaymentStatusText(booking.payment_status)}
                                    </Badge>
                                </div>
                            </div>
                        </InfoCard>
                    </div>

                    {tripSeats.length > 0 && (
                        <InfoCard icon={Square} title="نقشه صندلی‌ها" className="mt-6 w-full">
                            <SeatMap
                                seatList={tripSeats}
                                selectedSeats={highlightedSeats}
                                busType={resolveBusTypeFromTrip(booking.trip)}
                                readOnly
                            />
                        </InfoCard>
                    )}

                    {companionPassengers.length > 0 && (
                        <InfoCard icon={Users} title="مسافران همراه" className="mt-6">
                            <div className="space-y-3">
                                {companionPassengers.map((passenger, index) => (
                                    <div
                                        key={passenger.seat_id || index}
                                        className="border border-gray-100 rounded-xl bg-gray-50 p-4"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                            <Badge variant="outline" className="px-3 py-1">
                                                صندلی {passenger.seat_number || 'نامشخص'}
                                            </Badge>
                                            <span className="text-sm text-gray-600">مسافر همراه {index + 1}</span>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <p className="text-xs text-gray-500">نام</p>
                                                <p className="font-medium text-gray-900">{passenger.full_name || 'نامشخص'}</p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-gray-500">جنسیت</p>
                                                <p className="font-medium text-gray-900">{formatGenderLabel(passenger.gender)}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </InfoCard>
                    )}

                    <InfoCard icon={DollarSign} title="جزئیات مبلغ و صندلی‌ها" className="mt-6">
                            <div className="overflow-x-auto rounded-xl border border-gray-200">
                                <table className="min-w-full text-sm">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-4 py-3 text-right font-semibold text-gray-700">صندلی</th>
                                            <th className="px-4 py-3 text-right font-semibold text-gray-700">مسافر</th>
                                            <th className="px-4 py-3 text-right font-semibold text-gray-700">نوع</th>
                                            <th className="px-4 py-3 text-left font-semibold text-gray-700">قیمت</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {seatPriceRows.map((row, index) => (
                                            <tr key={`${row.seat}-${index}`} className="bg-white">
                                                <td className="px-4 py-3 font-semibold text-gray-900 tabular-nums">
                                                    {row.seat}
                                                </td>
                                                <td className="px-4 py-3 text-gray-800">{row.passenger}</td>
                                                <td className="px-4 py-3 text-gray-600">{row.type}</td>
                                                <td className="px-4 py-3 text-left font-semibold text-gray-900 tabular-nums">
                                                    {formatCurrency(row.price)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="mt-5 max-w-md mr-auto space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-600">جمع قیمت صندلی‌ها</span>
                                    <span className="font-semibold tabular-nums">{formatCurrency(seatsSubtotal || booking.total_amount || 0)}</span>
                                </div>
                                {discountAmount > 0 && (
                                    <div className="flex justify-between text-sm text-green-700">
                                        <span>تخفیف</span>
                                        <span className="font-semibold tabular-nums">−{formatCurrency(discountAmount)}</span>
                                    </div>
                                )}
                                {taxAmount > 0 && (
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-600">مالیات</span>
                                        <span className="font-semibold tabular-nums">+{formatCurrency(taxAmount)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between items-center border-t pt-3">
                                    <span className="text-base font-bold text-gray-900">مبلغ نهایی</span>
                                    <span className="text-xl font-bold text-green-700 tabular-nums">
                                        {formatCurrency(finalAmount)}
                                    </span>
                                </div>
                            </div>
                    </InfoCard>

                    <InfoCard icon={ClockIcon} title="تاریخچه بلیت" className="mt-6">
                        <div className="space-y-4">
                            <div className="flex items-start gap-3">
                                <div className="mt-1.5 w-3 h-3 shrink-0 bg-blue-500 rounded-full" />
                                <div>
                                    <p className="font-medium">بلیت ایجاد شد</p>
                                    <p className="text-sm text-gray-600">{formatDateWithTime(booking.booking_date || booking.created_at)}</p>
                                </div>
                            </div>
                            {booking.confirmed_at && (
                                <div className="flex items-start gap-3">
                                    <div className="mt-1.5 w-3 h-3 shrink-0 bg-green-500 rounded-full" />
                                    <div>
                                        <p className="font-medium flex items-center gap-1">
                                            <CheckCircle className="w-4 h-4 text-green-600" />
                                            بلیت تأیید شد
                                        </p>
                                        <p className="text-sm text-gray-600">{formatDateWithTime(booking.confirmed_at)}</p>
                                    </div>
                                </div>
                            )}
                            {booking.cancelled_at && (
                                <div className="flex items-start gap-3">
                                    <div className="mt-1.5 w-3 h-3 shrink-0 bg-red-500 rounded-full" />
                                    <div>
                                        <p className="font-medium flex items-center gap-1">
                                            <XCircle className="w-4 h-4 text-red-600" />
                                            بلیت لغو شد
                                        </p>
                                        <p className="text-sm text-gray-600">{formatDateWithTime(booking.cancelled_at)}</p>
                                        {booking.cancellation_reason && (
                                            <p className="text-sm text-gray-600">دلیل: {booking.cancellation_reason}</p>
                                        )}
                                    </div>
                                </div>
                            )}
                            {booking.completed_at && (
                                <div className="flex items-start gap-3">
                                    <div className="mt-1.5 w-3 h-3 shrink-0 bg-indigo-500 rounded-full" />
                                    <div>
                                        <p className="font-medium">سفر تکمیل شد</p>
                                        <p className="text-sm text-gray-600">{formatDateWithTime(booking.completed_at)}</p>
                                    </div>
                                </div>
                            )}
                            {!booking.confirmed_at && !booking.cancelled_at && !booking.completed_at && booking.status === 'pending' && (
                                <div className="flex items-start gap-3">
                                    <div className="mt-1.5 w-3 h-3 shrink-0 bg-yellow-500 rounded-full" />
                                    <div>
                                        <p className="font-medium flex items-center gap-1">
                                            <ClockIcon className="w-4 h-4 text-yellow-600" />
                                            در انتظار تأیید
                                        </p>
                                        <p className="text-sm text-gray-600">هنوز اقدامی ثبت نشده است</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </InfoCard>
                </div>
            </div>
        </AdminLayout>
    );
}

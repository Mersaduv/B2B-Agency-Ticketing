import React, { useMemo, useRef, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import ReusableModal from '@/Components/ReusableModal';
import { useAlert, AlertContainer } from '@/Components/Alert';
import { csrfHeaders } from '@/Utils/csrf';

// Add print styles
const printStyles = `
    @media print {
        body * {
            visibility: hidden;
        }
        .print-content, .print-content * {
            visibility: visible;
        }
        .print-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
        }
        .no-print {
            display: none !important;
        }
        .print-only {
            display: block !important;
        }
    }
`;

import InfoCard from '@/Components/InfoCard';
import SeatMap from '@/Components/SeatMap';
import {
    collectBookedSeatNumbers,
    normalizeTripSeats,
    resolveBusTypeFromTrip,
} from '@/Utils/seatMapData';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import {
    User,
    Phone,
    Mail,
    MapPin,
    Calendar,
    Clock,
    Bus,
    Square,
    DollarSign,
    Download,
    CheckCircle,
    XCircle,
    Clock as ClockIcon,
    AlertCircle,
    ArrowLeft,
    Printer,
    Share2,
    Users,
} from 'lucide-react';
import { formatCurrency, formatDate, formatDateTime, formatDateWithTime, formatTime } from '@/Utils/formatters';
import BackButton from '@/Components/BackButton';

export default function BookingShow({ booking, groupBookings = [] }) {
    const [loading, setLoading] = useState(false);
    const actionInFlightRef = useRef(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [cancelReason, setCancelReason] = useState('');

    // Alert system - مشابه پنل Admin
    const {
        alerts,
        showSuccessModal,
        showErrorModal,
        hideAlert
    } = useAlert();

    const tripSeats = useMemo(() => normalizeTripSeats(booking.trip), [booking.trip]);
    const bookedSeatNumbers = useMemo(
        () => collectBookedSeatNumbers(booking, groupBookings),
        [booking, groupBookings]
    );
    const highlightedSeats = useMemo(
        () => tripSeats.filter((seat) => bookedSeatNumbers.includes(String(seat.seat_number))),
        [tripSeats, bookedSeatNumbers]
    );

    const handleConfirm = async () => {
        if (actionInFlightRef.current || loading) {
            return;
        }
        actionInFlightRef.current = true;
        setLoading(true);
        setShowConfirmModal(false);

        try {
            const response = await fetch(`/agency/bookings/${booking.id}/confirm`, {
                method: 'POST',
                headers: csrfHeaders({
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                }),
            });

            const data = await response.json();
            if (data.success) {
                showSuccessModal(
                    'بلیت تأیید شد',
                    `بلیت "${booking.booking_reference}" با موفقیت تأیید شد.`,
                    { duration: 3000 }
                );

                router.reload({ only: ['booking', 'groupBookings'], preserveScroll: true });
            } else {
                showErrorModal(
                    'خطا در تأیید بلیت',
                    data.message || 'خطایی در تأیید بلیت رخ داد.',
                    { duration: 0 }
                );
            }
        } catch (error) {
            console.error('Error confirming booking:', error);
            showErrorModal(
                'خطا در ارتباط با سرور',
                'خطایی در ارتباط با سرور رخ داد. لطفاً دوباره تلاش کنید.',
                { duration: 0 }
            );
        } finally {
            actionInFlightRef.current = false;
            setLoading(false);
        }
    };

    const handleCancel = async () => {
        if (!cancelReason.trim()) {
            showErrorModal(
                'دلیل لغو مطلوب است',
                'لطفاً دلیل لغو بلیط را وارد کنید.',
                { duration: 0 }
            );
            return;
        }

        if (actionInFlightRef.current || loading) {
            return;
        }
        actionInFlightRef.current = true;
        setLoading(true);
        setShowCancelModal(false);

        try {
            const response = await fetch(`/agency/bookings/${booking.id}/cancel`, {
                method: 'POST',
                headers: csrfHeaders({
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                }),
                body: JSON.stringify({ reason: cancelReason }),
            });

            const data = await response.json();
            if (data.success) {
                showSuccessModal(
                    'بلیت لغو شد',
                    `بلیت "${booking.booking_reference}" با موفقیت لغو شد.`,
                    { duration: 0 }
                );

                // Redirect to booking list after showing modal
                setTimeout(() => {
                    router.get('/agency/bookings');
                }, 2000);
            } else {
                showErrorModal(
                    'خطا در لغو بلیت',
                    data.message || 'خطایی در لغو بلیت رخ داد.',
                    { duration: 0 }
                );
            }
        } catch (error) {
            console.error('Error cancelling booking:', error);
            showErrorModal(
                'خطا در ارتباط با سرور',
                'خطایی در ارتباط با سرور رخ داد. لطفاً دوباره تلاش کنید.',
                { duration: 0 }
            );
        } finally {
            actionInFlightRef.current = false;
            setLoading(false);
            setCancelReason('');
        }
    };

    const handlePrint = () => {
        const printWindow = window.open(`/agency/bookings/${booking.id}/print`, '_blank');
        if (!printWindow) {
            showErrorModal(
                'چاپ بلیط امکان‌پذیر نیست',
                'لطفاً پاپ‌آپ مرورگر را فعال کنید و دوباره تلاش کنید.',
                { duration: 4000 }
            );
        }
    };

    const handleDownload = () => {
        setLoading(true);

        const iframe = document.createElement('iframe');
        iframe.style.display = 'none';
        iframe.src = `/agency/bookings/${booking.id}/download`;
        document.body.appendChild(iframe);

        window.setTimeout(() => {
            iframe.remove();
            setLoading(false);
        }, 3000);
    };

    const formatGenderLabel = (gender) => {
        if (!gender) return 'نامشخص';
        switch (gender) {
            case 'male':
                return 'مرد';
            case 'female':
                return 'زن';
            case 'other':
                return 'سایر';
            default:
                return 'نامشخص';
        }
    };

    const seatDetails = booking.booking_metadata?.seat_details || [];
    let companionPassengers = seatDetails
        .filter((detail) => detail && detail.is_supervisor === false)
        .map((detail) => ({
            seat_id: detail.seat_id,
            seat_number: detail.seat_number,
            full_name: detail.passenger_name,
            gender: detail.passenger_gender,
        }));

    if (companionPassengers.length === 0 && Array.isArray(booking.booking_metadata?.companion_passengers)) {
        companionPassengers = booking.booking_metadata.companion_passengers.map((passenger) => ({
            seat_id: passenger.seat_id,
            seat_number: passenger.seat_number,
            full_name: passenger.full_name,
            gender: passenger.gender,
        }));
    }

    const hasCompanionPassengers = companionPassengers.length > 0;
    const isPrintDownloadDisabled = loading || booking.status !== 'confirmed';
    const hidePrintDownload = booking.status !== 'confirmed';

    const handleShare = () => {
        if (navigator.share) {
            navigator.share({
                title: `بلیت ${booking.booking_reference}`,
                text: `جزئیات بلیت - PNR: ${booking.pnr_code}`,
                url: window.location.href,
            });
        } else {
            // Fallback for browsers that don't support Web Share API
            navigator.clipboard.writeText(window.location.href);
            alert('لینک کپی شد');
        }
    };



    // Format time
    function formatTime(time) {
        if (!time) return 'نامشخص';
        try {
            return new Intl.DateTimeFormat('fa-IR', {
                hour: '2-digit',
                minute: '2-digit'
            }).format(new Date(`2000-01-01 ${time}`));
        } catch {
            return time;
        }
    }

    // Format date and time together
    // function formatDateTime(datetime) {
    //     if (!datetime) return 'نامشخص';
    //     try {
    //         return new Intl.DateTimeFormat('fa-IR', {
    //             year: 'numeric',
    //             month: 'long',
    //             day: 'numeric',
    //             hour: '2-digit',
    //             minute: '2-digit'
    //         }).format(new Date(datetime));
    //     } catch {
    //         return datetime;
    //     }
    // }

    const getStatusColor = (status) => {
        switch (status) {
            case 'confirmed':
                return 'bg-green-100 text-green-800';
            case 'cancelled':
                return 'bg-red-100 text-red-800';
            case 'pending':
                return 'bg-yellow-100 text-yellow-800';
            case 'completed':
                return 'bg-blue-100 text-blue-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    const getStatusBadgeColor = (status) => {
        switch (status) {
            case 'confirmed':
                return 'bg-green-500 text-white';
            case 'cancelled':
                return 'bg-red-500 text-white';
            case 'pending':
                return 'bg-yellow-500 text-white';
            case 'completed':
                return 'bg-blue-500 text-white';
            default:
                return 'bg-gray-500 text-white';
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case 'confirmed':
                return 'تأیید شده';
            case 'cancelled':
                return 'لغو شده';
            case 'pending':
                return 'در انتظار تأیید';
            case 'completed':
                return 'تکمیل شده';
            default:
                return status;
        }
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'confirmed':
                return <CheckCircle className="w-4 h-4" />;
            case 'cancelled':
                return <XCircle className="w-4 h-4" />;
            case 'pending':
                return <ClockIcon className="w-4 h-4" />;
            case 'completed':
                return <CheckCircle className="w-4 h-4" />;
            default:
                return <AlertCircle className="w-4 h-4" />;
        }
    };

    const canBeConfirmed = booking.status === 'pending';
    const canBeCancelled = ['pending', 'confirmed'].includes(booking.status);

    return (
        <AgencyLayout>
            <Head title={`جزئیات بلیت - ${booking.booking_reference}`} />
            <style>{printStyles}</style>

            <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8 print-content">
                {/* Header - مطابق با استایل صفحات دیگر */}
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">
                            جزئیات بلیت
                        </h1>
                        <p className="text-gray-600 mt-1">
                            اطلاعات کامل بلیت و وضعیت رزرو
                        </p>
                    </div>
                    <BackButton
                        href="/agency/bookings"
                        label="بازگشت به لیست بلیط‌ها"
                    />
                </div>

                {/* Ticket Status and Reference Card */}
                <div className="bg-gradient-to-r from-sky-400 to-sky-600 rounded-2xl p-6 mb-8 text-white shadow-xl">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                        <div className="flex-1">
                            <div className="flex items-center space-x-2 space-x-reverse mb-3">
                                <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center">
                                    <Bus className="w-6 h-6" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-bold">
                                        {(() => {
                                            // Check for batch booking first (new method)
                                            if (booking.booking_metadata?.is_batch_booking && booking.booking_metadata?.seat_count > 1) {
                                                return `بلیت گروهی - ${booking.booking_metadata.seat_count} مسافر`;
                                            }
                                            // Check for old group booking method
                                            else if (groupBookings.length > 0) {
                                                return `بلیت گروهی - ${groupBookings.length} مسافر`;
                                            }
                                            // Single booking
                                            else {
                                                return `شماره بلیت  ${booking.booking_reference}`;
                                            }
                                        })()}
                                    </h2>
                                    <p className="text-purple-100">
                                        PNR: {booking.pnr_code || booking.pnr || 'نامشخص'}
                                        {/* {(booking.booking_metadata?.is_batch_booking && booking.booking_metadata?.seat_count > 1) || groupBookings.length > 0
                                            ? ` (گروه: ${booking.group_booking_id || 'نامشخص'})`
                                            : ''
                                        } */}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center space-x-4 space-x-reverse">
                                <div className="flex items-center space-x-1 space-x-reverse">
                                    <span className="text-sm text-purple-100">وضعیت:</span>
                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusBadgeColor(booking.status)}`}>
                                        {getStatusText(booking.status)}
                                    </span>
                                </div>
                                <div className="flex items-center space-x-1 space-x-reverse">
                                    <span className="text-sm text-purple-100">مسافر:</span>
                                    <span className="font-medium">{booking.passenger_name}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-col md:items-end md:justify-center space-y-3 mt-4 md:mt-0 no-print">
                            <div className="flex space-x-2 space-x-reverse">
                                {canBeConfirmed && (
                                    <button
                                        onClick={() => setShowConfirmModal(true)}
                                        disabled={loading}
                                        className="px-6 py-3 bg-green-500 hover:bg-green-600 text-white rounded-xl font-semibold transition-all duration-200 flex items-center disabled:opacity-50"
                                    >
                                        <CheckCircle className="w-4 h-4 ml-2" />
                                        تأیید بلیت
                                    </button>
                                )}
                                {canBeCancelled && (
                                    <button
                                        onClick={() => setShowCancelModal(true)}
                                        disabled={loading}
                                        className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold transition-all duration-200 flex items-center disabled:opacity-50"
                                    >
                                        <XCircle className="w-4 h-4 ml-2" />
                                        لغو بلیت
                                    </button>
                                )}
                                {!hidePrintDownload && (
                                    <>
                                        <button
                                            onClick={handlePrint}
                                            disabled={isPrintDownloadDisabled}
                                            className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center ${
                                                isPrintDownloadDisabled
                                                    ? 'bg-white/10 cursor-not-allowed text-white/60'
                                                    : 'bg-white/20 hover:bg-white/30 text-white'
                                            }`}
                                        >
                                            <Printer className="w-4 h-4 ml-2" />
                                            چاپ بلیط
                                        </button>
                                        <button
                                            onClick={handleDownload}
                                            disabled={isPrintDownloadDisabled}
                                            className={`px-6 py-3 rounded-xl font-semibold transition-all duration-200 flex items-center ${
                                                isPrintDownloadDisabled
                                                    ? 'bg-white/10 cursor-not-allowed text-white/60'
                                                    : 'bg-white/20 hover:bg-white/30 text-white'
                                            }`}
                                        >
                                            <Download className="w-4 h-4 ml-2" />
                                            دانلود PDF
                                        </button>
                                    </>
                                )}
                            </div>
                            {hidePrintDownload && (
                                <div className="text-xs text-white/80 bg-white/10 border border-white/20 rounded-lg px-4 py-2">
                                    چاپ و دانلود تنها پس از تأیید بلیت امکان‌پذیر است.
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Trip Information */}
                    <InfoCard icon={Bus} title="اطلاعات سفر">
                        <div className="space-y-4">
                            <div className="flex items-center space-x-2 space-x-reverse">
                                <MapPin className="w-4 h-4 text-gray-500" />
                                <span className="font-medium">
                                    {booking.trip?.route?.originCity?.name || 'نامشخص'} - {booking.trip?.route?.destinationCity?.name || 'نامشخص'}
                                </span>
                            </div>

                            <div className="flex items-center space-x-2 space-x-reverse">
                                <Calendar className="w-4 h-4 text-gray-500" />
                                <span>{formatDate(booking.trip?.departure_date)}</span>
                            </div>

                            <div className="flex items-center space-x-2 space-x-reverse">
                                <Clock className="w-4 h-4 text-gray-500" />
                                <span>{formatTime(booking.trip?.departure_time)} - {formatTime(booking.trip?.arrival_time)}</span>
                            </div>

                            <div className="flex items-center space-x-2 space-x-reverse">
                                <div className="flex-shrink-0">
                                    {booking.trip?.company?.logo ? (
                                        <div className="w-10 h-10 rounded-lg overflow-hidden border border-gray-200 shadow-sm bg-white">
                                            <img
                                                src={booking.trip.company.logo.startsWith('http') || booking.trip.company.logo.startsWith('/storage/') || booking.trip.company.logo.startsWith('/') ? booking.trip.company.logo : `/storage/${booking.trip.company.logo}`}
                                                alt={booking.trip.company.name}
                                                className="w-full h-full object-cover"
                                                onError={(e) => {
                                                    e.target.style.display = 'none';
                                                    e.target.parentNode.innerHTML = '<div class="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center"><svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"></path></svg></div>';
                                                }}
                                            />
                                        </div>
                                    ) : (
                                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                                            <Bus className="w-5 h-5 text-white" />
                                        </div>
                                    )}
                                </div>
                                <span>{booking.trip?.company?.name} - {booking.trip?.bus_type}</span>
                            </div>

                            <div className="pt-4 border-t">
                                {/* Check for batch booking first (new method) */}
                                {booking.booking_metadata?.is_batch_booking && booking.booking_metadata?.seat_details ? (
                                    // NEW: Batch booking from single request
                                    <>
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-sm text-gray-600">نوع رزرو:</span>
                                            <span className="font-medium text-blue-600">
                                                {booking.booking_metadata.seat_count > 1 ?
                                                    `گروهی (${booking.booking_metadata.seat_count} صندلی)` :
                                                    'فردی (1 صندلی)'
                                                }
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-sm text-gray-600">
                                                {booking.booking_metadata.seat_count > 1 ? 'سرپرست:' : 'مسافر:'}
                                            </span>
                                            <span className="font-medium">{booking.passenger_name}</span>
                                        </div>
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-sm text-gray-600">صندلی‌ها:</span>
                                            <span className="font-medium">
                                                {booking.booking_metadata.seat_details.map(seat => seat.seat_number).join(', ')}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">
                                                {booking.booking_metadata.seat_count > 1 ? 'مبلغ کل گروه:' : 'مبلغ بلیط:'}
                                            </span>
                                            <span className="font-medium text-green-600">
                                                {formatCurrency(booking.final_amount)}
                                            </span>
                                        </div>
                                    </>
                                ) : groupBookings.length > 0 ? (
                                    // OLD: Group booking - multiple separate bookings
                                    <>
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-sm text-gray-600">نوع رزرو:</span>
                                            <span className="font-medium text-blue-600">گروهی ({groupBookings.length} صندلی)</span>
                                        </div>
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-sm text-gray-600">سرپرست:</span>
                                            <span className="font-medium">{booking.passenger_name.replace(/\s-\sمسافر\s\d+/, '')}</span>
                                        </div>
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-sm text-gray-600">صندلی‌ها:</span>
                                            <span className="font-medium">
                                                {groupBookings.map(gb =>
                                                    gb.seat_display ||
                                                    gb.tripSeat?.seat_no ||
                                                    gb.seat?.seat_number ||
                                                    gb.seat?.seat_no ||
                                                    'نامشخص'
                                                ).join(', ')}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">مبلغ کل گروه:</span>
                                            <span className="font-medium text-green-600">
                                                {formatCurrency(
                                                    groupBookings.reduce((total, booking) => total + (parseFloat(booking.final_amount) || 0), 0)
                                                )}
                                            </span>
                                        </div>
                                    </>
                                ) : (
                                    // Single booking - show individual seat
                                    <>
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-sm text-gray-600">شماره صندلی:</span>
                                            <span className="font-medium">
                                                {booking.seat_display ||
                                                 booking.tripSeat?.seat_no ||
                                                 booking.seat?.seat_number ||
                                                 booking.seat?.seat_no ||
                                                 'نامشخص'}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center mb-2">
                                            <span className="text-sm text-gray-600">نوع صندلی:</span>
                                            <span className="font-medium">
                                                {(() => {
                                                    const seatTypeRaw = booking.tripSeat?.seat_metadata?.type || booking.seat?.seat_type || 'standard';
                                                    const seatType = (seatTypeRaw || '').toLowerCase();
                                                    return seatType === 'vip' ? 'ویژه' : 'عادی';
                                                })()}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center">
                                            <span className="text-sm text-gray-600">قیمت صندلی:</span>
                                            <span className="font-medium text-green-600">
                                                {formatCurrency(
                                                    booking.tripSeat?.seat_metadata?.price ||
                                                    booking.total_amount ||
                                                    booking.trip?.base_price ||
                                                    0
                                                )}
                                            </span>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </InfoCard>

                    <InfoCard icon={User} title="اطلاعات مسافر">
                        <div className="space-y-4">
                            <div>
                                <p className="text-sm text-gray-600 mb-1">نام کامل</p>
                                <p className="font-medium text-lg">{booking.passenger_name}</p>
                            </div>

                            <div className="flex items-center space-x-2 space-x-reverse">
                                <Phone className="w-4 h-4 text-gray-500" />
                                <span>{booking.passenger_phone}</span>
                            </div>

                            {booking.passenger_email && (
                                <div className="flex items-center space-x-2 space-x-reverse">
                                    <Mail className="w-4 h-4 text-gray-500" />
                                    <span>{booking.passenger_email}</span>
                                </div>
                            )}

                            <div>
                                <p className="text-sm text-gray-600 mb-1">شماره تذکره</p>
                                <p className="font-medium">{booking.passenger_national_id}</p>
                            </div>

                            {booking.passenger_gender && (
                                <div>
                                    <p className="text-sm text-gray-600 mb-1">جنسیت</p>
                                    <p className="font-medium">
                                        {booking.passenger_gender === 'male' ? 'مرد' :
                                         booking.passenger_gender === 'female' ? 'زن' : 'سایر'}
                                    </p>
                                </div>
                            )}

                            {booking.passenger_address && (
                                <div>
                                    <p className="text-sm text-gray-600 mb-1">آدرس</p>
                                    <p className="text-sm">{booking.passenger_address}</p>
                                </div>
                            )}

                            {(booking.emergency_contact_name || booking.emergency_contact_phone) && (
                                <div className="pt-4 border-t">
                                    <p className="text-sm text-gray-600 mb-2">تماس اضطراری</p>
                                    {booking.emergency_contact_name && (
                                        <p className="text-sm">نام: {booking.emergency_contact_name}</p>
                                    )}
                                    {booking.emergency_contact_phone && (
                                        <p className="text-sm">تلفن: {booking.emergency_contact_phone}</p>
                                    )}
                                </div>
                            )}
                        </div>
                    </InfoCard>

                    {hasCompanionPassengers && (
                        <InfoCard icon={Users} title="اطلاعات مسافران همراه">
                            <div className="space-y-4">
                                {companionPassengers.map((passenger, index) => (
                                    <div
                                        key={passenger.seat_id || index}
                                        className="border border-indigo-100 rounded-xl bg-indigo-50/60 p-4 shadow-sm"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <Badge variant="outline" className="px-3 py-1 text-sm">
                                                    صندلی {passenger.seat_number || 'نامشخص'}
                                                </Badge>
                                                <span className="text-sm font-semibold text-gray-700">
                                                    مسافر همراه {index + 1}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <span className="text-sm text-gray-600">نام و نام خانوادگی</span>
                                                <p className="font-medium text-gray-900 mt-1">
                                                    {passenger.full_name || 'نامشخص'}
                                                </p>
                                            </div>
                                            <div>
                                                <span className="text-sm text-gray-600">جنسیت</span>
                                                <p className="font-medium text-gray-900 mt-1">
                                                    {formatGenderLabel(passenger.gender)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </InfoCard>
                    )}

                    <InfoCard icon={DollarSign} title="اطلاعات مالی و پرداخت" className="mt-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-3">
                                    <h4 className="font-medium text-gray-900 mb-3">جزئیات قیمت</h4>

                                    {/* Check for batch booking first (new method) */}
                                    {booking.booking_metadata?.is_batch_booking && booking.booking_metadata?.seat_details ? (
                                        // NEW: Batch booking from single request
                                        <>
                                            <div className="flex justify-between items-center">
                                                <span className="text-gray-600">تعداد صندلی:</span>
                                                <span className="font-medium">{booking.booking_metadata.seat_count} صندلی</span>
                                            </div>

                                            <div className="flex justify-between items-center">
                                                <span className="text-gray-600">مبلغ پایه کل:</span>
                                                <span className="font-medium">{formatCurrency(booking.total_amount)}</span>
                                            </div>

                                            {booking.discount_amount > 0 && (
                                                <div className="flex justify-between items-center text-green-600">
                                                    <span>تخفیف:</span>
                                                    <span>-{formatCurrency(booking.discount_amount)}</span>
                                                </div>
                                            )}

                                            {booking.tax_amount > 0 && (
                                                <div className="flex justify-between items-center">
                                                    <span className="text-gray-600">مالیات:</span>
                                                    <span className="font-medium">{formatCurrency(booking.tax_amount)}</span>
                                                </div>
                                            )}

                                            <div className="flex justify-between items-center text-lg font-bold border-t pt-2">
                                                <span>{booking.booking_metadata.seat_count > 1 ? 'مجموع کل گروه:' : 'مجموع کل:'}</span>
                                                <span className="text-green-600">{formatCurrency(booking.final_amount)}</span>
                                            </div>

                                            {/* Show individual seat breakdown for batch booking */}
                                            <div className="mt-4 pt-4 border-t border-gray-200">
                                                <h5 className="font-medium text-gray-700 mb-3">تفکیک صندلی‌ها:</h5>
                                                <div className="space-y-2">
                                                    {booking.booking_metadata.seat_details.map((seatDetail, index) => (
                                                        <div key={index} className="flex justify-between items-center text-sm">
                                                            <span className="text-gray-600">
                                                                صندلی {seatDetail.seat_number}
                                                                {String(seatDetail.type || '').toLowerCase() === 'vip' && ' (VIP)'}:
                                                            </span>
                                                            <span className="font-medium">{formatCurrency(seatDetail.price)}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </>
                                    ) : groupBookings.length > 0 ? (
                                        // Group booking pricing - simplified
                                        <>
                                            <div className="flex justify-between items-center">
                                                <span className="text-gray-600">تعداد صندلی:</span>
                                                <span className="font-medium">{groupBookings.length} صندلی</span>
                                            </div>

                                            <div className="flex justify-between items-center">
                                                <span className="text-gray-600">مبلغ پایه کل:</span>
                                                <span className="font-medium">
                                                    {formatCurrency(groupBookings.reduce((total, booking) => total + (parseFloat(booking.total_amount) || 0), 0))}
                                                </span>
                                            </div>

                                            {groupBookings.some(b => b.discount_amount > 0) && (
                                                <div className="flex justify-between items-center text-green-600">
                                                    <span>تخفیف کل:</span>
                                                    <span>-{formatCurrency(groupBookings.reduce((total, booking) => total + (parseFloat(booking.discount_amount) || 0), 0))}</span>
                                                </div>
                                            )}

                                            {groupBookings.some(b => b.tax_amount > 0) && (
                                                <div className="flex justify-between items-center">
                                                    <span className="text-gray-600">مالیات کل:</span>
                                                    <span className="font-medium">
                                                        {formatCurrency(groupBookings.reduce((total, booking) => total + (parseFloat(booking.tax_amount) || 0), 0))}
                                                    </span>
                                                </div>
                                            )}

                                            <div className="flex justify-between items-center text-lg font-bold border-t pt-2">
                                                <span>مجموع کل گروه:</span>
                                                <span className="text-green-600">
                                                    {formatCurrency(groupBookings.reduce((total, booking) => total + (parseFloat(booking.final_amount) || 0), 0))}
                                                </span>
                                            </div>
                                        </>
                                    ) : (
                                        // Single booking pricing
                                        <>
                                            <div className="flex justify-between items-center">
                                                <span className="text-gray-600">مبلغ پایه:</span>
                                                <span className="font-medium">{formatCurrency(booking.total_amount)}</span>
                                            </div>

                                            {booking.discount_amount > 0 && (
                                                <div className="flex justify-between items-center text-green-600">
                                                    <span>تخفیف:</span>
                                                    <span>-{formatCurrency(booking.discount_amount)}</span>
                                                </div>
                                            )}

                                            {booking.tax_amount > 0 && (
                                                <div className="flex justify-between items-center">
                                                    <span className="text-gray-600">مالیات:</span>
                                                    <span className="font-medium">{formatCurrency(booking.tax_amount)}</span>
                                                </div>
                                            )}

                                            <div className="flex justify-between items-center text-lg font-bold border-t pt-2">
                                                <span>مجموع کل:</span>
                                                <span className="text-green-600">{formatCurrency(booking.final_amount)}</span>
                                            </div>
                                        </>
                                    )}
                                </div>

                                <div className="space-y-4">
                                    <h4 className="font-medium text-gray-900 mb-3">وضعیت پرداخت</h4>
                                    <div>
                                        <p className="text-sm text-gray-600 mb-1">روش پرداخت</p>
                                        <p className="font-medium">{booking.payment_method === 'wallet' ? 'کیف پول' : booking.payment_method === 'cash' ? 'نقدی' : booking.payment_method}</p>
                                    </div>

                                    <div>
                                        <p className="text-sm text-gray-600 mb-1">وضعیت پرداخت</p>
                                        <Badge className={booking.payment_status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                                            {booking.payment_status === 'completed' ? 'کامل شده' : booking.payment_status === 'pending' ? 'در انتظار' : booking.payment_status}
                                        </Badge>
                                    </div>

                                    {booking.payment_reference && (
                                        <div>
                                            <p className="text-sm text-gray-600 mb-1">شماره پرداخت</p>
                                            <p className="font-medium text-blue-600">{booking.payment_reference}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                    </InfoCard>

                    <InfoCard icon={ClockIcon} title="تاریخچه بلیت" className="mt-6">
                            <div className="space-y-4">
                                <div className="flex items-start gap-3 min-w-0">
                                    <div className="mt-1.5 w-3 h-3 shrink-0 bg-blue-500 rounded-full"></div>
                                    <div className="min-w-0 flex-1">
                                        <p className="font-medium">بلیت ایجاد شد</p>
                                        <p className="text-sm text-gray-600 break-words">{formatDateWithTime(booking.booking_date)}</p>
                                    </div>
                                </div>

                                {booking.confirmed_at && (
                                    <div className="flex items-start gap-3 min-w-0">
                                        <div className="mt-1.5 w-3 h-3 shrink-0 bg-green-500 rounded-full"></div>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-medium">بلیت تأیید شد</p>
                                            <p className="text-sm text-gray-600 break-words">{formatDateWithTime(booking.confirmed_at)}</p>
                                        </div>
                                    </div>
                                )}

                                {booking.cancelled_at && (
                                    <div className="flex items-start gap-3 min-w-0">
                                        <div className="mt-1.5 w-3 h-3 shrink-0 bg-red-500 rounded-full"></div>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-medium">بلیت لغو شد</p>
                                            <p className="text-sm text-gray-600 break-words">{formatDateWithTime(booking.cancelled_at)}</p>
                                            {booking.cancellation_reason && (
                                                <p className="text-sm text-gray-600 break-words">دلیل: {booking.cancellation_reason}</p>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {booking.completed_at && (
                                    <div className="flex items-start gap-3 min-w-0">
                                        <div className="mt-1.5 w-3 h-3 shrink-0 bg-blue-500 rounded-full"></div>
                                        <div className="min-w-0 flex-1">
                                            <p className="font-medium">سفر تکمیل شد</p>
                                            <p className="text-sm text-gray-600 break-words">{formatDateWithTime(booking.completed_at)}</p>
                                        </div>
                                    </div>
                                )}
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

                {/* Confirmation Modals */}
                <ReusableModal
                    isOpen={showConfirmModal}
                    onClose={() => setShowConfirmModal(false)}
                    title="تأیید بلیت"
                    type="info"
                    size="md"
                >
                    <div className="text-center">
                        <div className="mb-4">
                            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                            <p className="text-lg font-semibold text-gray-900 mb-2">
                                آیا از تأیید این بلیت اطمینان دارید؟
                            </p>
                            <p className="text-sm text-gray-600">
                                بعد از تأیید، وضعیت بلیت به "تأیید شده" تغییر خواهد کرد
                            </p>
                        </div>
                        <div className="flex justify-center space-x-4">
                            <button
                                onClick={() => setShowConfirmModal(false)}
                                className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                            >
                                انصراف
                            </button>
                            <button
                                onClick={handleConfirm}
                                disabled={loading}
                                className="px-6 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 flex items-center"
                            >
                                {loading ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin ml-2"></div>
                                        در حال پردازش...
                                    </>
                                ) : (
                                    'تأیید بلیت'
                                )}
                            </button>
                        </div>
                    </div>
                </ReusableModal>

                <ReusableModal
                    isOpen={showCancelModal}
                    onClose={() => setShowCancelModal(false)}
                    title="لغو بلیت"
                    type="warning"
                    size="md"
                >
                    <div>
                        <div className="mb-4 text-center">
                            <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                            <p className="text-lg font-semibold text-gray-900 mb-2">
                                آیا از لغو این بلیت اطمینان دارید؟
                            </p>
                            <p className="text-sm text-gray-600 mb-4">
                                لطفاً دلیل لغو را مشخص کنید
                            </p>
                        </div>

                        <div className="mb-6">
                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                دلیل لغو *
                            </label>
                            <textarea
                                value={cancelReason}
                                onChange={(e) => setCancelReason(e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
                                rows="3"
                                placeholder="دلیل لغو بلیت را وارد کنید..."
                                required
                            />
                        </div>

                        <div className="flex justify-center space-x-4 space-x-reverse">
                            <button
                                onClick={() => {
                                    setShowCancelModal(false);
                                    setCancelReason('');
                                }}
                                className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                            >
                                انصراف
                            </button>
                            <button
                                onClick={handleCancel}
                                disabled={loading || !cancelReason.trim()}
                                className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center"
                            >
                                {loading ? (
                                    <>
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin ml-2"></div>
                                        در حال پردازش...
                                    </>
                                ) : (
                                    'لغو بلیت'
                                )}
                            </button>
                        </div>
                    </div>
                </ReusableModal>

                {/* Alert Container */}
                <AlertContainer alerts={alerts} onClose={hideAlert} />
            </div>
        </AgencyLayout>
    );
}

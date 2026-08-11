import { Head, Link, router, usePage } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { useState, useEffect } from 'react';
import { FaTimesCircle, FaBus, FaCalendarAlt, FaClock, FaArrowRight, FaExclamationTriangle, FaUsers } from 'react-icons/fa';
import DatePicker from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import { formatDate, formatPrice, formatTime } from '@/Utils/formatters';
import ReusableModal from '@/Components/ReusableModal';
import { useAlert, AlertContainer } from '@/Components/Alert';

export default function CancelTrip({ upcomingTripsForCancel }) {
    const { flash } = usePage().props;
    const [selectedTripId, setSelectedTripId] = useState('');
    const [selectedTrip, setSelectedTrip] = useState(null);
    const [cancelDates, setCancelDates] = useState([]);
    const [isCancelling, setIsCancelling] = useState(false);
    const [showConfirmModal, setShowConfirmModal] = useState(false);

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

    const handleTripSelect = (tripId) => {
        const trip = upcomingTripsForCancel?.find(t => t.id === parseInt(tripId));
        setSelectedTrip(trip || null);
        setSelectedTripId(tripId);
        setCancelDates([]);
    };

    const handleCancelTrip = (e) => {
        e.preventDefault();

        if (!selectedTripId) {
            showErrorModal('خطا', 'لطفاً یک سفر را انتخاب کنید', { duration: 0 });
            return;
        }

        // Validate dates - all trips can have multiple dates now
        if (!cancelDates || (Array.isArray(cancelDates) && cancelDates.length === 0)) {
            showErrorModal('خطا', 'لطفاً حداقل یک تاریخ برای لغو انتخاب کنید', { duration: 0 });
            return;
        }

        // Show confirmation modal instead of confirm()
        setShowConfirmModal(true);
    };

    const handleConfirmCancel = () => {
        if (!selectedTripId) {
            return;
        }

        setIsCancelling(true);
        setShowConfirmModal(false);

        // Prepare dates for submission - all trips support multiple dates
        const datesToCancel = Array.isArray(cancelDates) ? cancelDates.map(date => {
            let dateStr = null;
            if (date && typeof date === 'object' && 'toDate' in date) {
                // Persian DatePicker returns DateObject - convert to Date first
                const dateObj = date.toDate();
                // Use local date to avoid timezone issues
                const year = dateObj.getFullYear();
                const month = String(dateObj.getMonth() + 1).padStart(2, '0');
                const day = String(dateObj.getDate()).padStart(2, '0');
                dateStr = `${year}-${month}-${day}`;
            } else if (date instanceof Date) {
                // Use local date to avoid timezone issues
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                dateStr = `${year}-${month}-${day}`;
            }

            console.log('Date conversion:', {
                original: date,
                converted: dateStr,
                type: date?.constructor?.name
            });

            return dateStr;
        }).filter(d => d !== null) : [];

        console.log('Dates to cancel:', datesToCancel);
        console.log('Selected trip:', selectedTrip);

        router.post(`/transport/trips/${selectedTripId}/cancel`, {
            dates: datesToCancel,
            is_recurring: selectedTrip?.schedule_id ? true : false
        }, {
            preserveScroll: true,
            onSuccess: (page) => {
                setSelectedTripId('');
                setSelectedTrip(null);
                setCancelDates([]);
                setIsCancelling(false);
                showSuccessModal(
                    'موفقیت',
                    page.props?.flash?.success || 'سفر با موفقیت لغو شد',
                    { duration: 0 }
                );
                // Redirect to cancelled trips page after 2 seconds
                setTimeout(() => {
                    router.visit('/transport/trips/cancelled');
                }, 2000);
            },
            onError: (errors) => {
                setIsCancelling(false);
                showErrorModal(
                    'خطا',
                    errors.trip || errors.dates || 'خطا در لغو سفر. لطفاً دوباره تلاش کنید.',
                    { duration: 0 }
                );
            },
            onFinish: () => {
                setIsCancelling(false);
            }
        });
    };

    return (
        <TransportOperatorLayout title="لغو کردن سفر">
            <Head title="لغو کردن سفر" />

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

            <div className="">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="bg-white px-8 py-6 rounded-2xl shadow-lg border border-red-200">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h1 className="text-3xl font-bold text-gray-900">لغو کردن سفر</h1>
                                    <p className="mt-2 text-gray-600">انتخاب سفر و تاریخ‌های لغو</p>
                                </div>
                                <Link
                                    href="/transport/trips/cancelled"
                                    className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                                >
                                    بازگشت به لیست لغو شده‌ها
                                </Link>
                            </div>
                        </div>
                    </div>



                    {/* Cancel Trip Form */}
                    <div className="bg-white rounded-2xl shadow-lg border border-red-200 p-8">
                        <form onSubmit={handleCancelTrip}>
                            <div className="space-y-6">
                                {/* Trip Selection */}
                                <div>
                                    <label htmlFor="trip_select" className="block text-sm font-medium text-gray-700 mb-2">
                                        انتخاب سفر برای لغو <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        id="trip_select"
                                        value={selectedTripId}
                                        onChange={(e) => handleTripSelect(e.target.value)}
                                        className="block w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 text-base"
                                        required
                                        disabled={isCancelling}
                                    >
                                        <option value="">-- انتخاب سفر --</option>
                                        {upcomingTripsForCancel && upcomingTripsForCancel.map(trip => {
                                            const originName = trip.route?.origin_city?.name;
                                            const destinationName = trip.route?.destination_city?.name;
                                            const isRecurring = Boolean(trip.schedule_id);
                                            const occupancy = trip.total_seats > 0
                                                ? Math.round(((trip.total_seats - (trip.available_seats ?? 0)) / trip.total_seats) * 100)
                                                : 0;
                                            const summaryParts = [
                                                originName && destinationName ? `${originName} ← ${destinationName}` : null,
                                                isRecurring ? 'سفر همیشگی' : (trip.departure_date ? formatDate(trip.departure_date) : null),
                                                trip.departure_time ? formatTime(trip.departure_time) : null,
                                                trip.bus_number ? `اتوبوس ${trip.bus_number}` : null,
                                                trip.bus_type || null,
                                                trip.status_label || trip.status || null,
                                                `${trip.available_seats ?? 0}/${trip.total_seats ?? 0} صندلی خالی`,
                                                `${occupancy}% اشغال`,
                                                trip.bookings_count > 0 ? `${trip.bookings_count} رزرو فعال` : 'بدون رزرو'
                                            ].filter(Boolean);

                                            return (
                                                <option key={trip.id} value={trip.id}>
                                                    {summaryParts.join(' | ')}
                                                </option>
                                            );
                                        })}
                                    </select>
                                    {upcomingTripsForCancel && upcomingTripsForCancel.length === 0 && (
                                        <p className="mt-2 text-sm text-gray-500">هیچ سفر قابل لغویی یافت نشد</p>
                                    )}
                                </div>

                                {/* Trip Details */}
                                {selectedTrip && (
                                    <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl p-6 border border-gray-200">
                                        <div className="flex items-center mb-4">
                                            <div className="p-3 bg-red-100 rounded-lg ml-3">
                                                <FaBus className="w-6 h-6 text-red-600" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-semibold text-gray-900">
                                                    {selectedTrip.route?.origin_city?.name} ← {selectedTrip.route?.destination_city?.name}
                                                </h3>
                                                {selectedTrip.schedule_id && (
                                                    <span className="inline-flex items-center mt-1 px-2 py-1 text-xs font-semibold text-purple-700 bg-purple-100 border border-purple-300 rounded-full">
                                                        سفر
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                            {!selectedTrip.schedule_id && (
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <FaCalendarAlt className="w-5 h-5 text-gray-500" />
                                                    <div>
                                                        <span className="text-xs text-gray-500 block">تاریخ حرکت</span>
                                                        <span className="text-sm font-medium text-gray-900">
                                                            {new Date(selectedTrip.departure_date).toLocaleDateString('fa-IR')}
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                            {selectedTrip.schedule_id && (
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <FaCalendarAlt className="w-5 h-5 text-gray-500" />
                                                    <div>
                                                        <span className="text-xs text-gray-500 block">نوع سفر</span>
                                                        <span className="text-sm font-medium text-gray-900">
                                                            سفر همیشگی (هرروز)
                                                        </span>
                                                    </div>
                                                </div>
                                            )}

                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <FaClock className="w-5 h-5 text-gray-500" />
                                                <div>
                                                    <span className="text-xs text-gray-500 block">زمان حرکت</span>
                                                    <span className="text-sm font-medium text-gray-900">
                                                        {formatTime(selectedTrip.departure_time)} - {selectedTrip.arrival_time ? formatTime(selectedTrip.arrival_time) : 'نامشخص'}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <FaBus className="w-5 h-5 text-gray-500" />
                                                <div>
                                                    <span className="text-xs text-gray-500 block">اتوبوس</span>
                                                    <span className="text-sm font-medium text-gray-900">
                                                        {selectedTrip.bus_number} - {selectedTrip.bus_type}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <FaUsers className="w-5 h-5 text-gray-500" />
                                                <div>
                                                    <span className="text-xs text-gray-500 block">صندلی‌های خالی</span>
                                                    <span className="text-sm font-medium text-gray-900">
                                                        {selectedTrip.available_seats ?? 0} از {selectedTrip.total_seats ?? 0} ({selectedTrip.occupancy_rate ?? 0}% اشغال)
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <FaTimesCircle className="w-5 h-5 text-gray-500" />
                                                <div>
                                                    <span className="text-xs text-gray-500 block">قیمت</span>
                                                    <span className="text-sm font-medium text-gray-900">
                                                        {formatPrice(selectedTrip.price)}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {selectedTrip.bookings_count > 0 && (
                                            <div className="mt-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                                                <div className="flex items-center">
                                                    <FaExclamationTriangle className="w-5 h-5 text-yellow-600 ml-2" />
                                                    <div>
                                                        <span className="text-sm font-medium text-yellow-700">
                                                            این سفر دارای {selectedTrip.bookings_count} رزرو فعال است
                                                        </span>
                                                        <p className="text-xs text-yellow-700 mt-1 leading-relaxed">
                                                            با لغو این سفر، تمامی رزروهای فعال به صورت خودکار لغو و صندلی‌ها آزاد می‌شوند.
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Date Selection */}
                                {selectedTrip && (
                                    <div className="border-t border-gray-200 pt-6">
                                        <label className="block text-sm font-medium text-gray-700 mb-3">
                                            {selectedTrip.schedule_id ? 'تاریخ‌های لغو (برای سفر )' : 'تاریخ‌های لغو'}
                                            <span className="text-red-500">*</span>
                                        </label>
                                        <p className="text-xs text-gray-500 mb-3">
                                            می‌توانید چند تاریخ را انتخاب کنید
                                        </p>

                                        <DatePicker
                                            value={cancelDates}
                                            onChange={setCancelDates}
                                            calendar={persian}
                                            locale={persian_fa}
                                            calendarPosition="bottom-right"
                                            multiple
                                            className="w-full"
                                            inputClass="block w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-red-500 text-base"
                                            minDate={selectedTrip.schedule_id ? new Date() : new Date(selectedTrip.departure_date)}
                                            placeholder="انتخاب تاریخ‌های لغو"
                                            disabled={isCancelling}
                                        />

                                        {Array.isArray(cancelDates) && cancelDates.length > 0 && (
                                            <div className="mt-4">
                                                <p className="text-sm font-medium text-gray-700 mb-2">تاریخ‌های انتخاب شده:</p>
                                                <div className="flex flex-wrap gap-2">
                                                    {cancelDates.map((date, index) => {
                                                        let dateStr = '';
                                                        if (date && typeof date === 'object' && 'toDate' in date) {
                                                            dateStr = date.toDate().toISOString().split('T')[0];
                                                        } else if (date instanceof Date) {
                                                            dateStr = date.toISOString().split('T')[0];
                                                        }
                                                        return (
                                                            <span
                                                                key={index}
                                                                className="inline-flex items-center px-3 py-2 text-sm font-medium text-red-700 bg-red-100 border border-red-300 rounded-full"
                                                            >
                                                                {dateStr ? new Date(dateStr).toLocaleDateString('fa-IR') : ''}
                                                                <button
                                                                    type="button"
                                                                    onClick={() => {
                                                                        const newDates = Array.isArray(cancelDates) ? cancelDates.filter((_, i) => i !== index) : [];
                                                                        setCancelDates(newDates);
                                                                    }}
                                                                    className="mr-2 text-red-600 hover:text-red-800"
                                                                    disabled={isCancelling}
                                                                >
                                                                    <FaTimesCircle className="w-4 h-4" />
                                                                </button>
                                                            </span>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Action Buttons */}
                                <div className="flex items-center justify-end space-x-3 space-x-reverse pt-6 border-t border-gray-200">
                                    <Link
                                        href="/transport/trips/cancelled"
                                        className="px-6 py-3 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                                    >
                                        انصراف
                                    </Link>
                                    <button
                                        type="submit"
                                        disabled={
                                            !selectedTripId ||
                                            isCancelling ||
                                            (!cancelDates || (Array.isArray(cancelDates) && cancelDates.length === 0))
                                        }
                                        className="px-8 py-3 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
                                    >
                                        {isCancelling ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent ml-2"></div>
                                                در حال لغو...
                                            </>
                                        ) : (
                                            <>
                                                <FaTimesCircle className="w-5 h-5 ml-2" />
                                                لغو سفر
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </div>

            {/* Alert Container */}
            <AlertContainer alerts={alerts} onClose={hideAlert} />

            {/* Confirmation Modal */}
            <ReusableModal
                isOpen={showConfirmModal}
                onClose={() => setShowConfirmModal(false)}
                title={selectedTrip?.schedule_id ? "تأیید لغو سفر " : "تأیید لغو سفر"}
                type="warning"
                size="md"
            >
                <div className="text-center">
                    <div className="mb-4">
                        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-yellow-100 mb-4">
                            <FaExclamationTriangle className="h-6 w-6 text-yellow-600" />
                        </div>
                        <p className="text-gray-700 text-lg mb-2">
                            {selectedTrip?.schedule_id
                                ? `آیا از لغو سفر  در ${Array.isArray(cancelDates) ? cancelDates.length : 0} تاریخ انتخاب شده اطمینان دارید؟`
                                : `آیا از لغو این سفر در ${Array.isArray(cancelDates) ? cancelDates.length : 0} تاریخ انتخاب شده اطمینان دارید؟`}
                        </p>
                        {selectedTrip && (
                            <div className="text-sm text-gray-600 space-y-1 mt-3">
                                <p>
                                    مسیر: {selectedTrip.route?.origin_city?.name} ← {selectedTrip.route?.destination_city?.name}
                                </p>
                                {!selectedTrip.schedule_id && (
                                    <p>تاریخ حرکت اصلی: {new Date(selectedTrip.departure_date).toLocaleDateString('fa-IR')}</p>
                                )}
                                {selectedTrip.schedule_id && (
                                    <p>نوع سفر: سفر همیشگی (هرروز)</p>
                                )}
                                {selectedTrip.departure_time && (
                                    <p>زمان حرکت: {formatTime(selectedTrip.departure_time)} - {selectedTrip.arrival_time ? formatTime(selectedTrip.arrival_time) : 'نامشخص'}</p>
                                )}
                            </div>
                        )}
                        {Array.isArray(cancelDates) && cancelDates.length > 0 && (
                            <div className="mt-4">
                                <p className="text-sm font-medium text-gray-700 mb-2">تاریخ‌های انتخاب شده برای لغو:</p>
                                <div className="flex flex-wrap gap-2 justify-center">
                                    {cancelDates.map((date, index) => {
                                        let dateStr = '';
                                        if (date && typeof date === 'object' && 'toDate' in date) {
                                            dateStr = date.toDate().toISOString().split('T')[0];
                                        } else if (date instanceof Date) {
                                            dateStr = date.toISOString().split('T')[0];
                                        }
                                        return (
                                            <span
                                                key={index}
                                                className="inline-flex items-center px-3 py-1 text-xs font-medium text-red-700 bg-red-100 border border-red-300 rounded-full"
                                            >
                                                {dateStr ? new Date(dateStr).toLocaleDateString('fa-IR') : ''}
                                            </span>
                                        );
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                    <div className="flex justify-center space-x-3 space-x-reverse">
                        <button
                            onClick={() => setShowConfirmModal(false)}
                            className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                            disabled={isCancelling}
                        >
                            انصراف
                        </button>
                        <button
                            onClick={handleConfirmCancel}
                            className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center"
                            disabled={isCancelling}
                        >
                            {isCancelling ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin ml-2"></div>
                                    در حال پردازش...
                                </>
                            ) : (
                                <>
                                    <FaTimesCircle className="w-4 h-4 ml-2" />
                                    تأیید لغو
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </ReusableModal>
        </TransportOperatorLayout>
    );
}


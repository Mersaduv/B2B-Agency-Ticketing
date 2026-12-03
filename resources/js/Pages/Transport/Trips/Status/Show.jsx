import { Head } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { useEffect, useMemo, useState } from 'react';
import {
    FaBus,
    FaCalendarAlt,
    FaClock,
    FaMapMarkerAlt,
    FaUsers,
    FaMapMarkedAlt,
    FaArrowLeft,
} from 'react-icons/fa';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import BackButton from '@/Components/BackButton';
import { formatDate, formatTime, formatNumber, formatDateTime } from '@/Utils/formatters';

const statusStyles = {
    upcoming: { label: 'آماده حرکت', badge: 'bg-blue-100 text-blue-700 border border-blue-200' },
    boarding: { label: 'چک‌این در جریان', badge: 'bg-indigo-100 text-indigo-700 border border-indigo-200' },
    in_progress: { label: 'در مسیر', badge: 'bg-green-100 text-green-700 border border-green-200' },
    completed: { label: 'اتمام یافته', badge: 'bg-gray-100 text-gray-600 border border-gray-200' },
    cancelled: { label: 'لغو شده', badge: 'bg-red-100 text-red-700 border border-red-200' },
    draft: { label: 'پیش‌نویس', badge: 'bg-slate-100 text-slate-700 border border-slate-200' },
    unknown: { label: 'نامشخص', badge: 'bg-yellow-100 text-yellow-700 border border-yellow-200' },
};

if (typeof window !== 'undefined' && L?.Icon?.Default) {
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
        iconRetinaUrl: new URL('leaflet/dist/images/marker-icon-2x.png', import.meta.url).href,
        iconUrl: new URL('leaflet/dist/images/marker-icon.png', import.meta.url).href,
        shadowUrl: new URL('leaflet/dist/images/marker-shadow.png', import.meta.url).href,
    });
}

function LiveStatusBadge({ status }) {
    if (!status) {
        return (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
                نامشخص
            </span>
        );
    }

    const config = statusStyles[status.key] ?? statusStyles.unknown;

    return (
        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${status.badge_class ?? config.badge}`}>
            {status.label ?? config.label}
        </span>
    );
}

function formatOccupancy(occupancy) {
    if (occupancy === null || occupancy === undefined || Number.isNaN(Number(occupancy))) return '—';
    const formatter = new Intl.NumberFormat('en-US', {
        maximumFractionDigits: 1,
        minimumFractionDigits: 0,
    });
    return `${formatter.format(Number(occupancy))}%`;
}

export default function TripStatusShow({ trip, passengerGroups = [], scanLogs = [], routePath = {} }) {
    const groups = Array.isArray(passengerGroups) ? passengerGroups : [];
    const [isClient, setIsClient] = useState(false);
    useEffect(() => {
        setIsClient(true);
    }, []);

    const originName = trip?.route?.origin?.name ?? 'نامشخص';
    const destinationName = trip?.route?.destination?.name ?? 'نامشخص';
    const tripCode = trip?.trip_code ?? '—';
    const vehicleModel = trip?.vehicle?.model ?? trip?.bus_type ?? 'نامشخص';
    const vehiclePlate = trip?.vehicle?.bus_number || trip?.vehicle?.plate_number || '—';
    const totalSeats = formatNumber(trip?.total_seats ?? 0);
    const availableSeats = formatNumber(trip?.available_seats ?? 0);
    const confirmedPassengers = formatNumber(trip?.confirmed_passengers_count ?? trip?.passengers_confirmed_total ?? 0);
    const totalPassengers = formatNumber(trip?.passengers_count ?? trip?.passengers_total ?? 0);
    const pendingPassengers = formatNumber(trip?.pending_passengers_count ?? trip?.passengers_pending_total ?? 0);
    const departureDateLabel = formatDate(trip?.departure_datetime ?? trip?.departure_date);
    const departureTimeLabel = trip?.departure_time;
    const arrivalTimeLabel = trip?.arrival_time;
    const boardingStartLabel = formatDateTime(trip?.boarding_start) || '—';
    const latestScanTime = trip?.latest_scan?.scanned_at ? formatDateTime(trip?.latest_scan?.scanned_at) : null;
    const latestScanLocation = trip?.latest_scan?.location_name ?? null;

    const checkpointMarkers = useMemo(() => {
        if (!routePath?.checkpoints || !Array.isArray(routePath.checkpoints)) {
            return [];
        }
        return routePath.checkpoints.filter((point) => typeof point.lat === 'number' && typeof point.lng === 'number');
    }, [routePath]);

    const mapCenter = useMemo(() => {
        if (routePath?.origin && routePath?.destination) {
            return [
                (routePath.origin.lat + routePath.destination.lat) / 2,
                (routePath.origin.lng + routePath.destination.lng) / 2,
            ];
        }

        if (checkpointMarkers.length > 0) {
            const [latSum, lngSum] = checkpointMarkers.reduce(
                (acc, point) => [acc[0] + point.lat, acc[1] + point.lng],
                [0, 0]
            );
            return [latSum / checkpointMarkers.length, lngSum / checkpointMarkers.length];
        }
        return [34.5553, 69.2075]; // Kabul fallback
    }, [routePath, checkpointMarkers]);

    const bounds = useMemo(() => {
        const points = [];

        if (routePath?.origin) {
            points.push([routePath.origin.lat, routePath.origin.lng]);
        }

        if (routePath?.destination) {
            points.push([routePath.destination.lat, routePath.destination.lng]);
        }

        checkpointMarkers.forEach((point) => {
            points.push([point.lat, point.lng]);
        });

        if (!isClient || points.length === 0) {
            return null;
        }
        return L.latLngBounds(points);
    }, [isClient, routePath, checkpointMarkers]);

    const passengerListTotal = formatNumber(
        trip?.passengers_count ?? groups.reduce((sum, group) => sum + (group?.count ?? 0), 0)
    );

    const detailItems = [
        { label: 'عنوان سفر', value: trip?.trip_title ?? '—' },
        { label: 'نوع بس', value: trip?.bus_type ?? vehicleModel ?? '—' },
        { label: 'شماره بس', value: trip?.bus_number ?? '—' },
        { label: 'مدل/پلیت وسیله', value: vehiclePlate !== '—' ? `${vehicleModel} | ${vehiclePlate}` : vehicleModel },
    ];

    function InfoTile({ icon: Icon, iconClass = 'text-blue-500', label, value, hint }) {
        return (
            <div className="rounded-2xl border border-gray-100 bg-gradient-to-br from-white to-gray-50 p-5 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-medium text-gray-500">
                    {Icon && <Icon className={`w-4 h-4 ${iconClass}`} />}
                    <span>{label}</span>
                </div>
                <div className="mt-2 text-base font-semibold text-gray-900 leading-relaxed">{value}</div>
                {hint && <div className="mt-2 text-xs text-gray-500 leading-relaxed">{hint}</div>}
            </div>
        );
    }

    const renderTicketStatusBadge = (status) => {
        const map = {
            confirmed: { label: 'تأیید شده', className: 'bg-green-100 text-green-700' },
            completed: { label: 'تکمیل شده', className: 'bg-blue-100 text-blue-700' },
            pending: { label: 'در انتظار', className: 'bg-yellow-100 text-yellow-700' },
            cancelled: { label: 'لغو شده', className: 'bg-red-100 text-red-700' },
        };

        const config = map[status] ?? { label: 'نامشخص', className: 'bg-gray-100 text-gray-600' };

        return (
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${config.className}`}>
                {config.label}
            </span>
        );
    };

    const renderPaymentStatusBadge = (paymentStatus) => {
        if (!paymentStatus) {
            return (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600">
                    نامشخص
                </span>
            );
        }

        const normalized = String(paymentStatus).toLowerCase();

        const map = {
            completed: { label: 'پرداخت شده', className: 'bg-emerald-100 text-emerald-700' },
            pending: { label: 'در انتظار', className: 'bg-yellow-100 text-yellow-700' },
            failed: { label: 'ناموفق', className: 'bg-red-100 text-red-700' },
            cancelled: { label: 'لغو شده', className: 'bg-gray-100 text-gray-600' },
        };

        const config = map[normalized] ?? { label: paymentStatus, className: 'bg-gray-100 text-gray-600' };

        return (
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${config.className}`}>
                {config.label}
            </span>
        );
    };

    return (
        <TransportOperatorLayout title="جزئیات وضعیت سفر">
            <Head title={`جزئیات سفر ${trip?.trip_code ?? ''}`} />

            <div className="py-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
                    <div className="flex flex-col gap-5">
                        <BackButton href="/transport/trips/status" className="self-start" />

                        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-6">
                            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                                <div className="space-y-3">
                                    <div className="text-sm font-semibold text-gray-500">
                                        کد سفر: <span className="text-gray-900">{tripCode}</span>
                                    </div>
                                    <div className="text-2xl md:text-3xl font-extrabold text-gray-900 flex items-center gap-2 flex-wrap">
                                        <span className="text-blue-600 font-medium">{originName}</span>
                                        <FaArrowLeft className="w-5 h-5 text-gray-400" />
                                        <span className="text-emerald-600 font-medium">{destinationName}</span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500">
                                        <span className="flex items-center gap-1.5">
                                            <FaBus className="w-4 h-4 text-gray-400" />
                                            {vehicleModel}
                                        </span>
                                        <span>|</span>
                                        <span>شماره بس: {trip?.bus_number ?? '—'}</span>
                                        {latestScanTime && (
                                            <>
                                                <span>|</span>
                                                <span>
                                                    آخرین ثبت: {latestScanTime}
                                                    {latestScanLocation ? ` (${latestScanLocation})` : ''}
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </div>
                                <LiveStatusBadge status={trip?.live_status} />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                                <InfoTile
                                    icon={FaCalendarAlt}
                                    label="زمان حرکت"
                                    value={departureDateLabel || '—'}
                                    hint={departureTimeLabel ? `ساعت حرکت: ${departureTimeLabel}` : undefined}
                                />
                                <InfoTile
                                    icon={FaClock}
                                    iconClass="text-indigo-500"
                                    label="رسیدن تخمینی"
                                    value={arrivalTimeLabel || '—'}
                                    hint={'-'}
                                />
                                <InfoTile
                                    icon={FaUsers}
                                    iconClass="text-green-500"
                                    label="وضعیت مسافران"
                                    value={`${confirmedPassengers} نفر`}
                                    hint={`کل مسافران: ${totalPassengers}${pendingPassengers !== '0' ? ` | در انتظار: ${pendingPassengers}` : ''}`}
                                />
                                <InfoTile
                                    icon={FaBus}
                                    iconClass="text-orange-500"
                                    label="ظرفیت و صندلی‌ها"
                                    value={`${totalSeats} صندلی`}
                                    hint={`صندلی آزاد: ${availableSeats} | اشغال: ${formatOccupancy(trip?.occupancy_rate)}`}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
                        <div className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                            <FaMapMarkedAlt className="w-5 h-5 text-blue-500" />
                            <span>نقشه مسیر و نقاط ثبت شده</span>
                        </div>
                        {trip?.live_status?.description && (
                            <p className="text-sm text-gray-500 leading-relaxed">
                                {trip.live_status.description}
                            </p>
                        )}

                        <div className="relative rounded-2xl overflow-hidden border border-gray-100">
                            {isClient ? (
                                <MapContainer
                                    center={mapCenter}
                                    zoom={7}
                                    style={{ height: '420px', width: '100%' }}
                                    bounds={bounds ?? undefined}
                                    scrollWheelZoom={false}
                                >
                                    <TileLayer
                                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                    />

                                    {routePath?.origin && (
                                        <Marker position={[routePath.origin.lat, routePath.origin.lng]}>
                                            <Popup>
                                                <strong>مبدأ</strong>
                                                <br />
                                                {routePath.origin.label}
                                            </Popup>
                                        </Marker>
                                    )}

                                    {routePath?.destination && (
                                        <Marker position={[routePath.destination.lat, routePath.destination.lng]}>
                                            <Popup>
                                                <strong>مقصد</strong>
                                                <br />
                                                {routePath.destination.label}
                                            </Popup>
                                        </Marker>
                                    )}

                                    {routePath?.via?.map((point, index) => (
                                        <Marker key={`via-${index}`} position={[point.lat, point.lng]}>
                                            <Popup>
                                                <strong>نقطه عبوری</strong>
                                                <br />
                                                {point.label}
                                            </Popup>
                                        </Marker>
                                    ))}

                                    {checkpointMarkers.map((point, index) => (
                                        <Marker key={`checkpoint-${index}`} position={[point.lat, point.lng]}>
                                            <Popup>
                                                <strong>نقطه ثبت شده</strong>
                                                <br />
                                                {point.label}
                                                <br />
                                                {point.scanned_at ? formatDateTime(point.scanned_at) : 'زمان نامشخص'}
                                                {point.passenger_name && (
                                                    <>
                                                        <br />
                                                        مسافر: {point.passenger_name}
                                                    </>
                                                )}
                                            </Popup>
                                        </Marker>
                                    ))}

                                </MapContainer>
                            ) : (
                                <div className="flex items-center justify-center h-72 text-gray-500 text-sm">
                                    در حال بارگذاری نقشه...
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
                        <div className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                            <FaClock className="w-5 h-5 text-indigo-500" />
                            <span>جزئیات سفر</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                            {detailItems.map((item) => (
                                <div key={item.label} className="rounded-2xl border border-gray-100 bg-gray-50/80 p-4">
                                    <div className="text-xs font-medium text-gray-500">{item.label}</div>
                                    <div className="mt-2 text-sm font-semibold text-gray-900 leading-relaxed break-words">
                                        {item.value}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm">
                        <div className="border-b border-gray-100 px-6 py-4 flex items-center justify-between flex-wrap gap-3">
                            <div className="flex items-center gap-2 text-lg font-semibold text-gray-900">
                                <FaUsers className="w-5 h-5 text-blue-500" />
                                <span>لیست مسافران</span>
                            </div>
                            <div className="text-sm text-gray-500">
                                مجموع مسافران: <span className="font-semibold text-gray-900">{passengerListTotal}</span>
                            </div>
                        </div>
                        {groups.length === 0 ? (
                            <div className="px-6 py-10 text-center text-sm text-gray-500">
                                مسافری برای این سفر ثبت نشده است.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wide">
                                                #
                                            </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wide">
                                                PNR / مرجع
                                            </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wide">
                                                مسافران
                                            </th>
                                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wide">
                                                صندلی‌ها
                                            </th>
                                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wide">
                                                تعداد
                                            </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wide">
                                                آژانس
                                            </th>
                                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wide">
                                                وضعیت بلیط
                                            </th>
                                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wide">
                                                وضعیت پرداخت
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {groups.map((group, index) => {
                                            const passengersList = Array.isArray(group.passengers) ? group.passengers : [];
                                            const seatNumbers = Array.isArray(group.seat_numbers) ? group.seat_numbers : [];
                                            const countDisplay = formatNumber(group.count ?? passengersList.length ?? 1);
                                            const pnrCode = group.pnr ?? group.booking_reference ?? '—';

                                            return (
                                                <tr key={group.id ?? index} className="hover:bg-gray-50 transition-colors">
                                                    <td className="px-4 py-4 text-sm text-gray-500 text-center align-top">{index + 1}</td>
                                                    <td className="px-4 py-4 text-sm text-gray-800 align-top">
                                                        <div className="space-y-1">
                                                            <div className="font-semibold text-blue-600">{pnrCode}</div>
                                                            {group.booking_reference && (
                                                                <div className="text-xs text-gray-400">مرجع: {group.booking_reference}</div>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4 text-sm text-gray-800 align-top">
                                                        <div className="space-y-1">
                                                            {passengersList.length === 0 ? (
                                                                <span className="text-xs text-gray-400">نامشخص</span>
                                                            ) : (
                                                                passengersList.map((passenger, idx) => (
                                                                    <div key={`${passenger.name}-${idx}`} className="flex items-center gap-2 leading-relaxed">
                                                                        <span>{passenger.name}</span>
                                                                        {passenger.type_label && (
                                                                            <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 text-[11px]">
                                                                                {passenger.type_label}
                                                                            </span>
                                                                        )}
                                                                        {passenger.role === 'supervisor' && (
                                                                            <span className="text-[11px] text-blue-500 font-medium">(سرپرست)</span>
                                                                        )}
                                                                    </div>
                                                                ))
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4 text-sm text-gray-800 align-top">
                                                        {seatNumbers.length === 0 ? (
                                                            <span className="text-xs text-gray-400">—</span>
                                                        ) : (
                                                            <div className="flex flex-wrap justify-center gap-1">
                                                                {seatNumbers.map((seat) => (
                                                                    <span key={seat} className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 text-xs font-medium">
                                                                        {seat}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4 text-sm text-gray-800 align-top text-center">
                                                        {countDisplay}
                                                    </td>
                                                    <td className="px-4 py-4 text-sm text-gray-800 align-top">
                                                        {group.agency ?? '—'}
                                                    </td>
                                                    <td className="px-4 py-4 text-sm text-gray-800 align-top text-center">
                                                        {renderTicketStatusBadge(group.status)}
                                                    </td>
                                                    <td className="px-4 py-4 text-sm text-gray-800 align-top text-center">
                                                        {renderPaymentStatusBadge(group.payment_status)}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
                        <div className="border-b border-gray-100 px-5 py-4 flex items-center space-x-2 space-x-reverse">
                            <FaMapMarkerAlt className="w-5 h-5 text-green-500" />
                            <h3 className="text-lg font-semibold text-gray-900">آخرین اسکن‌ها</h3>
                        </div>
                        <div className="max-h-[360px] overflow-y-auto">
                            <ul className="divide-y divide-gray-100">
                                {scanLogs.length === 0 && (
                                    <li className="px-5 py-6 text-center text-sm text-gray-500">
                                        هنوز موقعیتی ثبت نشده است.
                                    </li>
                                )}
                                {scanLogs.map((log) => (
                                    <li key={log.id} className="px-5 py-4 hover:bg-gray-50 transition">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <p className="text-sm font-semibold text-gray-900">
                                                    {log.location_name ?? 'نامشخص'}
                                                </p>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    {log.scanned_at ? formatDateTime(log.scanned_at) : 'زمان نامشخص'}
                                                </p>
                                                {log.passenger_name && (
                                                    <p className="text-xs text-gray-500 mt-1">
                                                        مسافر: {log.passenger_name}
                                                    </p>
                                                )}
                                            </div>
                                            <span className="text-xs text-gray-400">
                                                {log.scanner_label ?? log.scanner_type ?? ''}
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </TransportOperatorLayout>
    );
}


import { Head, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import BackButton from '@/Components/BackButton';
import { formatCurrency, formatDeparture, formatNumber } from '@/Utils/formatters';

export default function TripShow({ trip }) {
    const origin = trip.route?.origin_city?.name || trip.route?.originCity?.name || '—';
    const destination = trip.route?.destination_city?.name || trip.route?.destinationCity?.name || '—';

    return (
        <TransportOperatorLayout title="جزئیات سفر">
            <Head title="جزئیات سفر" />
            <div className="flex items-center justify-between mb-6">
                <BackButton />
                <div className="flex gap-2">
                    <Link href={`/transport/trips/${trip.id}/edit`} className="px-4 py-2 rounded-lg border">ویرایش</Link>
                    <Link href={`/transport/trips/${trip.id}/seat-map`} className="px-4 py-2 rounded-lg border">نقشه صندلی</Link>
                    <Link href={`/transport/trips/${trip.id}/manifest`} className="px-4 py-2 rounded-lg bg-sky-600 text-white">مانیفست</Link>
                </div>
            </div>
            <div className="rounded-xl border bg-white p-6 space-y-2">
                <h1 className="text-2xl font-bold">{origin} ← {destination}</h1>
                <p>اتوبوس: {trip.bus_number || trip.vehicle?.bus_number}</p>
                <p>تاریخ حرکت: {formatDeparture(trip.departure_date, trip.departure_time) || '—'}</p>
                <p>وضعیت: {trip.status}</p>
                <p>ظرفیت: {formatNumber(trip.total_seats)} — آزاد: {formatNumber(trip.available_seats)}</p>
                <p>قیمت: {formatCurrency(trip.price)}</p>
            </div>
        </TransportOperatorLayout>
    );
}

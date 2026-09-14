import { Head, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import BackButton from '@/Components/BackButton';

export default function ShowVehicle({ vehicle }) {
    return (
        <TransportOperatorLayout title="پروفایل اتوبوس">
            <Head title={vehicle.bus_number} />
            <div className="flex items-center justify-between mb-6">
                <BackButton />
                <Link href={`/transport/fleet/vehicles/${vehicle.id}/edit`} className="px-4 py-2 rounded-lg bg-sky-600 text-white">
                    ویرایش
                </Link>
            </div>
            <div className="rounded-xl border bg-white p-6 space-y-2">
                <h1 className="text-2xl font-bold">{vehicle.bus_number}</h1>
                <p>نوع: {vehicle.bus_type} — مدل: {vehicle.model} ({vehicle.year})</p>
                <p>ظرفیت: {vehicle.seat_capacity}</p>
                <p>وضعیت: {vehicle.status}</p>
                <p>رانندگان: {(vehicle.drivers || []).map((d) => d.name).join('، ') || '—'}</p>
            </div>
        </TransportOperatorLayout>
    );
}

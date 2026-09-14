import { Head, Link } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';

export default function Holds({ holds = [] }) {
    return (
        <AgencyLayout title="قفل‌های موقت">
            <Head title="قفل‌های موقت" />
            <h1 className="text-2xl font-bold mb-4">صندلی‌های قفل‌شده</h1>
            <div className="rounded-xl border bg-white overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                        <tr>
                            {['صندلی', 'سفر', 'انقضا'].map((h) => <th key={h} className="p-3 text-right">{h}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {holds.map((hold) => (
                            <tr key={hold.id} className="border-t">
                                <td className="p-3">{hold.seat_no}</td>
                                <td className="p-3">
                                    <Link className="text-sky-700" href={`/agency/bookings/create?trip_id=${hold.trip_id}`}>
                                        {hold.trip?.route?.origin_city?.name} → {hold.trip?.route?.destination_city?.name}
                                    </Link>
                                </td>
                                <td className="p-3">{hold.hold_expires_at}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {holds.length === 0 && <p className="p-6 text-gray-500">قفل فعالی نیست.</p>}
            </div>
        </AgencyLayout>
    );
}

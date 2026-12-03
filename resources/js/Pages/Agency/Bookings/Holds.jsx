import { Head, Link, router } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import ModernPagination from '@/Components/ModernPagination';
import { csrfFetch } from '@/Utils/csrf';

export default function Holds({ holds = { data: [] } }) {
    const holdItems = Array.isArray(holds) ? holds : holds?.data || [];

    const releaseHold = async (hold) => {
        if (!hold.hold_token) {
            return;
        }

        const response = await csrfFetch('/agency/bookings/release-seat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify({
                seat_id: hold.id,
                hold_token: hold.hold_token,
            }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok || data.success === false) {
            alert(data.message || 'آزادسازی صندلی انجام نشد.');
            return;
        }

        router.reload();
    };

    return (
        <AgencyLayout title="قفل‌های موقت">
            <Head title="قفل‌های موقت" />
            <h1 className="text-2xl font-bold mb-4">صندلی‌های قفل‌شده</h1>
            <p className="text-sm text-gray-600 mb-4">
                فقط رزرو موقت بدون بلیت اینجا دیده می‌شود. پس از صدور، صندلی به وضعیت pending می‌رود.
            </p>
            <div className="rounded-xl border bg-white overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                        <tr>
                            {['صندلی', 'سفر', 'انقضا', 'عملیات'].map((h) => (
                                <th key={h} className="p-3 text-right">{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {holdItems.map((hold) => (
                            <tr key={hold.id} className="border-t">
                                <td className="p-3">{hold.seat_no}</td>
                                <td className="p-3">
                                    <Link className="text-sky-700" href={`/agency/bookings/create?trip_id=${hold.trip_id}`}>
                                        {hold.trip?.route?.origin_city?.name || hold.trip?.route?.originCity?.name} → {hold.trip?.route?.destination_city?.name || hold.trip?.route?.destinationCity?.name}
                                    </Link>
                                </td>
                                <td className="p-3">{hold.hold_expires_at}</td>
                                <td className="p-3">
                                    <button
                                        type="button"
                                        className="text-red-600 hover:underline"
                                        onClick={() => releaseHold(hold)}
                                    >
                                        آزاد کردن
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {holdItems.length === 0 && <p className="p-6 text-gray-500">قفل فعالی نیست.</p>}
                <ModernPagination links={holds?.links} meta={holds?.meta || holds} />
            </div>
        </AgencyLayout>
    );
}

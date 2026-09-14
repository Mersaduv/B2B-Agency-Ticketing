import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { Head } from '@inertiajs/react';

export default function HoldRules({ minutes = 15 }) {
    return (
        <TransportOperatorLayout title="قوانین نگهداری">
            <Head title="قوانین نگهداری" />
            <div className="rounded-xl border bg-white p-6 max-w-lg">
                <h1 className="text-xl font-bold mb-2">قفل موقت صندلی</h1>
                <p className="text-gray-600">مدت نگهداری پیش‌فرض هنگام صدور بلیت آژانس <strong>{minutes} دقیقه</strong> است. مسدود کردن صندلی از نقشه صندلی هر سفر انجام می‌شود.</p>
            </div>
        </TransportOperatorLayout>
    );
}

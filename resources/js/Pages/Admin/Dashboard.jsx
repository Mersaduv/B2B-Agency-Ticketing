import { Head, Link } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

export default function AdminDashboard({ auth, stats = {} }) {
    const user = auth.user;
    const cards = [
        { label: 'آژانس‌ها', value: stats.agencies ?? 0, href: '/admin/agencies' },
        { label: 'احراز هویت آژانس‌ها', value: stats.pendingKyc ?? 0, href: '/admin/agencies?kyc_status=pending' },
        { label: 'شرکت‌های حمل', value: stats.companies ?? 0, href: '/admin/transport-companies' },
        { label: 'احراز هویت شرکت‌ها', value: stats.pendingVerification ?? 0, href: '/admin/transport-companies/verification/review' },
        { label: 'شارژ در انتظار', value: stats.pendingTopups ?? 0, href: '/admin/wallet/topup-requests' },
        { label: 'بلیت امروز', value: stats.todayBookings ?? 0, href: '/admin/bookings' },
        { label: 'سفرهای پیش‌رو', value: stats.upcomingTrips ?? 0, href: '/admin/trips' },
    ];

    return (
        <AdminLayout title="داشبورد مدیریت">
            <Head title="داشبورد مدیریت" />
            <div className="space-y-6">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">
                        خوش آمدید، {user?.name}!
                    </h1>
                    <p className="text-gray-600">نمای کلی وضعیت پلتفرم</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    {cards.map((card) => (
                        <Link
                            key={card.label}
                            href={card.href}
                            className="rounded-xl border bg-white p-5 shadow-sm hover:border-sky-300 hover:shadow"
                        >
                            <div className="text-sm text-gray-500">{card.label}</div>
                            <div className="mt-2 text-2xl font-bold text-gray-900">{card.value}</div>
                        </Link>
                    ))}
                </div>
            </div>
        </AdminLayout>
    );
}

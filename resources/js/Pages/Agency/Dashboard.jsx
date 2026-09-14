import { Head, Link } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import { FaUsers, FaBuilding, FaTicketAlt, FaCheckCircle, FaWallet } from 'react-icons/fa';

export default function AgencyDashboard({ stats, agency }) {
    const getKycStatus = () => agency?.kyc_status || 'pending';
    const isKycApproved = () => getKycStatus() === 'approved';

    const quickStats = [
        { title: 'کل کاربران', value: stats?.totalUsers || 0, icon: FaUsers, href: '/agency/staff' },
        { title: 'کاربران فعال', value: stats?.activeUsers || 0, icon: FaCheckCircle, href: '/agency/staff' },
        { title: 'کل کارکنان', value: stats?.totalStaff || 0, icon: FaBuilding, href: '/agency/staff' },
        { title: 'بلیت‌های صادرشده', value: stats?.totalTickets || 0, icon: FaTicketAlt, href: '/agency/bookings' },
        { title: 'بلیت امروز', value: stats?.todayTickets || 0, icon: FaTicketAlt, href: '/agency/bookings' },
        { title: 'موجودی کیف پول', value: Number(stats?.walletBalance || 0).toLocaleString(), icon: FaWallet, href: '/agency/wallet' },
    ];

    return (
        <AgencyLayout title="داشبورد آژانس">
            <Head title="داشبورد آژانس" />
            <div className="space-y-6">
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
                    <h1 className="text-2xl font-bold text-gray-900 mb-2">خوش آمدید به پنل آژانس</h1>
                    <p className="text-gray-600">
                        {agency?.name ? `${agency.name} — ` : ''}
                        {isKycApproved() ? 'احراز هویت تایید شده است.' : 'برای صدور بلیت ابتدا احراز هویت را تکمیل کنید.'}
                    </p>
                    {!isKycApproved() && (
                        <Link href="/agency/kyc" className="inline-block mt-4 px-4 py-2 rounded-lg bg-blue-600 text-white">
                            ارسال مدارک KYC
                        </Link>
                    )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {quickStats.map((item) => (
                        <Link key={item.title} href={item.href} className="rounded-xl border bg-white p-5 shadow-sm hover:shadow">
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-sm text-gray-500">{item.title}</div>
                                    <div className="mt-2 text-2xl font-bold text-gray-900">{item.value}</div>
                                </div>
                                <item.icon className="h-8 w-8 text-blue-500" />
                            </div>
                        </Link>
                    ))}
                </div>
                {isKycApproved() && (
                    <Link
                        href="/agency/bookings/create"
                        className="inline-flex px-5 py-3 rounded-lg bg-sky-600 text-white font-medium"
                    >
                        صدور بلیت جدید
                    </Link>
                )}
            </div>
        </AgencyLayout>
    );
}

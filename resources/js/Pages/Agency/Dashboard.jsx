import { Head, Link } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import { FaUsers, FaBuilding, FaTicketAlt, FaChartLine, FaClock, FaCheckCircle, FaExclamationTriangle, FaFileAlt, FaShieldAlt } from 'react-icons/fa';

export default function AgencyDashboard({ stats, agency }) {
    // KYC Status functions
    const getKycStatus = () => {
        if (!agency) return 'unknown';
        return agency.kyc_status || 'pending';
    };

    const isKycApproved = () => {
        return getKycStatus() === 'approved';
    };

    const isKycPending = () => {
        return getKycStatus() === 'pending';
    };

    const isKycRejected = () => {
        return getKycStatus() === 'rejected';
    };

    const getKycStatusMessage = () => {
        const status = getKycStatus();
        switch (status) {
            case 'approved':
                return 'احراز هویت تایید شده';
            case 'pending':
                return 'در انتظار احراز هویت';
            case 'rejected':
                return 'احراز هویت رد شده';
            case 'under_review':
                return 'در حال بررسی';
            default:
                return 'لطفاً مدارک احراز هویت خود را ارسال کنید';
        }
    };

    const quickStats = [
        {
            title: 'کل کاربران',
            value: stats?.totalUsers || 0,
            icon: FaUsers,
            color: 'from-blue-500 to-blue-600',
            bgColor: 'bg-blue-50',
            textColor: 'text-blue-600',
        },
        {
            title: 'کاربران فعال',
            value: stats?.activeUsers || 0,
            icon: FaCheckCircle,
            color: 'from-green-500 to-green-600',
            bgColor: 'bg-green-50',
            textColor: 'text-green-600',
        },
        {
            title: 'کل کارکنان',
            value: stats?.totalStaff || 0,
            icon: FaBuilding,
            color: 'from-purple-500 to-purple-600',
            bgColor: 'bg-purple-50',
            textColor: 'text-purple-600',
        },
        {
            title: 'بلیت‌های فروخته شده',
            value: stats?.totalTickets || 0,
            icon: FaTicketAlt,
            color: 'from-orange-500 to-orange-600',
            bgColor: 'bg-orange-50',
            textColor: 'text-orange-600',
        },
    ];

    return (
        <AgencyLayout title="داشبورد آژانس">
            <Head title="داشبورد آژانس" />

            <div className="space-y-6">
                {/* Welcome Section */}
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-6 border border-blue-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 mb-2">
                                خوش آمدید به پنل آژانس
                            </h1>
                            <p className="text-gray-600">
                                مدیریت کامل آژانس و کاربران خود را از اینجا انجام دهید
                            </p>
                        </div>
                        <div className="p-4 bg-white rounded-lg shadow-sm">
                            <FaChartLine className="h-8 w-8 text-blue-600" />
                        </div>
                    </div>
                </div>

                {/* Quick Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {quickStats.map((stat, index) => (
                        <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                            <div className="flex items-center justify-between mb-4">
                                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                                    <stat.icon className={`h-6 w-6 ${stat.textColor}`} />
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-bold text-gray-900">
                                        {stat.value.toLocaleString('fa-IR')}
                                    </div>
                                    <div className="text-sm text-gray-600">
                                        {stat.title}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Recent Activity */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Recent Users */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                        <div className="p-6 border-b border-gray-200">
                            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                                <FaUsers className="h-5 w-5 text-blue-600 ml-2" />
                                کاربران اخیر
                            </h3>
                        </div>
                        <div className="p-6">
                            <div className="space-y-4">
                                {stats?.recentUsers?.length > 0 ? (
                                    stats.recentUsers.map((user, index) => (
                                        <div key={index} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                                            <div className="flex items-center space-x-3 space-x-reverse">
                                                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-semibold">
                                                    {user.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="text-sm font-medium text-gray-900">
                                                        {user.name}
                                                    </div>
                                                    <div className="text-xs text-gray-500">
                                                        {user.email}
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="flex items-center text-xs text-gray-500">
                                                <FaClock className="h-3 w-3 ml-1" />
                                                {user.created_at}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-8 text-gray-500">
                                        <FaUsers className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                                        <p>هیچ کاربری یافت نشد</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                        <div className="p-6 border-b border-gray-200">
                            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                                <FaBuilding className="h-5 w-5 text-purple-600 ml-2" />
                                عملیات سریع
                            </h3>
                        </div>
                        <div className="p-6">
                            <div className="grid grid-cols-1 gap-3">
                                <a
                                    href="/agency/user-management"
                                    className="flex items-center justify-between p-4 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                                >
                                    <div className="flex items-center">
                                        <FaUsers className="h-5 w-5 text-blue-600 ml-3" />
                                        <span className="text-sm font-medium text-blue-900">مدیریت کارکنان</span>
                                    </div>
                                    <span className="text-blue-600">→</span>
                                </a>

                                <a
                                    href="/agency/kyc"
                                    className="flex items-center justify-between p-4 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
                                >
                                    <div className="flex items-center">
                                        <FaCheckCircle className="h-5 w-5 text-green-600 ml-3" />
                                        <span className="text-sm font-medium text-green-900">تکمیل مدارک KYC</span>
                                    </div>
                                    <span className="text-green-600">→</span>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AgencyLayout>
    );
}

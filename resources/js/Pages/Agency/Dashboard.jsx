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
            </div>
        </AgencyLayout>
    );
}

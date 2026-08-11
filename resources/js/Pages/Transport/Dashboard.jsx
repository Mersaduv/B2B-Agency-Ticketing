import { Head, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { FaBus, FaRoute, FaTicketAlt, FaChartLine, FaClock, FaCheckCircle, FaExclamationTriangle, FaMapMarkedAlt, FaUsers, FaDollarSign, FaTruck, FaCalendarAlt } from 'react-icons/fa';

export default function TransportDashboard({ stats, company }) {
    // Verification Status functions
    const getVerificationStatus = () => {
        if (!company) return 'unknown';
        return company.verification_status || 'pending';
    };

    const isVerificationApproved = () => {
        return getVerificationStatus() === 'approved';
    };

    const isVerificationPending = () => {
        return getVerificationStatus() === 'pending';
    };

    const isVerificationRejected = () => {
        return getVerificationStatus() === 'rejected';
    };

    const getVerificationStatusMessage = () => {
        const status = getVerificationStatus();
        switch (status) {
            case 'approved':
                return 'احراز هویت تایید شده';
            case 'pending':
                return 'در انتظار احراز هویت';
            case 'rejected':
                return 'احراز هویت رد شده';
            default:
                return 'لطفاً مدارک احراز هویت خود را ارسال کنید';
        }
    };

    const quickStats = [
        {
            title: 'سفرهای فعال',
            value: stats?.activeTrips || 0,
            icon: FaBus,
            color: 'from-blue-500 to-blue-600',
            bgColor: 'bg-blue-50',
            textColor: 'text-blue-600',
        },
        {
            title: 'درصد اشغال',
            value: `${stats?.occupancyRate || 0}%`,
            icon: FaChartLine,
            color: 'from-sky-500 to-sky-600',
            bgColor: 'bg-sky-50',
            textColor: 'text-sky-600',
        },
        {
            title: 'درآمد امروز',
            value: `${stats?.todayRevenue || 0} افغانی`,
            icon: FaDollarSign,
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

    const liveTrips = [
        {
            id: 1,
            route: 'کابل - هرات',
            busNumber: 'KBL-001',
            departureTime: '08:00',
            status: 'on-time',
            occupancy: 85,
            driver: 'احمد محمدی'
        },
        {
            id: 2,
            route: 'کابل - مزار شریف',
            busNumber: 'KBL-002',
            departureTime: '10:30',
            status: 'delayed',
            occupancy: 60,
            driver: 'محمد کریمی'
        },
        {
            id: 3,
            route: 'کابل - قندهار',
            busNumber: 'KBL-003',
            departureTime: '14:00',
            status: 'on-time',
            occupancy: 95,
            driver: 'علی احمدی'
        }
    ];

    const alerts = [
        {
            type: 'warning',
            message: 'سفر کابل-هرات با 15 دقیقه تاخیر',
            time: '2 دقیقه پیش'
        },
        {
            type: 'info',
            message: 'ظرفیت سفر کابل-قندهار 95% پر شده',
            time: '5 دقیقه پیش'
        },
        {
            type: 'success',
            message: 'سفر کابل-مزار شریف با موفقیت تکمیل شد',
            time: '10 دقیقه پیش'
        }
    ];

    const getStatusColor = (status) => {
        switch (status) {
            case 'on-time':
                return 'text-sky-600 bg-sky-50';
            case 'delayed':
                return 'text-yellow-600 bg-yellow-50';
            case 'cancelled':
                return 'text-red-600 bg-red-50';
            default:
                return 'text-gray-600 bg-gray-50';
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case 'on-time':
                return 'به موقع';
            case 'delayed':
                return 'تاخیر';
            case 'cancelled':
                return 'لغو شده';
            default:
                return 'نامشخص';
        }
    };

    const getAlertIcon = (type) => {
        switch (type) {
            case 'warning':
                return <FaExclamationTriangle className="w-4 h-4 text-yellow-500" />;
            case 'info':
                return <FaCheckCircle className="w-4 h-4 text-blue-500" />;
            case 'success':
                return <FaCheckCircle className="w-4 h-4 text-sky-500" />;
            default:
                return <FaClock className="w-4 h-4 text-gray-500" />;
        }
    };

    return (
        <TransportOperatorLayout title="داشبورد ترانسپورت">
            <Head title="داشبورد ترانسپورت" />

            <div className="space-y-6">

                {/* Welcome Section */}
                <div className="bg-gradient-to-r from-sky-50 to-indigo-50 rounded-xl p-6 border border-sky-200">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 mb-2">
                                خوش آمدید به پنل ترانسپورت
                            </h1>
                            <p className="text-gray-600">
                                مدیریت کامل وسایط و سفرهای خود را از اینجا انجام دهید
                            </p>
                        </div>
                        <div className="p-4 bg-white rounded-lg shadow-sm">
                            <FaTruck className="h-8 w-8 text-sky-600" />
                        </div>
                    </div>
                </div>



            </div>
        </TransportOperatorLayout>
    );
}

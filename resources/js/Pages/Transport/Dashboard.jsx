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
                                مدیریت کامل ناوگان و سفرهای خود را از اینجا انجام دهید
                            </p>
                        </div>
                        <div className="p-4 bg-white rounded-lg shadow-sm">
                            <FaTruck className="h-8 w-8 text-sky-600" />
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
                                        {stat.value}
                                    </div>
                                    <div className="text-sm text-gray-600">
                                        {stat.title}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Live Status and Alerts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Live Trips */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                        <div className="p-6 border-b border-gray-200">
                            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                                <FaMapMarkedAlt className="h-5 w-5 text-sky-600 ml-2" />
                                سفرهای زنده
                            </h3>
                        </div>
                        <div className="p-6">
                            <div className="space-y-4">
                                {liveTrips.map((trip) => (
                                    <div key={trip.id} className="flex items-center justify-between py-3 border-b border-gray-100 last:border-b-0">
                                        <div className="flex items-center space-x-3 space-x-reverse">
                                            <div className="w-10 h-10 bg-gradient-to-br from-sky-500 to-sky-600 rounded-full flex items-center justify-center text-white font-semibold">
                                                {trip.busNumber.slice(-2)}
                                            </div>
                                            <div>
                                                <div className="text-sm font-medium text-gray-900">
                                                    {trip.route}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    راننده: {trip.driver}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-left">
                                            <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(trip.status)}`}>
                                                {getStatusText(trip.status)}
                                            </div>
                                            <div className="text-xs text-gray-500 mt-1">
                                                اشغال: {trip.occupancy}%
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Alerts */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                        <div className="p-6 border-b border-gray-200">
                            <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                                <FaExclamationTriangle className="h-5 w-5 text-yellow-600 ml-2" />
                                اعلان‌ها
                            </h3>
                        </div>
                        <div className="p-6">
                            <div className="space-y-4">
                                {alerts.map((alert, index) => (
                                    <div key={index} className="flex items-start space-x-3 space-x-reverse p-3 bg-gray-50 rounded-lg">
                                        <div className="flex-shrink-0">
                                            {getAlertIcon(alert.type)}
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-sm text-gray-900">
                                                {alert.message}
                                            </p>
                                            <p className="text-xs text-gray-500 mt-1">
                                                {alert.time}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                    <div className="p-6 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                            <FaCalendarAlt className="h-5 w-5 text-sky-600 ml-2" />
                            عملیات سریع
                        </h3>
                    </div>
                    <div className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <Link
                                href="/transport/trips/create"
                                className="flex items-center justify-between p-4 bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors"
                            >
                                <div className="flex items-center">
                                    <FaBus className="h-5 w-5 text-sky-600 ml-3" />
                                    <span className="text-sm font-medium text-sky-900">ایجاد سفر جدید</span>
                                </div>
                                <span className="text-sky-600">→</span>
                            </Link>

                            <Link
                                href="/transport/fleet/vehicles"
                                className="flex items-center justify-between p-4 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                            >
                                <div className="flex items-center">
                                    <FaTruck className="h-5 w-5 text-blue-600 ml-3" />
                                    <span className="text-sm font-medium text-blue-900">مدیریت ناوگان</span>
                                </div>
                                <span className="text-blue-600">→</span>
                            </Link>

                            <Link
                                href="/transport/routes"
                                className="flex items-center justify-between p-4 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors"
                            >
                                <div className="flex items-center">
                                    <FaRoute className="h-5 w-5 text-purple-600 ml-3" />
                                    <span className="text-sm font-medium text-purple-900">مدیریت مسیرها</span>
                                </div>
                                <span className="text-purple-600">→</span>
                            </Link>

                            <Link
                                href="/transport/reports"
                                className="flex items-center justify-between p-4 bg-orange-50 hover:bg-orange-100 rounded-lg transition-colors"
                            >
                                <div className="flex items-center">
                                    <FaChartLine className="h-5 w-5 text-orange-600 ml-3" />
                                    <span className="text-sm font-medium text-orange-900">گزارش‌ها</span>
                                </div>
                                <span className="text-orange-600">→</span>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </TransportOperatorLayout>
    );
}

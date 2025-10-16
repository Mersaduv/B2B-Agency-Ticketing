import { Head, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { FaTruck, FaPlus, FaEdit, FaTrash, FaEye, FaWrench, FaGasPump, FaCalendarAlt, FaUser } from 'react-icons/fa';

export default function FleetVehicles({ vehicles }) {
    const vehicleStats = [
        {
            title: 'کل اتوبوس‌ها',
            value: vehicles?.length || 0,
            color: 'from-blue-500 to-blue-600',
            bgColor: 'bg-blue-50',
            textColor: 'text-blue-600',
        },
        {
            title: 'اتوبوس‌های فعال',
            value: vehicles?.filter(v => v.status === 'active').length || 0,
            color: 'from-green-500 to-green-600',
            bgColor: 'bg-green-50',
            textColor: 'text-green-600',
        },
        {
            title: 'در حال تعمیر',
            value: vehicles?.filter(v => v.status === 'maintenance').length || 0,
            color: 'from-yellow-500 to-yellow-600',
            bgColor: 'bg-yellow-50',
            textColor: 'text-yellow-600',
        },
        {
            title: 'غیرفعال',
            value: vehicles?.filter(v => v.status === 'inactive').length || 0,
            color: 'from-red-500 to-red-600',
            bgColor: 'bg-red-50',
            textColor: 'text-red-600',
        },
    ];

    const getStatusColor = (status) => {
        switch (status) {
            case 'active':
                return 'text-green-600 bg-green-50';
            case 'maintenance':
                return 'text-yellow-600 bg-yellow-50';
            case 'inactive':
                return 'text-red-600 bg-red-50';
            default:
                return 'text-gray-600 bg-gray-50';
        }
    };

    const getStatusText = (status) => {
        switch (status) {
            case 'active':
                return 'فعال';
            case 'maintenance':
                return 'در حال تعمیر';
            case 'inactive':
                return 'غیرفعال';
            default:
                return 'نامشخص';
        }
    };

    return (
        <TransportOperatorLayout title="مدیریت ناوگان - اتوبوس‌ها">
            <Head title="لیست اتوبوس‌ها" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">مدیریت اتوبوس‌ها</h1>
                        <p className="text-gray-600">مدیریت کامل ناوگان اتوبوس‌های شرکت</p>
                    </div>
                    <Link
                        href="/transport/fleet/vehicles/create"
                        className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-3 rounded-lg font-medium hover:from-green-600 hover:to-green-700 transition-all duration-200 flex items-center"
                    >
                        <FaPlus className="w-4 h-4 ml-2" />
                        افزودن اتوبوس جدید
                    </Link>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {vehicleStats.map((stat, index) => (
                        <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center justify-between">
                                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                                    <FaTruck className={`h-6 w-6 ${stat.textColor}`} />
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

                {/* Vehicles Table */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                    <div className="p-6 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900">لیست اتوبوس‌ها</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        اتوبوس
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        نوع
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        ظرفیت
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        راننده
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        وضعیت
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        آخرین سرویس
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        عملیات
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {vehicles?.map((vehicle) => (
                                    <tr key={vehicle.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center text-white font-semibold">
                                                    {vehicle.bus_number?.slice(-2)}
                                                </div>
                                                <div className="mr-4">
                                                    <div className="text-sm font-medium text-gray-900">
                                                        {vehicle.bus_number}
                                                    </div>
                                                    <div className="text-sm text-gray-500">
                                                        {vehicle.model}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            {vehicle.bus_type}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            {vehicle.seat_capacity} صندلی
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <FaUser className="w-4 h-4 text-gray-400 ml-2" />
                                                <span className="text-sm text-gray-900">
                                                    {vehicle.driver_name || 'تخصیص داده نشده'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(vehicle.status)}`}>
                                                {getStatusText(vehicle.status)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {vehicle.last_service_date || 'نامشخص'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <Link
                                                    href={`/transport/fleet/vehicles/${vehicle.id}`}
                                                    className="text-green-600 hover:text-green-900 p-2 rounded-lg hover:bg-green-50 transition-colors"
                                                >
                                                    <FaEye className="w-4 h-4" />
                                                </Link>
                                                <Link
                                                    href={`/transport/fleet/vehicles/${vehicle.id}/edit`}
                                                    className="text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-colors"
                                                >
                                                    <FaEdit className="w-4 h-4" />
                                                </Link>
                                                <Link
                                                    href={`/transport/fleet/maintenance?vehicle=${vehicle.id}`}
                                                    className="text-yellow-600 hover:text-yellow-900 p-2 rounded-lg hover:bg-yellow-50 transition-colors"
                                                >
                                                    <FaWrench className="w-4 h-4" />
                                                </Link>
                                                <button className="text-red-600 hover:text-red-900 p-2 rounded-lg hover:bg-red-50 transition-colors">
                                                    <FaTrash className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </TransportOperatorLayout>
    );
}

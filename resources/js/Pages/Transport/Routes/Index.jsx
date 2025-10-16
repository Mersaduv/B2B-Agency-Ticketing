import { Head, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { FaRoute, FaPlus, FaEdit, FaTrash, FaEye, FaMapMarkerAlt, FaClock, FaBus } from 'react-icons/fa';

export default function RoutesIndex({ routes }) {
    const routeStats = [
        {
            title: 'کل مسیرها',
            value: routes?.length || 0,
            color: 'from-blue-500 to-blue-600',
            bgColor: 'bg-blue-50',
            textColor: 'text-blue-600',
        },
        {
            title: 'مسیرهای فعال',
            value: routes?.filter(r => r.is_active).length || 0,
            color: 'from-sky-500 to-sky-600',
            bgColor: 'bg-sky-50',
            textColor: 'text-sky-600',
        },
        {
            title: 'مسیرهای غیرفعال',
            value: routes?.filter(r => !r.is_active).length || 0,
            color: 'from-red-500 to-red-600',
            bgColor: 'bg-red-50',
            textColor: 'text-red-600',
        },
        {
            title: 'میانگین فاصله',
            value: routes?.length ? Math.round(routes.reduce((sum, r) => sum + (r.distance_km || 0), 0) / routes.length) : 0,
            color: 'from-purple-500 to-purple-600',
            bgColor: 'bg-purple-50',
            textColor: 'text-purple-600',
        },
    ];

    return (
        <TransportOperatorLayout title="مدیریت مسیرها">
            <Head title="لیست مسیرها" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">مدیریت مسیرها</h1>
                        <p className="text-gray-600">مدیریت مسیرهای سفر و برنامه‌ریزی</p>
                    </div>
                    <Link
                        href="/transport/routes/create"
                        className="bg-gradient-to-r from-sky-500 to-sky-600 text-white px-6 py-3 rounded-lg font-medium hover:from-sky-600 hover:to-sky-700 transition-all duration-200 flex items-center"
                    >
                        <FaPlus className="w-4 h-4 ml-2" />
                        افزودن مسیر جدید
                    </Link>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {routeStats.map((stat, index) => (
                        <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center justify-between">
                                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                                    <FaRoute className={`h-6 w-6 ${stat.textColor}`} />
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

                {/* Routes Table */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                    <div className="p-6 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900">لیست مسیرها</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        مسیر
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        فاصله
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        مدت زمان
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        تعداد سفرها
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        وضعیت
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        عملیات
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {routes?.map((route) => (
                                    <tr key={route.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="w-10 h-10 bg-gradient-to-br from-sky-500 to-sky-600 rounded-lg flex items-center justify-center text-white font-semibold">
                                                    <FaMapMarkerAlt className="w-4 h-4" />
                                                </div>
                                                <div className="mr-4">
                                                    <div className="text-sm font-medium text-gray-900">
                                                        {route.origin} → {route.destination}
                                                    </div>
                                                    <div className="text-sm text-gray-500">
                                                        {route.slug}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            {route.distance_km ? `${route.distance_km} کیلومتر` : 'نامشخص'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            {route.duration_minutes ? `${Math.floor(route.duration_minutes / 60)}:${(route.duration_minutes % 60).toString().padStart(2, '0')} ساعت` : 'نامشخص'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            {route.trips_count || 0} سفر
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                route.is_active
                                                    ? 'text-sky-600 bg-sky-50'
                                                    : 'text-red-600 bg-red-50'
                                            }`}>
                                                {route.is_active ? 'فعال' : 'غیرفعال'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <Link
                                                    href={`/transport/routes/${route.id}`}
                                                    className="text-sky-600 hover:text-sky-900 p-2 rounded-lg hover:bg-sky-50 transition-colors"
                                                >
                                                    <FaEye className="w-4 h-4" />
                                                </Link>
                                                <Link
                                                    href={`/transport/routes/${route.id}/edit`}
                                                    className="text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-colors"
                                                >
                                                    <FaEdit className="w-4 h-4" />
                                                </Link>
                                                <Link
                                                    href={`/transport/trips?route=${route.id}`}
                                                    className="text-purple-600 hover:text-purple-900 p-2 rounded-lg hover:bg-purple-50 transition-colors"
                                                >
                                                    <FaBus className="w-4 h-4" />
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

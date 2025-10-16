import { Head, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { FaBus, FaPlus, FaEdit, FaTrash, FaEye, FaCalendarAlt, FaClock, FaUsers, FaMapMarkerAlt, FaTicketAlt } from 'react-icons/fa';

export default function UpcomingTrips({ trips }) {
    const tripStats = [
        {
            title: 'سفرهای امروز',
            value: trips?.filter(t => new Date(t.departure_date).toDateString() === new Date().toDateString()).length || 0,
            color: 'from-blue-500 to-blue-600',
            bgColor: 'bg-blue-50',
            textColor: 'text-blue-600',
        },
        {
            title: 'سفرهای این هفته',
            value: trips?.filter(t => {
                const tripDate = new Date(t.departure_date);
                const today = new Date();
                const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
                return tripDate >= today && tripDate <= weekFromNow;
            }).length || 0,
            color: 'from-green-500 to-green-600',
            bgColor: 'bg-green-50',
            textColor: 'text-green-600',
        },
        {
            title: 'میانگین اشغال',
            value: trips?.length ? Math.round(trips.reduce((sum, t) => sum + ((t.total_seats - t.available_seats) / t.total_seats * 100), 0) / trips.length) : 0,
            color: 'from-purple-500 to-purple-600',
            bgColor: 'bg-purple-50',
            textColor: 'text-purple-600',
        },
        {
            title: 'کل درآمد',
            value: trips?.reduce((sum, t) => sum + (t.total_seats - t.available_seats) * t.price, 0) || 0,
            color: 'from-orange-500 to-orange-600',
            bgColor: 'bg-orange-50',
            textColor: 'text-orange-600',
        },
    ];

    const getOccupancyColor = (occupancy) => {
        if (occupancy >= 90) return 'text-red-600 bg-red-50';
        if (occupancy >= 70) return 'text-yellow-600 bg-yellow-50';
        return 'text-green-600 bg-green-50';
    };

    const getOccupancyText = (occupancy) => {
        if (occupancy >= 90) return 'پر';
        if (occupancy >= 70) return 'نزدیک به پر';
        return 'خالی';
    };

    return (
        <TransportOperatorLayout title="سفرهای آینده">
            <Head title="سفرهای آینده" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">سفرهای آینده</h1>
                        <p className="text-gray-600">مدیریت سفرهای برنامه‌ریزی شده</p>
                    </div>
                    <Link
                        href="/transport/trips/create"
                        className="bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-3 rounded-lg font-medium hover:from-green-600 hover:to-green-700 transition-all duration-200 flex items-center"
                    >
                        <FaPlus className="w-4 h-4 ml-2" />
                        ایجاد سفر جدید
                    </Link>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {tripStats.map((stat, index) => (
                        <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center justify-between">
                                <div className={`p-3 rounded-lg ${stat.bgColor}`}>
                                    <FaBus className={`h-6 w-6 ${stat.textColor}`} />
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

                {/* Filters */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">تاریخ</label>
                            <input
                                type="date"
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">مسیر</label>
                            <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500">
                                <option value="">همه مسیرها</option>
                                <option value="kabul-herat">کابل - هرات</option>
                                <option value="kabul-mazar">کابل - مزار شریف</option>
                                <option value="kabul-kandahar">کابل - قندهار</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">وضعیت</label>
                            <select className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500">
                                <option value="">همه وضعیت‌ها</option>
                                <option value="active">فعال</option>
                                <option value="cancelled">لغو شده</option>
                                <option value="completed">تکمیل شده</option>
                            </select>
                        </div>
                        <div className="flex items-end">
                            <button className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">
                                فیلتر
                            </button>
                        </div>
                    </div>
                </div>

                {/* Trips Table */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                    <div className="p-6 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900">لیست سفرها</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        سفر
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        تاریخ و زمان
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        اتوبوس
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        اشغال
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        قیمت
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        عملیات
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {trips?.map((trip) => {
                                    const occupancy = Math.round(((trip.total_seats - trip.available_seats) / trip.total_seats) * 100);
                                    return (
                                        <tr key={trip.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center text-white font-semibold">
                                                        <FaBus className="w-4 h-4" />
                                                    </div>
                                                    <div className="mr-4">
                                                        <div className="text-sm font-medium text-gray-900">
                                                            {trip.route?.origin} → {trip.route?.destination}
                                                        </div>
                                                        <div className="text-sm text-gray-500">
                                                            {trip.bus_number}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-gray-900">
                                                    {new Date(trip.departure_date).toLocaleDateString('fa-IR')}
                                                </div>
                                                <div className="text-sm text-gray-500">
                                                    {trip.departure_time} - {trip.arrival_time}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {trip.bus_type}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="w-full bg-gray-200 rounded-full h-2 ml-2">
                                                        <div
                                                            className="bg-green-600 h-2 rounded-full"
                                                            style={{ width: `${occupancy}%` }}
                                                        ></div>
                                                    </div>
                                                    <span className={`text-xs font-medium ${getOccupancyColor(occupancy)}`}>
                                                        {occupancy}%
                                                    </span>
                                                </div>
                                                <div className="text-xs text-gray-500 mt-1">
                                                    {trip.available_seats} صندلی خالی
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                {trip.price} افغانی
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <Link
                                                        href={`/transport/trips/${trip.id}`}
                                                        className="text-green-600 hover:text-green-900 p-2 rounded-lg hover:bg-green-50 transition-colors"
                                                    >
                                                        <FaEye className="w-4 h-4" />
                                                    </Link>
                                                    <Link
                                                        href={`/transport/trips/${trip.id}/edit`}
                                                        className="text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-colors"
                                                    >
                                                        <FaEdit className="w-4 h-4" />
                                                    </Link>
                                                    <Link
                                                        href={`/transport/trips/${trip.id}/manifest`}
                                                        className="text-purple-600 hover:text-purple-900 p-2 rounded-lg hover:bg-purple-50 transition-colors"
                                                    >
                                                        <FaTicketAlt className="w-4 h-4" />
                                                    </Link>
                                                    <button className="text-red-600 hover:text-red-900 p-2 rounded-lg hover:bg-red-50 transition-colors">
                                                        <FaTrash className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </TransportOperatorLayout>
    );
}

import { Link } from '@inertiajs/react';
import { useState } from 'react';
import MainLayout from '@/Layouts/MainLayout';
import { formatPrice, convertPersianToEnglishNumerals } from '@/Utils/formatters';

export default function BusRoute({ route, trips, companies, date }) {
    const [selectedCompany, setSelectedCompany] = useState('');
    const [selectedBusType, setSelectedBusType] = useState('');

    const filteredTrips = trips.filter(trip => {
        const companyMatch = !selectedCompany || trip.company_id == selectedCompany;
        const busTypeMatch = !selectedBusType || trip.bus_type === selectedBusType;
        return companyMatch && busTypeMatch;
    });

    const formatTime = (time) => {
        const formattedTime = new Date(`2000-01-01T${time}`).toLocaleTimeString('fa-IR', {
            hour: '2-digit',
            minute: '2-digit'
        });
        return convertPersianToEnglishNumerals(formattedTime);
    };

    // formatPrice is now imported from Utils/formatters

    const getAvailableSeats = (trip) => {
        return trip.seats.filter(seat => seat.status === 'available').length;
    };

    return (
        <MainLayout title={`${route.origin} - ${route.destination}`}>
            {/* Main Content */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {/* Route Info */}
                    <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900">
                                    {route.origin} ← {route.destination}
                                </h1>
                                <p className="text-gray-600">
                                    تاریخ سفر: {new Date(date).toLocaleDateString('fa-IR')}
                                </p>
                                {route.distance_km && (
                                    <p className="text-sm text-gray-500">
                                        فاصله: {route.distance_km} کیلومتر
                                    </p>
                                )}
                            </div>
                            <div className="text-right">
                                <p className="text-sm text-gray-500">تعداد سفرها</p>
                                <p className="text-2xl font-bold text-sky-600">{filteredTrips.length}</p>
                            </div>
                        </div>
                    </div>

                    {/* Filters */}
                    <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
                        <h3 className="text-lg font-semibold text-gray-900 mb-4">فیلترها</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    شرکت حمل و نقل
                                </label>
                                <select
                                    value={selectedCompany}
                                    onChange={(e) => setSelectedCompany(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                                >
                                    <option value="">همه شرکت‌ها</option>
                                    {companies.map(company => (
                                        <option key={company.id} value={company.id}>
                                            {company.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    نوع اتوبوس
                                </label>
                                <select
                                    value={selectedBusType}
                                    onChange={(e) => setSelectedBusType(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                                >
                                    <option value="">همه انواع</option>
                                    <option value="VIP">VIP</option>
                                    <option value="Regular">عادی</option>
                                    <option value="Semi-VIP">نیمه VIP</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Trips List */}
                    <div className="space-y-4">
                        {filteredTrips.length === 0 ? (
                            <div className="bg-white rounded-lg shadow-sm p-8 text-center">
                                <div className="text-gray-500">
                                    <span className="text-4xl mb-4 block"></span>
                                    <p className="text-lg">هیچ سفر فعالی برای این تاریخ یافت نشد</p>
                                    <p className="text-sm mt-2">لطفاً تاریخ یا فیلترهای دیگری را امتحان کنید</p>
                                </div>
                            </div>
                        ) : (
                            filteredTrips.map(trip => (
                                <div key={trip.id} className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow">
                                    <div className="flex items-center justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center space-x-4 space-x-reverse">
                                                <div className="flex-1">
                                                    <div className="flex items-center space-x-2 space-x-reverse mb-2">
                                                        <img
                                                            src={trip.company.logo || '/images/default-bus.png'}
                                                            alt={trip.company.name}
                                                            className="w-8 h-8 rounded-full object-cover"
                                                        />
                                                        <h3 className="text-lg font-semibold text-gray-900">
                                                            {trip.company.name}
                                                        </h3>
                                                    </div>
                                                    <div className="flex items-center space-x-4 space-x-reverse text-sm text-gray-600">
                                                        <span>🚌 {trip.bus_number}</span>
                                                        <span>⏰ {formatTime(trip.departure_time)}</span>
                                                        <span>🏷️ {trip.bus_type}</span>
                                                        <span>💺 {getAvailableSeats(trip)} صندلی خالی</span>
                                                    </div>
                                                </div>
                                                <div className="text-left">
                                                    <div className="text-2xl font-bold text-sky-600">
                                                        {formatPrice(trip.price)}
                                                    </div>
                                                    <div className="text-sm text-gray-500">
                                                        از {trip.total_seats} صندلی
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="ml-4">
                                            <button className="bg-sky-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-sky-700 transition-colors">
                                                مشاهده صندلی‌ها
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
            </div>
        </MainLayout>
    );
}

import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import BackButton from '@/Components/BackButton';
import {
    FaBus,
    FaCalendarAlt,
    FaChartLine,
    FaChartBar,
    FaDollarSign,
    FaUsers,
    FaDownload,
} from 'react-icons/fa';
import PageActionButton from '@/Components/PageActionButton';
import { formatCurrency, formatDate, formatNumber } from '@/Utils/formatters';

export default function AdminTripAnalytics({
    stats = {},
    revenueByCompany = [],
    tripsByRoute = [],
    dailyRevenue = [],
    filters = {},
}) {
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');

    const handleDateFilter = () => {
        router.get('/admin/trips/analytics', {
            date_from: dateFrom || undefined,
            date_to: dateTo || undefined,
        }, {
            preserveState: true,
            replace: true,
        });
    };

    const resetDates = () => {
        setDateFrom('');
        setDateTo('');
        router.get('/admin/trips/analytics', {}, {
            preserveState: true,
            replace: true,
        });
    };

    const exportUrl = (() => {
        const params = new URLSearchParams();
        if (dateFrom) params.set('date_from', dateFrom);
        if (dateTo) params.set('date_to', dateTo);
        const query = params.toString();
        return route('admin.trips.analytics.export') + (query ? `?${query}` : '');
    })();

    const summaryCards = [
        {
            title: 'کل سفرها',
            value: formatNumber(stats.total_trips ?? 0),
            icon: FaBus,
            bg: 'bg-blue-100',
            color: 'text-blue-700',
        },
        {
            title: 'سفرهای فعال',
            value: formatNumber(stats.active_trips ?? 0),
            icon: FaChartLine,
            bg: 'bg-green-100',
            color: 'text-green-700',
        },
        {
            title: 'تکمیل‌شده',
            value: formatNumber(stats.completed_trips ?? 0),
            icon: FaCalendarAlt,
            bg: 'bg-amber-100',
            color: 'text-amber-700',
        },
        {
            title: 'کل درآمد',
            value: formatCurrency(stats.total_revenue ?? 0),
            icon: FaDollarSign,
            bg: 'bg-emerald-100',
            color: 'text-emerald-700',
        },
        {
            title: 'کل رزروها',
            value: formatNumber(stats.total_bookings ?? 0),
            icon: FaUsers,
            bg: 'bg-indigo-100',
            color: 'text-indigo-700',
        },
    ];

    return (
        <AdminLayout>
            <Head title="گزارشات سفرها" />

            <div className="min-h-screen bg-gray-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6" dir="rtl">
                    <div className="mb-6 sm:mb-8">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white rounded-2xl shadow-lg border border-gray-200 px-6 sm:px-8 py-6">
                            <div className="flex items-start gap-4">
                                <BackButton href="/admin/trips" />
                                <div>
                                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">گزارشات سفرها</h1>
                                    <p className="mt-1 text-sm sm:text-base text-gray-600">
                                        آمار و تحلیل عملکرد سفرها در بازه زمانی انتخابی
                                    </p>
                                </div>
                            </div>
                            <PageActionButton href={exportUrl} icon={FaDownload} variant="secondary" native>
                                خروجی اکسل
                            </PageActionButton>
                        </div>
                    </div>

                    <div className="mb-6 bg-white rounded-2xl shadow-lg border border-gray-200 p-5 sm:p-6">
                        <h2 className="text-sm font-semibold text-gray-900 mb-4">فیلتر بازه زمانی</h2>
                        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                            <div className="flex-1 space-y-1.5">
                                <label className="block text-xs font-medium text-gray-600">از تاریخ</label>
                                <input
                                    type="date"
                                    value={dateFrom}
                                    onChange={(e) => setDateFrom(e.target.value)}
                                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>
                            <div className="flex-1 space-y-1.5">
                                <label className="block text-xs font-medium text-gray-600">تا تاریخ</label>
                                <input
                                    type="date"
                                    value={dateTo}
                                    onChange={(e) => setDateTo(e.target.value)}
                                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={handleDateFilter}
                                    className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
                                >
                                    اعمال فیلتر
                                </button>
                                <button
                                    type="button"
                                    onClick={resetDates}
                                    className="px-4 py-2.5 rounded-xl bg-gray-100 text-gray-700 text-sm font-medium hover:bg-gray-200 transition-colors"
                                >
                                    پاک کردن
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4 mb-6">
                        {summaryCards.map((card) => {
                            const Icon = card.icon;
                            return (
                                <div
                                    key={card.title}
                                    className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`p-2.5 rounded-xl ${card.bg}`}>
                                            <Icon className={`w-5 h-5 ${card.color}`} />
                                        </div>
                                        <div>
                                            <p className="text-xs font-medium text-gray-500">{card.title}</p>
                                            <p className="text-xl font-bold text-gray-900 tabular-nums mt-0.5">
                                                {card.value}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
                        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-100">
                                <h2 className="text-lg font-semibold text-gray-900">درآمد بر اساس شرکت</h2>
                            </div>
                            <div className="p-5 space-y-3">
                                {revenueByCompany.length > 0 ? (
                                    revenueByCompany.map((company, index) => (
                                        <div
                                            key={company.id || index}
                                            className="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50/50"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-8 h-8 shrink-0 bg-blue-100 rounded-full flex items-center justify-center">
                                                    <span className="text-sm font-semibold text-blue-700">
                                                        {index + 1}
                                                    </span>
                                                </div>
                                                <span className="font-medium text-gray-900 truncate">
                                                    {company.name}
                                                </span>
                                            </div>
                                            <span className="text-sm font-bold text-gray-900 tabular-nums shrink-0">
                                                {formatCurrency(company.revenue)}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-gray-500 text-center py-8">داده‌ای موجود نیست</p>
                                )}
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                            <div className="px-6 py-4 border-b border-gray-100">
                                <h2 className="text-lg font-semibold text-gray-900">سفرها بر اساس مسیر</h2>
                            </div>
                            <div className="p-5 space-y-3">
                                {tripsByRoute.length > 0 ? (
                                    tripsByRoute.map((route, index) => (
                                        <div
                                            key={route.id || index}
                                            className="rounded-xl border border-gray-100 bg-gray-50/50 p-3"
                                        >
                                            <div className="flex items-center justify-between gap-3 mb-2">
                                                <span className="font-medium text-gray-900">
                                                    {route.origin} ← {route.destination}
                                                </span>
                                                <span className="inline-flex px-2.5 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                                                    {formatNumber(route.trip_count)} سفر
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between text-sm text-gray-600">
                                                <span>میانگین قیمت</span>
                                                <span className="font-semibold tabular-nums text-gray-900">
                                                    {formatCurrency(route.avg_price)}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-gray-500 text-center py-8">داده‌ای موجود نیست</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                        <div className="px-6 py-4 border-b border-gray-100">
                            <h2 className="text-lg font-semibold text-gray-900">روند درآمد روزانه</h2>
                        </div>
                        <div className="p-5 space-y-3">
                            {dailyRevenue.length > 0 ? (
                                dailyRevenue.map((day, index) => (
                                    <div
                                        key={day.departure_date || index}
                                        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-xl border border-gray-100 bg-gray-50/50"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-white border border-gray-200 rounded-lg">
                                                <FaCalendarAlt className="w-4 h-4 text-gray-500" />
                                            </div>
                                            <span className="font-medium text-gray-900">
                                                {formatDate(day.departure_date)}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-6">
                                            <div className="text-center">
                                                <p className="text-xs text-gray-500">درآمد</p>
                                                <p className="font-bold text-green-700 tabular-nums">
                                                    {formatCurrency(day.revenue)}
                                                </p>
                                            </div>
                                            <div className="text-center">
                                                <p className="text-xs text-gray-500">رزروها</p>
                                                <p className="font-bold text-blue-700 tabular-nums">
                                                    {formatNumber(day.booking_count)}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-12">
                                    <div className="w-14 h-14 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <FaChartBar className="w-7 h-7 text-gray-400" />
                                    </div>
                                    <p className="text-gray-600 font-medium">داده‌ای برای این بازه زمانی یافت نشد</p>
                                    <p className="text-sm text-gray-500 mt-1">بازه تاریخ را تغییر دهید یا فیلتر را پاک کنید</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSearchInput from '@/Components/FilterSearchInput';
import FilterSelect from '@/Components/FilterSelect';
import ModernPagination from '@/Components/ModernPagination';
import { Card, CardContent } from '@/Components/ui/card';
import { Badge } from '@/Components/ui/badge';
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '@/Utils/formatters';
import {
    FileText,
    Users,
    CheckCircle,
    Clock,
    DollarSign,
    XCircle,
    MapPin,
    Bus,
    Building2,
    Ticket
} from 'lucide-react';
import { FaTicketAlt } from 'react-icons/fa';

export default function AdminManifestsIndex({
    manifests,
    stats,
    filters,
    statusOptions = [],
    paymentStatusOptions = [],
    companyOptions = []
}) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || 'all');
    const [paymentStatus, setPaymentStatus] = useState(filters.payment_status || 'all');
    const [companyId, setCompanyId] = useState(filters.company_id || 'all');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const [isLoading, setIsLoading] = useState(false);
    const isFirstRender = useRef(true);

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timeoutId = setTimeout(() => applyFilters(), 500);
        return () => clearTimeout(timeoutId);
    }, [search, status, paymentStatus, companyId, dateFrom, dateTo]);

    const applyFilters = () => {
        setIsLoading(true);
        const params = {};

        if (search) params.search = search;
        if (status && status !== 'all') params.status = status;
        if (paymentStatus && paymentStatus !== 'all') params.payment_status = paymentStatus;
        if (companyId && companyId !== 'all') params.company_id = companyId;
        if (dateFrom) params.date_from = dateFrom;
        if (dateTo) params.date_to = dateTo;

        router.get(route('admin.manifests.index'), params, {
            preserveState: true,
            replace: true,
            onFinish: () => setIsLoading(false)
        });
    };

    const resetFilters = () => {
        setSearch('');
        setStatus('all');
        setPaymentStatus('all');
        setCompanyId('all');
        setDateFrom('');
        setDateTo('');
    };

    const companySelectOptions = [
        { value: 'all', label: 'همه شرکت‌ها' },
        ...companyOptions
    ];

    const manifestRows = manifests?.data || [];

    return (
        <AdminLayout title="مانیفست‌ها">
            <Head title="مانیفست‌ها" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">مانیفست‌ سفرها</h1>
                        <p className="text-gray-600 mt-1">
                            مشاهده و مدیریت تمام مانیفست‌ها با جزئیات کامل مسافران
                        </p>
                    </div>
                </div>

                {/* Statistics */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        title="کل مانیفست‌ها"
                        value={formatNumber(stats?.total || 0)}
                        icon={FileText}
                        gradient="from-blue-50 to-blue-100"
                        iconBg="bg-blue-200"
                        iconColor="text-blue-700"
                        className="col-span-4"
                    />
                    <StatCard
                        title="کل مسافران"
                        value={formatNumber(stats?.passengers || 0)}
                        icon={Users}
                        gradient="from-indigo-50 to-indigo-100"
                        iconBg="bg-indigo-200"
                        iconColor="text-indigo-700"
                    />
                    <StatCard
                        title="تایید شده"
                        value={formatNumber(stats?.confirmed || 0)}
                        icon={CheckCircle}
                        gradient="from-emerald-50 to-emerald-100"
                        iconBg="bg-emerald-200"
                        iconColor="text-emerald-700"
                    />
                    <StatCard
                        title="لغو شده"
                        value={formatNumber(stats?.cancelled || 0)}
                        icon={XCircle}
                        gradient="from-red-50 to-red-100"
                        iconBg="bg-red-200"
                        iconColor="text-red-700"
                    />
                    <StatCard
                        title="درآمد تایید شده"
                        value={formatCurrency(stats?.revenue || 0)}
                        icon={DollarSign}
                        gradient="from-purple-50 to-purple-100"
                        iconBg="bg-purple-200"
                        iconColor="text-purple-700"
                    />
                </div>

                {/* Filters */}
                <AdvancedFilter onReset={resetFilters} resultCount={manifests?.total || 0}>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <FilterSearchInput
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="جستجو بر اساس PNR، مسافر، سفر..."
                            delay={300}
                        />
                        <FilterSelect
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            options={statusOptions}
                            placeholder="همه وضعیت‌ها"
                            icon={CheckCircle}
                            delay={300}
                        />
                        <FilterSelect
                            value={paymentStatus}
                            onChange={(e) => setPaymentStatus(e.target.value)}
                            options={paymentStatusOptions}
                            placeholder="وضعیت پرداخت"
                            icon={DollarSign}
                            delay={300}
                        />
                        <FilterSelect
                            value={companyId}
                            onChange={(e) => setCompanyId(e.target.value)}
                            options={companySelectOptions}
                            placeholder="همه شرکت‌ها"
                            icon={Building2}
                            delay={300}
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">از تاریخ حرکت</label>
                            <input
                                type="date"
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                                className="w-full pr-4 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-gray-700">تا تاریخ حرکت</label>
                            <input
                                type="date"
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                                className="w-full pr-4 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                        </div>
                    </div>
                </AdvancedFilter>

                {/* Table */}
                <div className="relative bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                    {isLoading && (
                        <div className="absolute inset-0 bg-white bg-opacity-80 flex items-center justify-center z-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
                        </div>
                    )}

                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                                <tr>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase border-l border-gray-200">
                                        سفر
                                    </th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase border-l border-gray-200">
                                        زمان حرکت
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase border-l border-gray-200">
                                        تعداد
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase border-gray-200">
                                        مبلغ (AFN)
                                    </th>
                                    <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase border-gray-200">
                                        عملیات
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {manifestRows.length > 0 ? (
                                    manifestRows.map((manifest) => {
                                        const trip = manifest.trip || {};
                                        const route = trip.route || {};
                                        const originName = route.origin_city?.name || route.origin;
                                        const destinationName = route.destination_city?.name || route.destination;

                                        return (
                                            <tr key={manifest.id} className="hover:bg-blue-50 transition-all">
                                                <td className="px-6 py-5 border-l border-gray-100 align-top">
                                                    <div className="space-y-2">
                                                        <div className="flex items-center text-sm font-semibold text-gray-900">
                                                            <MapPin className="w-4 h-4 text-blue-500 ml-2" />
                                                            <span>
                                                                {originName || 'نامشخص'} <span className="mx-1 text-gray-400">←</span> {destinationName || 'نامشخص'}
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center text-xs text-gray-600">
                                                            <Ticket className="w-4 h-4 text-gray-400 ml-2" />
                                                            <span>کد سفر: {trip.trip_code || 'نامشخص'}</span>
                                                        </div>
                                                        <div className="flex items-center text-xs text-gray-600">
                                                            <Bus className="w-4 h-4 text-gray-400 ml-2" />
                                                            <span>{trip.bus_number || 'نامشخص'} • {trip.bus_type || 'نوع اتوبوس نامشخص'}</span>
                                                        </div>
                                                        <div className="text-xs text-gray-500">
                                                            {trip.company?.name || 'شرکت نامشخص'}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 border-l border-gray-100 align-top">
                                                    <div className="space-y-1 text-sm text-gray-800">
                                                        <div className="font-semibold text-gray-900">
                                                            {formatDate(trip.departure_date) || 'نامشخص'}
                                                        </div>
                                                        <div className="text-gray-600">
                                                            {trip.departure_time || '---'}
                                                            {trip.arrival_time ? ` - ${trip.arrival_time}` : ''}
                                                        </div>
                                                        {manifest.booking_date && (
                                                            <div className="text-xs text-gray-500">
                                                                صدور: {formatDateTime(manifest.booking_date)}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 border-l border-gray-100 align-top text-center">
                                                    {manifest.manifest_passenger_count > 1 ? (
                                                        <Badge className="bg-purple-100 text-purple-800 border-purple-300">
                                                            {manifest.manifest_passenger_count} نفر
                                                        </Badge>
                                                    ) : (
                                                        <span className="text-sm text-gray-600">1</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-5 align-top text-center">
                                                    <div className="text-sm font-semibold text-gray-900">
                                                        {formatCurrency(manifest.final_amount || manifest.total_amount || 0)}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 align-top text-center">
                                                    <Link
                                                        href={`/admin/manifests/${manifest.trip_id}`}
                                                        className="inline-flex items-center px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all	duration-200 hover:scale-105"
                                                        title="مانیفست"
                                                    >
                                                        <FaTicketAlt className="w-4 h-4 ml-2" />
                                                        مانیفست
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-16 text-center">
                                            <div className="flex flex-col items-center space-y-4 text-gray-500">
                                                <FileText className="w-14 h-14 text-gray-300" />
                                                <p className="text-lg font-semibold text-gray-800">مانیفستی یافت نشد</p>
                                                <p className="text-sm text-gray-500">
                                                    لطفاً فیلترها را تغییر دهید یا بازه زمانی دیگری انتخاب کنید
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {manifestRows.length > 0 && (
                        <ModernPagination
                            links={manifests.links}
                            meta={manifests.meta}
                            onPageChange={() => setIsLoading(true)}
                        />
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}

function StatCard({ title, value, icon: Icon, gradient, iconBg, iconColor, className = '' }) {
    return (
        <Card className={`bg-gradient-to-br ${gradient} border-transparent ${className}`}>
            <CardContent className="p-5">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-700">{title}</p>
                        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
                    </div>
                    <div className={`p-3 rounded-lg ${iconBg}`}>
                        <Icon className={`w-6 h-6 ${iconColor}`} />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}



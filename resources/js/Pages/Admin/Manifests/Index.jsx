import React, { useEffect, useRef, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSelect from '@/Components/FilterSelect';
import ModernPagination from '@/Components/ModernPagination';
import { Badge } from '@/Components/ui/badge';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '@/Utils/formatters';
import {
    FileText,
    Users,
    CheckCircle,
    DollarSign,
    XCircle,
    Building2,
    MapPin,
    Ticket,
    Bus,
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

    const activeFilterCount = [
        status !== 'all' ? status : '',
        paymentStatus !== 'all' ? paymentStatus : '',
        companyId !== 'all' ? companyId : '',
        dateFrom,
        dateTo,
    ].filter(Boolean).length;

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
        setStatus('all');
        setPaymentStatus('all');
        setCompanyId('all');
        setDateFrom('');
        setDateTo('');
    };

    const manifestRows = manifests?.data || [];

    return (
        <AdminLayout title="مانیفست‌ها">
            <Head title="مانیفست‌ها" />

            <ListPage>
                <ListPageHeader
                    title="مانیفست‌ سفرها"
                    description="مشاهده و مدیریت تمام مانیفست‌ها با جزئیات کامل مسافران"
                />

                <StatsGrid columns={5}>
                    <StatCard title="کل مانیفست‌ها" value={formatNumber(stats?.total || 0)} icon={FileText} color="blue" />
                    <StatCard title="کل مسافران" value={formatNumber(stats?.passengers || 0)} icon={Users} color="indigo" />
                    <StatCard title="تایید شده" value={formatNumber(stats?.confirmed || 0)} icon={CheckCircle} color="green" />
                    <StatCard title="لغو شده" value={formatNumber(stats?.cancelled || 0)} icon={XCircle} color="red" />
                    <StatCard title="درآمد تایید شده" value={formatCurrency(stats?.revenue || 0)} icon={DollarSign} color="purple" />
                </StatsGrid>

                {/* Filters */}
                <AdvancedFilter
                    searchValue={search}
                    onSearchChange={setSearch}
                    searchPlaceholder="جستجو بر اساس PNR، مسافر، سفر..."
                    onReset={resetFilters}
                    resultCount={manifests?.total || 0}
                    activeCount={activeFilterCount}
                >
                    <FilterSelect
                        label="وضعیت"
                        value={status === 'all' ? '' : status}
                        onChange={(e) => setStatus(e.target.value || 'all')}
                        options={statusOptions.filter((o) => o.value !== 'all')}
                        placeholder="همه وضعیت‌ها"
                        icon={CheckCircle}
                    />
                    <FilterSelect
                        label="وضعیت پرداخت"
                        value={paymentStatus === 'all' ? '' : paymentStatus}
                        onChange={(e) => setPaymentStatus(e.target.value || 'all')}
                        options={paymentStatusOptions.filter((o) => o.value !== 'all')}
                        placeholder="وضعیت پرداخت"
                        icon={DollarSign}
                    />
                    <FilterSelect
                        label="شرکت"
                        value={companyId === 'all' ? '' : companyId}
                        onChange={(e) => setCompanyId(e.target.value || 'all')}
                        options={companyOptions}
                        placeholder="همه شرکت‌ها"
                        icon={Building2}
                    />
                    <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-gray-600">از تاریخ حرکت</label>
                        <input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                            className="w-full pr-4 pl-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-gray-600">تا تاریخ حرکت</label>
                        <input
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            className="w-full pr-4 pl-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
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
            </ListPage>
        </AdminLayout>
    );
}



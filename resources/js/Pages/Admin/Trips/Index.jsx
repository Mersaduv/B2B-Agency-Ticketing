import React, { useState, useEffect, useRef } from 'react';
import { Head, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Button } from '@/Components/ui/button';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import PageActionButton from '@/Components/PageActionButton';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSelect from '@/Components/FilterSelect';
import ListTable from '@/Components/ListTable';
import ModernPagination from '@/Components/ModernPagination';
import {
    Download,
    Eye,
    Bus,
    Users,
    BarChart3,
    CheckCircle,
    XCircle,
    MapPin,
    Calendar,
    TrendingUp,
} from 'lucide-react';
import { formatCurrency, formatDate, formatNumber } from '@/Utils/formatters';

const STATUS_LABELS = {
    active: 'فعال',
    inactive: 'غیرفعال',
    completed: 'تکمیل شده',
    cancelled: 'لغو شده',
};

const STATUS_CLASSES = {
    active: 'bg-green-100 text-green-800',
    inactive: 'bg-gray-100 text-gray-800',
    completed: 'bg-blue-100 text-blue-800',
    cancelled: 'bg-red-100 text-red-800',
};

export default function AdminTripsIndex({ trips, stats, companies, routes, filters }) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [selectedCompany, setSelectedCompany] = useState(filters.company_id || '');
    const [selectedRoute, setSelectedRoute] = useState(filters.route_id || '');
    const [selectedStatus, setSelectedStatus] = useState(filters.status || '');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const [isLoading, setIsLoading] = useState(false);
    const isFirstRender = useRef(true);

    const activeFilterCount = [selectedCompany, selectedRoute, selectedStatus, dateFrom, dateTo].filter(Boolean).length;

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timeoutId = setTimeout(() => applyFilters(), 500);
        return () => clearTimeout(timeoutId);
    }, [searchTerm, selectedCompany, selectedRoute, selectedStatus, dateFrom, dateTo]);

    const applyFilters = () => {
        setIsLoading(true);
        const params = {};
        if (searchTerm) params.search = searchTerm;
        if (selectedCompany) params.company_id = selectedCompany;
        if (selectedRoute) params.route_id = selectedRoute;
        if (selectedStatus) params.status = selectedStatus;
        if (dateFrom) params.date_from = dateFrom;
        if (dateTo) params.date_to = dateTo;

        router.get(route('admin.trips.index'), params, {
            preserveState: true,
            replace: true,
            onFinish: () => setIsLoading(false),
        });
    };

    const handleClearFilters = () => {
        setSelectedCompany('');
        setSelectedRoute('');
        setSelectedStatus('');
        setDateFrom('');
        setDateTo('');
    };

    const exportUrl = `${route('admin.trips.export')}${typeof window !== 'undefined' ? window.location.search : ''}`;

    const formatTime = (time) => {
        if (!time) return '—';
        return new Date(`2000-01-01T${time}`).toLocaleTimeString('fa-IR', {
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <AdminLayout>
            <Head title="مدیریت سفرها" />

            <ListPage>
                <ListPageHeader
                    title="مدیریت سفرها"
                    description="نظارت و مدیریت سفرهای تمام شرکت‌های حمل‌ونقل"
                    actions={
                        <>
                            <PageActionButton href={route('admin.trips.analytics')} icon={BarChart3} variant="outline">
                                گزارشات
                            </PageActionButton>
                            <PageActionButton href={exportUrl} icon={Download} variant="secondary" native>
                                خروجی اکسل
                            </PageActionButton>
                        </>
                    }
                />

                <StatsGrid>
                    <StatCard title="کل سفرها" value={formatNumber(stats?.total || 0)} icon={Bus} color="blue" />
                    <StatCard title="فعال" value={formatNumber(stats?.active || 0)} icon={CheckCircle} color="green" />
                    <StatCard title="تکمیل شده" value={formatNumber(stats?.completed || 0)} icon={Calendar} color="indigo" />
                    <StatCard title="لغو شده" value={formatNumber(stats?.cancelled || 0)} icon={XCircle} color="red" />
                </StatsGrid>

                <AdvancedFilter
                    searchValue={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder="کد سفر، شرکت، مسیر..."
                    onReset={handleClearFilters}
                    resultCount={trips?.total || 0}
                    activeCount={activeFilterCount}
                >
                    <FilterSelect
                        label="شرکت"
                        value={selectedCompany}
                        onChange={(e) => setSelectedCompany(e.target.value)}
                        options={companies.map((company) => ({
                            value: company.id.toString(),
                            label: company.name,
                        }))}
                        placeholder="همه شرکت‌ها"
                        icon={Bus}
                    />
                    <FilterSelect
                        label="مسیر"
                        value={selectedRoute}
                        onChange={(e) => setSelectedRoute(e.target.value)}
                        options={routes.map((routeItem) => ({
                            value: routeItem.id.toString(),
                            label: `${routeItem.origin} - ${routeItem.destination}`,
                        }))}
                        placeholder="همه مسیرها"
                        icon={MapPin}
                    />
                    <FilterSelect
                        label="وضعیت"
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value)}
                        options={[
                            { value: 'active', label: 'فعال' },
                            { value: 'inactive', label: 'غیرفعال' },
                            { value: 'completed', label: 'تکمیل شده' },
                            { value: 'cancelled', label: 'لغو شده' },
                        ]}
                        placeholder="همه وضعیت‌ها"
                        icon={CheckCircle}
                    />
                    <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-gray-600">از تاریخ</label>
                        <input
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-gray-600">تا تاریخ</label>
                        <input
                            type="date"
                            value={dateTo}
                            onChange={(e) => setDateTo(e.target.value)}
                            className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                    </div>
                </AdvancedFilter>

                <ListTable isLoading={isLoading} skeletonColumns={8} skeletonRows={8}>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">کد سفر</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">شرکت</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">مسیر</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">تاریخ و ساعت</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">صندلی</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">اشغال</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">وضعیت</th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">عملیات</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {trips.data?.length > 0 ? trips.data.map((trip) => (
                                    <tr key={trip.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                            {trip.trip_code || `سفر #${trip.id}`}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                            {trip.company?.name || '—'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                            {trip.route?.origin} ← {trip.route?.destination}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                            {formatDate(trip.departure_date)} · {formatTime(trip.departure_time)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                            <span className="inline-flex items-center gap-1">
                                                <Users className="w-3.5 h-3.5 text-gray-400" />
                                                {trip.available_seats} / {trip.total_seats}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                            <span className="inline-flex items-center gap-1">
                                                <TrendingUp className="w-3.5 h-3.5 text-gray-400" />
                                                {trip.occupancy_percentage}%
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${STATUS_CLASSES[trip.status] || STATUS_CLASSES.inactive}`}>
                                                {STATUS_LABELS[trip.status] || trip.status}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => router.get(route('admin.trips.show', trip.id))}
                                                className="text-blue-600 bg-blue-50 hover:bg-blue-100 border-blue-200"
                                            >
                                                <Eye className="w-4 h-4 ml-1" />
                                                مشاهده
                                            </Button>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan="8" className="px-6 py-16 text-center">
                                            <div className="flex flex-col items-center space-y-4">
                                                <Bus className="w-16 h-16 text-gray-300" />
                                                <p className="text-lg font-semibold text-gray-900">هیچ سفری یافت نشد</p>
                                                <p className="text-sm text-gray-600">لطفاً فیلترهای جستجو را تغییر دهید</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {trips?.data?.length > 0 && (
                        <div className="px-6 py-4 border-t border-gray-200">
                            <ModernPagination links={trips.links} meta={trips} />
                        </div>
                    )}
                </ListTable>
            </ListPage>
        </AdminLayout>
    );
}

import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import BackButton from '@/Components/BackButton';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSelect from '@/Components/FilterSelect';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import PageActionButton from '@/Components/PageActionButton';
import {
    Plus,
    Calendar,
    Clock,
    Bus,
    User,
    Eye,
    Edit,
    Trash2,
    CheckCircle,
    AlertCircle,
    XCircle,
    Play,
    Pause
} from 'lucide-react';
import { FaCog, FaCalendarAlt } from 'react-icons/fa';

export default function ScheduleIndex({ trips, stats, filters }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState(filters?.date_from || '');

    const statusOptions = [
        { value: 'published', label: 'منتشر شده' },
        { value: 'draft', label: 'پیش‌نویس' },
        { value: 'cancelled', label: 'لغو شده' },
    ];

    const activeFilterCount = [
        statusFilter !== 'all' ? statusFilter : '',
        dateFilter || '',
    ].filter(Boolean).length;

    const resetFilters = () => {
        setSearchTerm('');
        setStatusFilter('all');
        setDateFilter('');
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            'published': {
                label: 'منتشر شده',
                className: 'bg-green-100 text-green-800',
                icon: CheckCircle
            },
            'draft': {
                label: 'پیش‌نویس',
                className: 'bg-yellow-100 text-yellow-800',
                icon: AlertCircle
            },
            'cancelled': {
                label: 'لغو شده',
                className: 'bg-red-100 text-red-800',
                icon: XCircle
            },
            'completed': {
                label: 'تکمیل شده',
                className: 'bg-blue-100 text-blue-800',
                icon: CheckCircle
            }
        };

        const config = statusConfig[status] || {
            label: status,
            className: 'bg-gray-100 text-gray-800',
            icon: AlertCircle
        };

        const Icon = config.icon;

        return (
            <Badge variant="secondary" className={config.className}>
                <Icon className="w-3 h-3 ml-1" />
                {config.label}
            </Badge>
        );
    };

    const handleStatusChange = (tripId, newStatus) => {
        if (newStatus === 'cancelled') {
            router.post(route('transport.schedule.cancel', tripId));
        } else if (newStatus === 'published') {
            router.post(route('transport.schedule.publish', tripId));
        }
    };

    const handleDelete = (tripId) => {
        if (confirm('آیا از حذف این سفر اطمینان دارید؟')) {
            router.delete(route('transport.trips.destroy', tripId));
        }
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('fa-IR');
    };

    const formatTime = (timeString) => {
        return timeString;
    };

    return (
        <TransportOperatorLayout title="برنامه‌ریزی سفرها">
            <Head title="برنامه‌ریزی سفرها" />

            <ListPage>
                <ListPageHeader
                    title="برنامه‌ریزی سفرها"
                    description="مدیریت و برنامه‌ریزی سفرهای حمل‌ونقل"
                    actions={
                        <>
                            <BackButton />
                            <PageActionButton href={route('transport.schedule.calendar')} icon={Calendar} variant="outline">
                                نمای تقویم
                            </PageActionButton>
                            <PageActionButton href={route('transport.schedule.create')} icon={Plus}>
                                سفر جدید
                            </PageActionButton>
                        </>
                    }
                />

                <StatsGrid>
                    <StatCard title="کل سفرها" value={stats.total_trips} icon={Calendar} color="blue" />
                    <StatCard title="منتشر شده" value={stats.published_trips} icon={CheckCircle} color="green" />
                    <StatCard title="پیش‌نویس" value={stats.draft_trips} icon={AlertCircle} color="yellow" />
                    <StatCard title="کل رزروها" value={stats.total_bookings} icon={User} color="purple" />
                </StatsGrid>

                <AdvancedFilter
                    searchValue={searchTerm}
                    onSearchChange={setSearchTerm}
                    searchPlaceholder="جستجو در سفرها..."
                    onReset={resetFilters}
                    resultCount={Object.values(trips || {}).reduce((sum, dateTrips) => sum + (dateTrips?.length || 0), 0)}
                    activeCount={activeFilterCount}
                >
                    <FilterSelect
                        label="وضعیت"
                        value={statusFilter === 'all' ? '' : statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value || 'all')}
                        options={statusOptions}
                        placeholder="همه وضعیت‌ها"
                        icon={FaCog}
                    />
                    <div className="space-y-1.5">
                        <label className="block text-xs font-medium text-gray-600">تاریخ</label>
                        <div className="relative">
                            <input
                                type="date"
                                value={dateFilter}
                                onChange={(e) => setDateFilter(e.target.value)}
                                className="w-full pr-4 pl-10 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400"
                            />
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <FaCalendarAlt className="h-3.5 w-3.5 text-gray-400" />
                            </div>
                        </div>
                    </div>
                </AdvancedFilter>

                {/* Trips by Date */}
                {Object.entries(trips).map(([date, dateTrips]) => (
                    <Card key={date}>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Calendar className="w-5 h-5 ml-2" />
                                {formatDate(date)}
                                <Badge variant="outline" className="mr-3">
                                    {dateTrips.length} سفر
                                </Badge>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {dateTrips.map((trip) => (
                                    <div key={trip.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                                        <div className="flex items-center space-x-4">
                                            <div className="flex items-center space-x-2">
                                                <Bus className="w-5 h-5 text-blue-600" />
                                                <div>
                                                    <p className="font-medium">
                                                        {trip.route?.origin} ← {trip.route?.destination}
                                                    </p>
                                                    <p className="text-sm text-gray-600">
                                                        {trip.vehicle?.name || 'وسیله نامشخص'} - {trip.driver?.name || 'راننده نامشخص'}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center space-x-4 text-sm text-gray-600">
                                                <div className="flex items-center">
                                                    <Clock className="w-4 h-4 ml-1" />
                                                    {formatTime(trip.departure_time)}
                                                </div>
                                                <div className="flex items-center">
                                                    <User className="w-4 h-4 ml-1" />
                                                    {trip.bookings?.length || 0} رزرو
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center space-x-3">
                                            {getStatusBadge(trip.status)}

                                            {trip.status === 'draft' && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleStatusChange(trip.id, 'published')}
                                                    className="text-green-600"
                                                >
                                                    <Play className="w-4 h-4 ml-1" />
                                                    انتشار
                                                </Button>
                                            )}

                                            {trip.status === 'published' && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleStatusChange(trip.id, 'cancelled')}
                                                    className="text-red-600"
                                                >
                                                    <Pause className="w-4 h-4 ml-1" />
                                                    لغو
                                                </Button>
                                            )}

                                            <Link href={route('transport.schedule.show', trip.id)}>
                                                <Button variant="outline" size="sm">
                                                    <Eye className="w-4 h-4 ml-1" />
                                                    مشاهده
                                                </Button>
                                            </Link>

                                            <Link href={route('transport.schedule.edit', trip.id)}>
                                                <Button variant="outline" size="sm">
                                                    <Edit className="w-4 h-4 ml-1" />
                                                    ویرایش
                                                </Button>
                                            </Link>

                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleDelete(trip.id)}
                                                className="text-red-600 hover:text-red-700"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                ))}

                {Object.keys(trips).length === 0 && (
                    <Card>
                        <CardContent className="p-12 text-center">
                            <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">سفری یافت نشد</h3>
                            <p className="text-gray-600 mb-4">
                                {searchTerm || statusFilter !== 'all' || dateFilter
                                    ? 'با فیلترهای انتخابی سفری یافت نشد.'
                                    : 'هنوز سفری برنامه‌ریزی نشده است.'
                                }
                            </p>
                            <Link href={route('transport.schedule.create')}>
                                <Button>
                                    <Plus className="w-4 h-4 ml-2" />
                                    ایجاد سفر جدید
                                </Button>
                            </Link>
                        </CardContent>
                    </Card>
                )}
            </ListPage>
        </TransportOperatorLayout>
    );
}

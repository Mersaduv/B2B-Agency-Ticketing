import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Input } from '@/Components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import BackButton from '@/Components/BackButton';
import {
    Plus,
    Search,
    Filter,
    Calendar,
    Clock,
    MapPin,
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

export default function ScheduleIndex({ trips, stats, filters }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState(filters?.date_from || '');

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

            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <BackButton />
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">برنامه‌ریزی سفرها</h1>
                            <p className="text-gray-600">مدیریت و برنامه‌ریزی سفرهای حمل‌ونقل</p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-3">
                        <Link href={route('transport.schedule.calendar')}>
                            <Button variant="outline" size="sm">
                                <Calendar className="w-4 h-4 ml-2" />
                                نمای تقویم
                            </Button>
                        </Link>
                        <Link href={route('transport.schedule.create')}>
                            <Button>
                                <Plus className="w-4 h-4 ml-2" />
                                سفر جدید
                            </Button>
                        </Link>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <Calendar className="w-8 h-8 text-blue-600" />
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">کل سفرها</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.total_trips}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <CheckCircle className="w-8 h-8 text-green-600" />
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">منتشر شده</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.published_trips}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <AlertCircle className="w-8 h-8 text-yellow-600" />
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">پیش‌نویس</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.draft_trips}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <User className="w-8 h-8 text-purple-600" />
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">کل رزروها</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.total_bookings}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Filters */}
                <Card>
                    <CardContent className="p-6">
                        <div className="flex flex-col md:flex-row gap-4">
                            <div className="flex-1">
                                <div className="relative">
                                    <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                                    <Input
                                        placeholder="جستجو در سفرها..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pr-10"
                                    />
                                </div>
                            </div>

                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger className="w-full md:w-48">
                                    <SelectValue placeholder="وضعیت" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">همه وضعیت‌ها</SelectItem>
                                    <SelectItem value="published">منتشر شده</SelectItem>
                                    <SelectItem value="draft">پیش‌نویس</SelectItem>
                                    <SelectItem value="cancelled">لغو شده</SelectItem>
                                </SelectContent>
                            </Select>

                            <Input
                                type="date"
                                value={dateFilter}
                                onChange={(e) => setDateFilter(e.target.value)}
                                className="w-full md:w-48"
                            />
                        </div>
                    </CardContent>
                </Card>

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
                                                        {trip.route?.origin} → {trip.route?.destination}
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
            </div>
        </TransportOperatorLayout>
    );
}

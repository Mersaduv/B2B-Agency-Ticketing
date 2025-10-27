import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import BackButton from '@/Components/BackButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { Badge } from '@/Components/ui/badge';
import {
    Search,
    Filter,
    Download,
    Eye,
    Edit,
    Trash2,
    Calendar,
    MapPin,
    Bus,
    Users,
    DollarSign,
    TrendingUp,
    BarChart3,
    Clock,
    CheckCircle,
    XCircle,
    AlertCircle
} from 'lucide-react';

export default function AdminTripsIndex({ trips, companies, routes, filters }) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [selectedCompany, setSelectedCompany] = useState(filters.company_id || '');
    const [selectedRoute, setSelectedRoute] = useState(filters.route_id || '');
    const [selectedStatus, setSelectedStatus] = useState(filters.status || '');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');

    const handleSearch = () => {
        router.get('/admin/trips', {
            search: searchTerm,
            company_id: selectedCompany,
            route_id: selectedRoute,
            status: selectedStatus,
            date_from: dateFrom,
            date_to: dateTo,
        }, {
            preserveState: true,
            replace: true
        });
    };

    const handleClearFilters = () => {
        setSearchTerm('');
        setSelectedCompany('');
        setSelectedRoute('');
        setSelectedStatus('');
        setDateFrom('');
        setDateTo('');
        router.get('/admin/trips');
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            active: { variant: 'success', text: 'فعال', icon: CheckCircle },
            inactive: { variant: 'warning', text: 'غیرفعال', icon: XCircle },
            completed: { variant: 'default', text: 'تکمیل شده', icon: CheckCircle },
            cancelled: { variant: 'danger', text: 'لغو شده', icon: XCircle },
        };

        const config = statusConfig[status] || statusConfig.active;
        const Icon = config.icon;

        return (
            <Badge variant={config.variant} className="flex items-center space-x-1">
                <Icon className="w-3 h-3" />
                <span>{config.text}</span>
            </Badge>
        );
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'AFN',
            minimumFractionDigits: 0,
        }).format(amount);
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('fa-IR');
    };

    const formatTime = (time) => {
        return new Date(`2000-01-01T${time}`).toLocaleTimeString('fa-IR', {
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <AdminLayout>
            <Head title="مدیریت سفرها" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">مدیریت سفرها</h1>
                        <p className="text-gray-600 mt-1">نظارت و مدیریت سفرهای تمام شرکت‌ها</p>
                    </div>
                    <div className="flex space-x-3">
                        <Button variant="outline" onClick={() => router.get('/admin/trips/analytics')}>
                            <BarChart3 className="w-4 h-4 mr-2" />
                            گزارشات
                        </Button>
                        <Button variant="outline">
                            <Download className="w-4 h-4 mr-2" />
                            خروجی
                        </Button>
                    </div>
                </div>

                {/* Filters */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center">
                            <Filter className="w-5 h-5 mr-2" />
                            فیلترها
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="search">جستجو</Label>
                                <Input
                                    id="search"
                                    placeholder="کد سفر، شرکت، مسیر..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="company">شرکت</Label>
                                <Select value={selectedCompany} onValueChange={setSelectedCompany}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="انتخاب شرکت" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="">همه شرکت‌ها</SelectItem>
                                        {companies.map((company) => (
                                            <SelectItem key={company.id} value={company.id.toString()}>
                                                {company.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="route">مسیر</Label>
                                <Select value={selectedRoute} onValueChange={setSelectedRoute}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="انتخاب مسیر" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="">همه مسیرها</SelectItem>
                                        {routes.map((route) => (
                                            <SelectItem key={route.id} value={route.id.toString()}>
                                                {route.origin} - {route.destination}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="status">وضعیت</Label>
                                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="انتخاب وضعیت" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="">همه وضعیت‌ها</SelectItem>
                                        <SelectItem value="active">فعال</SelectItem>
                                        <SelectItem value="inactive">غیرفعال</SelectItem>
                                        <SelectItem value="completed">تکمیل شده</SelectItem>
                                        <SelectItem value="cancelled">لغو شده</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="date_from">از تاریخ</Label>
                                <Input
                                    id="date_from"
                                    type="date"
                                    value={dateFrom}
                                    onChange={(e) => setDateFrom(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="date_to">تا تاریخ</Label>
                                <Input
                                    id="date_to"
                                    type="date"
                                    value={dateTo}
                                    onChange={(e) => setDateTo(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="flex justify-end space-x-2 mt-4">
                            <Button variant="outline" onClick={handleClearFilters}>
                                پاک کردن فیلترها
                            </Button>
                            <Button onClick={handleSearch}>
                                <Search className="w-4 h-4 mr-2" />
                                جستجو
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Trips List */}
                <Card>
                    <CardHeader>
                        <CardTitle>لیست سفرها ({trips.total})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {trips.data.map((trip) => (
                                <div key={trip.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                                    <div className="flex justify-between items-start">
                                        <div className="flex-1">
                                            <div className="flex items-center space-x-4 mb-2">
                                                <h3 className="text-lg font-semibold text-gray-900">
                                                    {trip.trip_code || `سفر #${trip.id}`}
                                                </h3>
                                                {getStatusBadge(trip.status)}
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                                                <div className="flex items-center space-x-2">
                                                    <Bus className="w-4 h-4 text-gray-500" />
                                                    <span className="text-sm text-gray-600">{trip.company.name}</span>
                                                </div>
                                                <div className="flex items-center space-x-2">
                                                    <MapPin className="w-4 h-4 text-gray-500" />
                                                    <span className="text-sm text-gray-600">
                                                        {trip.route.origin} - {trip.route.destination}
                                                    </span>
                                                </div>
                                                <div className="flex items-center space-x-2">
                                                    <Calendar className="w-4 h-4 text-gray-500" />
                                                    <span className="text-sm text-gray-600">
                                                        {formatDate(trip.departure_date)} - {formatTime(trip.departure_time)}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                                <div className="flex items-center space-x-2">
                                                    <Users className="w-4 h-4 text-gray-500" />
                                                    <span className="text-sm">
                                                        {trip.available_seats} از {trip.total_seats} صندلی
                                                    </span>
                                                </div>
                                                <div className="flex items-center space-x-2">
                                                    <TrendingUp className="w-4 h-4 text-gray-500" />
                                                    <span className="text-sm">
                                                        {trip.occupancy_percentage}% اشغال
                                                    </span>
                                                </div>
                                                <div className="flex items-center space-x-2">
                                                    <DollarSign className="w-4 h-4 text-gray-500" />
                                                    <span className="text-sm">
                                                        {formatCurrency(trip.revenue || 0)} درآمد
                                                    </span>
                                                </div>
                                                <div className="flex items-center space-x-2">
                                                    <CheckCircle className="w-4 h-4 text-gray-500" />
                                                    <span className="text-sm">
                                                        {trip.booking_count} رزرو
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center space-x-2">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => router.get(`/admin/trips/${trip.id}`)}
                                            >
                                                <Eye className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {trips.data.length === 0 && (
                                <div className="text-center py-8">
                                    <Bus className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                    <p className="text-gray-500">هیچ سفری یافت نشد</p>
                                </div>
                            )}
                        </div>

                        {/* Pagination */}
                        {trips.last_page > 1 && (
                            <div className="flex justify-center mt-6">
                                <div className="flex space-x-2">
                                    {Array.from({ length: trips.last_page }, (_, i) => i + 1).map((page) => (
                                        <Button
                                            key={page}
                                            variant={page === trips.current_page ? 'default' : 'outline'}
                                            size="sm"
                                            onClick={() => router.get(`/admin/trips?page=${page}`)}
                                        >
                                            {page}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AdminLayout>
    );
}

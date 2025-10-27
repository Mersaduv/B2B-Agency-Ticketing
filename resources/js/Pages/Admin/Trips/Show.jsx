import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import BackButton from '@/Components/BackButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import {
    ArrowLeft,
    Calendar,
    Clock,
    MapPin,
    Bus,
    Users,
    DollarSign,
    TrendingUp,
    CheckCircle,
    XCircle,
    AlertCircle,
    Download,
    Printer,
    BarChart3,
    User,
    Phone,
    Mail,
    Square
} from 'lucide-react';

export default function AdminTripShow({ trip, stats }) {
    const [statusLoading, setStatusLoading] = useState(false);

    const handleStatusChange = async (newStatus) => {
        setStatusLoading(true);
        try {
            await router.post(`/admin/trips/${trip.id}/status`, {
                status: newStatus
            });
        } finally {
            setStatusLoading(false);
        }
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
            <Head title={`جزئیات سفر - ${trip.trip_code || `سفر #${trip.id}`}`} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-4">
                        <BackButton
                            href="/admin/trips"
                            label="بازگشت به سفرها"
                        />
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">
                                {trip.trip_code || `سفر #${trip.id}`}
                            </h1>
                            <p className="text-gray-600 mt-1">
                                {trip.route.origin} - {trip.route.destination}
                            </p>
                        </div>
                    </div>
                    <div className="flex space-x-2">
                        <Button variant="outline" size="sm">
                            <Download className="w-4 h-4 mr-2" />
                            دانلود
                        </Button>
                        <Button variant="outline" size="sm">
                            <Printer className="w-4 h-4 mr-2" />
                            چاپ
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => router.get(`/admin/trips/${trip.id}/analytics`)}>
                            <BarChart3 className="w-4 h-4 mr-2" />
                            گزارشات
                        </Button>
                    </div>
                </div>

                {/* Status and Actions */}
                <Card>
                    <CardContent className="p-6">
                        <div className="flex justify-between items-center">
                            <div className="flex items-center space-x-4">
                                {getStatusBadge(trip.status)}
                                <span className="text-sm text-gray-600">
                                    ایجاد شده در: {formatDate(trip.created_at)}
                                </span>
                            </div>
                            <div className="flex items-center space-x-2">
                                <span className="text-sm text-gray-600">تغییر وضعیت:</span>
                                <Select
                                    value={trip.status}
                                    onValueChange={handleStatusChange}
                                    disabled={statusLoading}
                                >
                                    <SelectTrigger className="w-40">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="active">فعال</SelectItem>
                                        <SelectItem value="inactive">غیرفعال</SelectItem>
                                        <SelectItem value="completed">تکمیل شده</SelectItem>
                                        <SelectItem value="cancelled">لغو شده</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Trip Information */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Basic Information */}
                        <Card>
                            <CardHeader>
                                <CardTitle>اطلاعات سفر</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="flex items-center space-x-2">
                                        <Bus className="w-4 h-4 text-gray-500" />
                                        <span className="text-sm text-gray-600">شرکت:</span>
                                        <span className="font-medium">{trip.company.name}</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <MapPin className="w-4 h-4 text-gray-500" />
                                        <span className="text-sm text-gray-600">مسیر:</span>
                                        <span className="font-medium">
                                            {trip.route.origin} - {trip.route.destination}
                                        </span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Calendar className="w-4 h-4 text-gray-500" />
                                        <span className="text-sm text-gray-600">تاریخ:</span>
                                        <span className="font-medium">{formatDate(trip.departure_date)}</span>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Clock className="w-4 h-4 text-gray-500" />
                                        <span className="text-sm text-gray-600">ساعت:</span>
                                        <span className="font-medium">{formatTime(trip.departure_time)}</span>
                                    </div>
                                </div>

                                {trip.description && (
                                    <div>
                                        <span className="text-sm text-gray-600">توضیحات:</span>
                                        <p className="mt-1 text-gray-900">{trip.description}</p>
                                    </div>
                                )}

                                {trip.amenities && trip.amenities.length > 0 && (
                                    <div>
                                        <span className="text-sm text-gray-600">امکانات:</span>
                                        <div className="flex flex-wrap gap-2 mt-1">
                                            {trip.amenities.map((amenity, index) => (
                                                <Badge key={index} variant="outline">
                                                    {amenity}
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Vehicle Information */}
                        <Card>
                            <CardHeader>
                                <CardTitle>اطلاعات وسیله نقلیه</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <span className="text-sm text-gray-600">نوع وسیله:</span>
                                        <p className="font-medium">{trip.vehicle?.type || 'نامشخص'}</p>
                                    </div>
                                    <div>
                                        <span className="text-sm text-gray-600">شماره پلاک:</span>
                                        <p className="font-medium">{trip.vehicle?.plate_number || 'نامشخص'}</p>
                                    </div>
                                    <div>
                                        <span className="text-sm text-gray-600">ظرفیت:</span>
                                        <p className="font-medium">{trip.total_seats} صندلی</p>
                                    </div>
                                    <div>
                                        <span className="text-sm text-gray-600">قیمت پایه:</span>
                                        <p className="font-medium">{formatCurrency(trip.base_price)}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Bookings */}
                        <Card>
                            <CardHeader>
                                <CardTitle>رزروها ({trip.bookings.length})</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    {trip.bookings.map((booking) => (
                                        <div key={booking.id} className="border border-gray-200 rounded-lg p-3">
                                            <div className="flex justify-between items-start">
                                                <div className="flex-1">
                                                    <div className="flex items-center space-x-2 mb-2">
                                                        <User className="w-4 h-4 text-gray-500" />
                                                        <span className="font-medium">{booking.passenger_name}</span>
                                                        <Badge variant={booking.status === 'confirmed' ? 'success' : 'warning'}>
                                                            {booking.status === 'confirmed' ? 'تایید شده' : 'در انتظار'}
                                                        </Badge>
                                                    </div>
                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm text-gray-600">
                                                        <div className="flex items-center space-x-1">
                                                            <Phone className="w-3 h-3" />
                                                            <span>{booking.passenger_phone}</span>
                                                        </div>
                                                        <div className="flex items-center space-x-1">
                                                            <Square className="w-3 h-3" />
                                                            <span>صندلی {booking.seat?.seat_number}</span>
                                                        </div>
                                                        <div className="flex items-center space-x-1">
                                                            <DollarSign className="w-3 h-3" />
                                                            <span>{formatCurrency(booking.total_amount)}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() => router.get(`/admin/bookings/${booking.id}`)}
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}

                                    {trip.bookings.length === 0 && (
                                        <div className="text-center py-4">
                                            <Users className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                                            <p className="text-gray-500">هیچ رزروی یافت نشد</p>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Statistics Sidebar */}
                    <div className="space-y-6">
                        {/* Quick Stats */}
                        <Card>
                            <CardHeader>
                                <CardTitle>آمار کلی</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-2">
                                        <Users className="w-4 h-4 text-blue-500" />
                                        <span className="text-sm text-gray-600">کل صندلی‌ها</span>
                                    </div>
                                    <span className="font-medium">{stats.total_seats}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-2">
                                        <CheckCircle className="w-4 h-4 text-green-500" />
                                        <span className="text-sm text-gray-600">اشغال شده</span>
                                    </div>
                                    <span className="font-medium">{stats.occupied_seats}</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-2">
                                        <TrendingUp className="w-4 h-4 text-yellow-500" />
                                        <span className="text-sm text-gray-600">درصد اشغال</span>
                                    </div>
                                    <span className="font-medium">{stats.occupancy_percentage}%</span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-2">
                                        <DollarSign className="w-4 h-4 text-green-500" />
                                        <span className="text-sm text-gray-600">کل درآمد</span>
                                    </div>
                                    <span className="font-medium">{formatCurrency(stats.total_revenue)}</span>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Booking Status */}
                        <Card>
                            <CardHeader>
                                <CardTitle>وضعیت رزروها</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-600">تایید شده</span>
                                    <Badge variant="success">{stats.confirmed_bookings}</Badge>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-600">در انتظار</span>
                                    <Badge variant="warning">{stats.pending_bookings}</Badge>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-600">لغو شده</span>
                                    <Badge variant="danger">{stats.cancelled_bookings}</Badge>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import {
    Calendar,
    Users,
    DollarSign,
    TrendingUp,
    Plus,
    Search,
    Filter,
    Download,
    Eye,
    CheckCircle,
    XCircle,
    Clock,
    MapPin
} from 'lucide-react';

export default function BookingsIndex({ stats, recentBookings }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [dateFilter, setDateFilter] = useState('all');

    const statusColors = {
        pending: 'bg-yellow-100 text-yellow-800',
        confirmed: 'bg-green-100 text-green-800',
        cancelled: 'bg-red-100 text-red-800',
        completed: 'bg-blue-100 text-blue-800',
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'confirmed':
                return <CheckCircle className="w-4 h-4" />;
            case 'cancelled':
                return <XCircle className="w-4 h-4" />;
            case 'pending':
                return <Clock className="w-4 h-4" />;
            default:
                return <CheckCircle className="w-4 h-4" />;
        }
    };

    const formatCurrency = (amount) => {
        if (amount === null || amount === undefined || isNaN(amount)) {
            return '0';
        }
        return new Intl.NumberFormat('fa-IR').format(Number(amount));
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <AgencyLayout>
            <Head title="Bookings Dashboard" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">داشبورد بلیت‌ها</h1>
                        <p className="text-gray-600 mt-1">مدیریت بلیت‌ها و رزروهای شما</p>
                    </div>
                    <div className="flex space-x-3">
                        <Button variant="outline" onClick={() => router.get('/agency/bookings/search')}>
                            <Search className="w-4 h-4 mr-2" />
                            جستجوی سفر
                        </Button>
                        <Button onClick={() => router.get('/agency/bookings/create')}>
                            <Plus className="w-4 h-4 mr-2" />
                            صدور بلیت جدید
                        </Button>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <Users className="w-6 h-6 text-blue-600" />
                                </div>
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">کل بلیت‌ها</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.total_bookings}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <div className="p-2 bg-green-100 rounded-lg">
                                    <CheckCircle className="w-6 h-6 text-green-600" />
                                </div>
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">تایید شده</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.confirmed_bookings}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <div className="p-2 bg-yellow-100 rounded-lg">
                                    <Clock className="w-6 h-6 text-yellow-600" />
                                </div>
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">در انتظار</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.pending_bookings}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <div className="p-2 bg-green-100 rounded-lg">
                                    <DollarSign className="w-6 h-6 text-green-600" />
                                </div>
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">کل درآمد</p>
                                    <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.total_revenue)}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Recent Bookings */}
                <Card>
                    <CardHeader>
                        <div className="flex justify-between items-center">
                            <CardTitle>بلیت‌های اخیر</CardTitle>
                            <div className="flex space-x-2">
                                <Button variant="outline" size="sm">
                                    <Filter className="w-4 h-4 mr-2" />
                                    فیلتر
                                </Button>
                                <Button variant="outline" size="sm">
                                    <Download className="w-4 h-4 mr-2" />
                                    خروجی
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {recentBookings.length > 0 ? (
                                recentBookings.map((booking) => (
                                    <div key={booking.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                                        <div className="flex items-center space-x-4">
                                            <div className="flex items-center space-x-2">
                                                {getStatusIcon(booking.status)}
                                                <Badge className={statusColors[booking.status]}>
                                                    {booking.status === 'pending' ? 'در انتظار' :
                                                     booking.status === 'confirmed' ? 'تایید شده' :
                                                     booking.status === 'cancelled' ? 'لغو شده' :
                                                     booking.status === 'completed' ? 'تکمیل شده' :
                                                     booking.status}
                                                </Badge>
                                            </div>
                                            <div>
                                                <p className="font-medium text-gray-900">
                                                    {booking.group_size > 1 ?
                                                        `${booking.passenger_name.replace(/\s-\sمسافر\s\d+/, '')} (گروهی - ${booking.group_size} مسافر)` :
                                                        booking.passenger_name
                                                    }
                                                </p>
                                                <p className="text-sm text-gray-600">PNR: {booking.pnr_code}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center space-x-4">
                                            <div className="text-right">
                                                <p className="font-medium text-gray-900">
                                                    {formatCurrency(booking.display_amount || booking.final_amount)}
                                                </p>
                                                <p className="text-sm text-gray-600">{formatDate(booking.booking_date)}</p>
                                            </div>
                                            <div className="flex space-x-2">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => router.get(`/agency/bookings/${booking.id}`)}
                                                >
                                                    <Eye className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-8">
                                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                    <p className="text-gray-500">هیچ بلیتی یافت نشد</p>
                                    <Button
                                        className="mt-4"
                                        onClick={() => router.get('/agency/bookings/create')}
                                    >
                                        ایجاد اولین بلیت
                                    </Button>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AgencyLayout>
    );
}

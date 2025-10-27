import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import BackButton from '@/Components/BackButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Badge } from '@/Components/ui/badge';
import {
    ArrowLeft,
    Calendar,
    TrendingUp,
    TrendingDown,
    DollarSign,
    Users,
    Bus,
    BarChart3,
    Download,
    Filter,
    RefreshCw
} from 'lucide-react';

export default function AdminTripAnalytics({ stats, revenueByCompany, tripsByRoute, dailyRevenue, filters }) {
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');

    const handleDateFilter = () => {
        router.get('/admin/trips/analytics', {
            date_from: dateFrom,
            date_to: dateTo,
        });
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

    const formatNumber = (number) => {
        return new Intl.NumberFormat('fa-IR').format(number);
    };

    return (
        <AdminLayout>
            <Head title="گزارشات سفرها" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div className="flex items-center space-x-4">
                        <BackButton
                            href="/admin/trips"
                            label="بازگشت به سفرها"
                        />
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">گزارشات سفرها</h1>
                            <p className="text-gray-600 mt-1">آمار و تحلیل عملکرد سفرها</p>
                        </div>
                    </div>
                    <div className="flex space-x-2">
                        <Button variant="outline" onClick={() => router.get('/admin/trips/analytics')}>
                            <RefreshCw className="w-4 h-4 mr-2" />
                            بروزرسانی
                        </Button>
                        <Button variant="outline">
                            <Download className="w-4 h-4 mr-2" />
                            خروجی
                        </Button>
                    </div>
                </div>

                {/* Date Filter */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center">
                            <Filter className="w-5 h-5 mr-2" />
                            فیلتر تاریخ
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center space-x-4">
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
                            <div className="flex items-end">
                                <Button onClick={handleDateFilter}>
                                    اعمال فیلتر
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Overall Statistics */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <div className="p-2 bg-blue-100 rounded-lg">
                                    <Bus className="w-6 h-6 text-blue-600" />
                                </div>
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">کل سفرها</p>
                                    <p className="text-2xl font-bold text-gray-900">{formatNumber(stats.total_trips)}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <div className="p-2 bg-green-100 rounded-lg">
                                    <TrendingUp className="w-6 h-6 text-green-600" />
                                </div>
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">سفرهای فعال</p>
                                    <p className="text-2xl font-bold text-gray-900">{formatNumber(stats.active_trips)}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <div className="p-2 bg-yellow-100 rounded-lg">
                                    <Calendar className="w-6 h-6 text-yellow-600" />
                                </div>
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">تکمیل شده</p>
                                    <p className="text-2xl font-bold text-gray-900">{formatNumber(stats.completed_trips)}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <div className="p-2 bg-purple-100 rounded-lg">
                                    <DollarSign className="w-6 h-6 text-purple-600" />
                                </div>
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">کل درآمد</p>
                                    <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.total_revenue)}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <div className="p-2 bg-indigo-100 rounded-lg">
                                    <Users className="w-6 h-6 text-indigo-600" />
                                </div>
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">کل رزروها</p>
                                    <p className="text-2xl font-bold text-gray-900">{formatNumber(stats.total_bookings)}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Revenue by Company */}
                    <Card>
                        <CardHeader>
                            <CardTitle>درآمد بر اساس شرکت</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {revenueByCompany.map((company, index) => (
                                    <div key={index} className="flex items-center justify-between">
                                        <div className="flex items-center space-x-3">
                                            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                                <span className="text-sm font-medium text-blue-600">{index + 1}</span>
                                            </div>
                                            <span className="font-medium">{company.name}</span>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold text-gray-900">{formatCurrency(company.revenue)}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Trips by Route */}
                    <Card>
                        <CardHeader>
                            <CardTitle>سفرها بر اساس مسیر</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {tripsByRoute.map((route, index) => (
                                    <div key={index} className="border border-gray-200 rounded-lg p-3">
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="font-medium">
                                                {route.origin} - {route.destination}
                                            </span>
                                            <Badge variant="outline">{route.trip_count} سفر</Badge>
                                        </div>
                                        <div className="flex items-center justify-between text-sm text-gray-600">
                                            <span>میانگین قیمت:</span>
                                            <span>{formatCurrency(route.avg_price)}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Daily Revenue Trend */}
                <Card>
                    <CardHeader>
                        <CardTitle>روند درآمد روزانه</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {dailyRevenue.map((day, index) => (
                                <div key={index} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                                    <div className="flex items-center space-x-3">
                                        <Calendar className="w-4 h-4 text-gray-500" />
                                        <span className="font-medium">{formatDate(day.departure_date)}</span>
                                    </div>
                                    <div className="flex items-center space-x-6">
                                        <div className="text-center">
                                            <p className="text-sm text-gray-600">درآمد</p>
                                            <p className="font-bold text-green-600">{formatCurrency(day.revenue)}</p>
                                        </div>
                                        <div className="text-center">
                                            <p className="text-sm text-gray-600">رزروها</p>
                                            <p className="font-bold text-blue-600">{formatNumber(day.booking_count)}</p>
                                        </div>
                                    </div>
                                </div>
                            ))}

                            {dailyRevenue.length === 0 && (
                                <div className="text-center py-8">
                                    <BarChart3 className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                    <p className="text-gray-500">هیچ داده‌ای برای این بازه زمانی یافت نشد</p>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AdminLayout>
    );
}

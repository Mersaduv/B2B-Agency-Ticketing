import React, { useState } from 'react';
import { formatDate, formatTime, formatDateTime } from '@/Utils/formatters';
import { Head, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import BackButton from '@/Components/BackButton';
import {
    Route,
    Bus,
    User,
    TrendingUp,
    Calendar,
    MapPin,
    Clock,
    Eye,
    BarChart3,
    PieChart,
    Activity
} from 'lucide-react';

import { asList } from '@/Utils/pageList';

export default function PlanningIndex({ stats, upcomingTrips, routePerformance }) {
    const upcomingItems = asList(upcomingTrips);
    const performanceItems = asList(routePerformance);

    return (
        <TransportOperatorLayout title="برنامه‌ریزی و تحلیل">
            <Head title="برنامه‌ریزی و تحلیل" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4">
                        <BackButton />
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">برنامه‌ریزی و تحلیل</h1>
                            <p className="text-gray-600">مدیریت منابع و تحلیل عملکرد</p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-3">
                        <Link href={route('transport.planning.report')}>
                            <Button variant="outline" size="sm">
                                <BarChart3 className="w-4 h-4 ml-2" />
                                گزارش کامل
                            </Button>
                        </Link>
                    </div>
                </div>

                {/* Main Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <Route className="w-8 h-8 text-blue-600" />
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">کل مسیرها</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.total_routes}</p>
                                    <p className="text-xs text-green-600">
                                        {stats.active_routes} فعال
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <Bus className="w-8 h-8 text-green-600" />
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">وسایل نقلیه</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.total_vehicles}</p>
                                    <p className="text-xs text-green-600">
                                        {stats.available_vehicles} در دسترس
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <User className="w-8 h-8 text-purple-600" />
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">رانندگان</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.total_drivers}</p>
                                    <p className="text-xs text-green-600">
                                        {stats.available_drivers} در دسترس
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center">
                                <Calendar className="w-8 h-8 text-orange-600" />
                                <div className="ml-4">
                                    <p className="text-sm font-medium text-gray-600">سفرهای برنامه‌ریزی شده</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.scheduled_trips}</p>
                                    <p className="text-xs text-yellow-600">
                                        {stats.pending_trips} در انتظار
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Planning Modules */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                        <Link href={route('transport.planning.routes')}>
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <Route className="w-5 h-5 ml-2" />
                                    برنامه‌ریزی مسیرها
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-gray-600 mb-4">
                                    مدیریت و بهینه‌سازی مسیرهای حمل‌ونقل
                                </p>
                                <div className="flex items-center justify-between">
                                    <Badge variant="outline">
                                        {stats.total_routes} مسیر
                                    </Badge>
                                    <Button variant="outline" size="sm">
                                        <Eye className="w-4 h-4 ml-1" />
                                        مشاهده
                                    </Button>
                                </div>
                            </CardContent>
                        </Link>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                        <Link href={route('transport.planning.vehicles')}>
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <Bus className="w-5 h-5 ml-2" />
                                    مدیریت وسایط
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-gray-600 mb-4">
                                    برنامه‌ریزی و مدیریت وسایل نقلیه
                                </p>
                                <div className="flex items-center justify-between">
                                    <Badge variant="outline">
                                        {stats.total_vehicles} وسیله
                                    </Badge>
                                    <Button variant="outline" size="sm">
                                        <Eye className="w-4 h-4 ml-1" />
                                        مشاهده
                                    </Button>
                                </div>
                            </CardContent>
                        </Link>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                        <Link href={route('transport.planning.drivers')}>
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <User className="w-5 h-5 ml-2" />
                                    مدیریت رانندگان
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-gray-600 mb-4">
                                    برنامه‌ریزی و مدیریت رانندگان
                                </p>
                                <div className="flex items-center justify-between">
                                    <Badge variant="outline">
                                        {stats.total_drivers} راننده
                                    </Badge>
                                    <Button variant="outline" size="sm">
                                        <Eye className="w-4 h-4 ml-1" />
                                        مشاهده
                                    </Button>
                                </div>
                            </CardContent>
                        </Link>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                        <Link href={route('transport.planning.capacity')}>
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <BarChart3 className="w-5 h-5 ml-2" />
                                    تحلیل ظرفیت
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-gray-600 mb-4">
                                    تحلیل و بهینه‌سازی ظرفیت حمل‌ونقل
                                </p>
                                <div className="flex items-center justify-between">
                                    <Badge variant="outline">
                                        تحلیل
                                    </Badge>
                                    <Button variant="outline" size="sm">
                                        <Eye className="w-4 h-4 ml-1" />
                                        مشاهده
                                    </Button>
                                </div>
                            </CardContent>
                        </Link>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                        <Link href={route('transport.planning.revenue')}>
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <TrendingUp className="w-5 h-5 ml-2" />
                                    تحلیل درآمد
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-gray-600 mb-4">
                                    تحلیل و پیش‌بینی درآمد
                                </p>
                                <div className="flex items-center justify-between">
                                    <Badge variant="outline">
                                        مالی
                                    </Badge>
                                    <Button variant="outline" size="sm">
                                        <Eye className="w-4 h-4 ml-1" />
                                        مشاهده
                                    </Button>
                                </div>
                            </CardContent>
                        </Link>
                    </Card>

                    <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                        <Link href={route('transport.planning.report')}>
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <PieChart className="w-5 h-5 ml-2" />
                                    گزارش‌های جامع
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-gray-600 mb-4">
                                    گزارش‌های کامل و تحلیل‌های پیشرفته
                                </p>
                                <div className="flex items-center justify-between">
                                    <Badge variant="outline">
                                        گزارش
                                    </Badge>
                                    <Button variant="outline" size="sm">
                                        <Eye className="w-4 h-4 ml-1" />
                                        مشاهده
                                    </Button>
                                </div>
                            </CardContent>
                        </Link>
                    </Card>
                </div>

                {/* Upcoming Trips */}
                {upcomingItems.length > 0 && (
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle className="flex items-center">
                                    <Calendar className="w-5 h-5 ml-2" />
                                    سفرهای آتی
                                </CardTitle>
                                <Link href={route('transport.trips.upcoming')}>
                                    <Button variant="outline" size="sm">
                                        مشاهده همه
                                    </Button>
                                </Link>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {upcomingItems.slice(0, 5).map((trip) => (
                                    <div key={trip.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                                        <div className="flex items-center space-x-4">
                                            <div className="flex items-center space-x-2">
                                                <MapPin className="w-4 h-4 text-blue-600" />
                                                <div>
                                                    <p className="font-medium">
                                                        {trip.route?.origin || trip.route?.origin_city?.name} ← {trip.route?.destination || trip.route?.destination_city?.name}
                                                    </p>
                                                    <p className="text-sm text-gray-600">
                                                        {formatDate(trip.departure_date)} - {formatTime(trip.departure_time)}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center space-x-4 text-sm text-gray-600">
                                                <div className="flex items-center">
                                                    <Bus className="w-4 h-4 ml-1" />
                                                    {trip.vehicle?.bus_number || trip.vehicle?.name || 'وسیله نامشخص'}
                                                </div>
                                                <div className="flex items-center">
                                                    <User className="w-4 h-4 ml-1" />
                                                    {trip.driver?.name || 'راننده نامشخص'}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center space-x-2">
                                            <Badge variant="outline">
                                                {trip.status === 'published' ? 'منتشر شده' : 'پیش‌نویس'}
                                            </Badge>
                                            <Link href={route('transport.trips.show', trip.id)}>
                                                <Button variant="outline" size="sm">
                                                    <Eye className="w-4 h-4 ml-1" />
                                                    مشاهده
                                                </Button>
                                            </Link>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Route Performance */}
                {performanceItems.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Activity className="w-5 h-5 ml-2" />
                                عملکرد مسیرها
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {performanceItems.map((route, index) => (
                                    <div key={route.id} className="flex items-center justify-between p-4 border rounded-lg">
                                        <div className="flex items-center space-x-4">
                                            <div className="flex items-center justify-center w-8 h-8 bg-blue-100 text-blue-600 rounded-full font-bold">
                                                {index + 1}
                                            </div>
                                            <div>
                                                <p className="font-medium">
                                                    {route.origin} ← {route.destination}
                                                </p>
                                                <p className="text-sm text-gray-600">
                                                    {route.trips_count} سفر - {route.bookings_count} رزرو
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center space-x-4">
                                            <div className="text-right">
                                                <p className="text-sm font-medium text-green-600">
                                                    {route.revenue ? `${route.revenue.toLocaleString()} افغانی` : '0 افغانی'}
                                                </p>
                                                <p className="text-xs text-gray-500">درآمد</p>
                                            </div>

                                            <div className="text-right">
                                                <p className="text-sm font-medium text-blue-600">
                                                    {Math.round(route.occupancy_rate)}%
                                                </p>
                                                <p className="text-xs text-gray-500">اشغال</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </TransportOperatorLayout>
    );
}

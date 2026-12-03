import React, { useState } from 'react';
import { formatDate, formatTime, formatDateTime } from '@/Utils/formatters';
import { Head, Link, router } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import BackButton from '@/Components/BackButton';
import {
    MapPin,
    Clock,
    Route,
    Edit,
    Trash2,
    Plus,
    Calendar,
    Users,
    TrendingUp,
    Eye,
    AlertCircle,
    CheckCircle
} from 'lucide-react';

export default function ShowRoute({ route: routeData }) {
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

    // Get route function from global scope
    const route = window.route;

    const handleDelete = () => {
        router.delete(route('transport.routes.destroy', routeData.id));
    };

    const getStatusBadge = (isActive) => {
        return isActive ? (
            <Badge variant="default" className="bg-green-100 text-green-800">
                <CheckCircle className="w-3 h-3 ml-1" />
                فعال
            </Badge>
        ) : (
            <Badge variant="secondary" className="bg-gray-100 text-gray-800">
                <AlertCircle className="w-3 h-3 ml-1" />
                غیرفعال
            </Badge>
        );
    };

    const getTripStatusBadge = (status) => {
        const statusConfig = {
            'published': { label: 'منتشر شده', className: 'bg-green-100 text-green-800' },
            'draft': { label: 'پیش‌نویس', className: 'bg-yellow-100 text-yellow-800' },
            'cancelled': { label: 'لغو شده', className: 'bg-red-100 text-red-800' },
            'completed': { label: 'تکمیل شده', className: 'bg-blue-100 text-blue-800' }
        };

        const config = statusConfig[status] || { label: status, className: 'bg-gray-100 text-gray-800' };

        return (
            <Badge variant="secondary" className={config.className}>
                {config.label}
            </Badge>
        );
    };

    return (
        <TransportOperatorLayout title={`مسیر: ${routeData.origin_city?.name || routeData.origin} ← ${routeData.destination_city?.name || routeData.destination}`}>
            <Head title={`مسیر: ${routeData.origin_city?.name || routeData.origin} ← ${routeData.destination_city?.name || routeData.destination}`} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4 space-x-reverse">
                        <BackButton />
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">
                                {routeData.origin_city?.name || routeData.origin} ← {routeData.destination_city?.name || routeData.destination}
                            </h1>
                            <p className="text-gray-600">جزئیات مسیر و سفرهای مرتبط</p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-3 space-x-reverse">
                        {getStatusBadge(routeData.is_active)}
                        <Link href={route('transport.routes.edit', routeData.id)}>
                            <Button variant="outline" size="sm">
                                <Edit className="w-4 h-4 ml-2" />
                                ویرایش
                            </Button>
                        </Link>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setShowDeleteConfirm(true)}
                            className="text-red-600 hover:text-red-700"
                        >
                            <Trash2 className="w-4 h-4 ml-2" />
                            حذف
                        </Button>
                    </div>
                </div>

                {/* Route Information */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Basic Info */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Route className="w-5 h-5 ml-2" />
                                اطلاعات مسیر
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="flex items-center">
                                    <MapPin className="w-5 h-5 text-blue-600 ml-2" />
                                    <div>
                                        <p className="text-sm font-medium text-gray-600">مبدا</p>
                                        <p className="text-lg font-semibold">{routeData.origin_city?.name || routeData.origin}</p>
                                    </div>
                                </div>

                                <div className="flex items-center">
                                    <MapPin className="w-5 h-5 text-green-600 ml-2" />
                                    <div>
                                        <p className="text-sm font-medium text-gray-600">مقصد</p>
                                        <p className="text-lg font-semibold">{routeData.destination_city?.name || routeData.destination}</p>
                                    </div>
                                </div>

                                {routeData.distance_km && (
                                    <div className="flex items-center">
                                        <Route className="w-5 h-5 text-purple-600 ml-2" />
                                        <div>
                                            <p className="text-sm font-medium text-gray-600">فاصله</p>
                                            <p className="text-lg font-semibold">{routeData.distance_km} کیلومتر</p>
                                        </div>
                                    </div>
                                )}

                                {(routeData.estimated_duration_min || routeData.duration_minutes) && (
                                    <div className="flex items-center">
                                        <Clock className="w-5 h-5 text-orange-600 ml-2" />
                                        <div>
                                            <p className="text-sm font-medium text-gray-600">مدت زمان</p>
                                            <p className="text-lg font-semibold">
                                                {routeData.estimated_duration_min
                                                    ? (routeData.estimated_duration_min / 60).toFixed(1) + ' ساعت'
                                                    : (routeData.duration_minutes / 60).toFixed(1) + ' ساعت'
                                                }
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {routeData.description && (
                                <div className="pt-4 border-t">
                                    <p className="text-sm font-medium text-gray-600 mb-2">توضیحات</p>
                                    <p className="text-gray-700">{routeData.description}</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Statistics */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <TrendingUp className="w-5 h-5 ml-2" />
                                آمار مسیر
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="text-center p-4 bg-blue-50 rounded-lg">
                                <div className="text-3xl font-bold text-blue-600">
                                    {routeData.trips?.length || 0}
                                </div>
                                <div className="text-sm text-blue-800">کل سفرها</div>
                            </div>

                            <div className="text-center p-4 bg-green-50 rounded-lg">
                                <div className="text-3xl font-bold text-green-600">
                                    {routeData.trips?.filter(trip => trip.status === 'published').length || 0}
                                </div>
                                <div className="text-sm text-green-800">سفرهای فعال</div>
                            </div>

                            <div className="text-center p-4 bg-orange-50 rounded-lg">
                                <div className="text-3xl font-bold text-orange-600">
                                    {routeData.trips?.filter(trip => trip.status === 'draft').length || 0}
                                </div>
                                <div className="text-sm text-orange-800">پیش‌نویس‌ها</div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Recent Trips */}
                {routeData.trips && routeData.trips.length > 0 && (
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <CardTitle className="flex items-center">
                                    <Calendar className="w-5 h-5 ml-2" />
                                    سفرهای اخیر
                                </CardTitle>
                                <Link href={route('transport.trips.create')}>
                                    <Button variant="outline" size="sm">
                                        <Plus className="w-4 h-4 ml-2" />
                                        سفر جدید
                                    </Button>
                                </Link>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {routeData.trips.slice(0, 5).map((trip) => (
                                    <div key={trip.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                                        <div className="flex items-center space-x-4">
                                            <div>
                                                <p className="font-medium">
                                                    {formatDate(trip.departure_date)} - {formatTime(trip.departure_time)}
                                                </p>
                                                <p className="text-sm text-gray-600">
                                                    {trip.vehicle?.name || 'وسیله نامشخص'} - {trip.driver?.name || 'راننده نامشخص'}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex items-center space-x-3">
                                            {getTripStatusBadge(trip.status)}
                                            <Link href={route('transport.trips.show', trip.id)}>
                                                <Button variant="outline" size="sm">
                                                    <Eye className="w-4 h-4 ml-1" />
                                                    مشاهده
                                                </Button>
                                            </Link>
                                        </div>
                                    </div>
                                ))}

                                {routeData.trips.length > 5 && (
                                    <div className="text-center pt-4">
                                        <Link href={route('transport.trips.upcoming')}>
                                            <Button variant="outline">
                                                مشاهده همه سفرها ({routeData.trips.length})
                                            </Button>
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* No Trips */}
                {(!routeData.trips || routeData.trips.length === 0) && (
                    <Card>
                        <CardContent className="p-12 text-center">
                            <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">هنوز سفری ایجاد نشده</h3>
                            <p className="text-gray-600 mb-4">
                                برای این مسیر هنوز سفر برنامه‌ریزی نشده است.
                            </p>
                            <Link href={route('transport.trips.create')}>
                                <Button>
                                    <Plus className="w-4 h-4 ml-2" />
                                    ایجاد سفر جدید
                                </Button>
                            </Link>
                        </CardContent>
                    </Card>
                )}

                {/* Delete Confirmation Modal */}
                {showDeleteConfirm && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <Card className="w-full max-w-md mx-4">
                            <CardHeader>
                                <CardTitle className="text-red-600">تأیید حذف مسیر</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <p className="text-gray-700">
                                    آیا از حذف مسیر <strong>{routeData.origin_city?.name || routeData.origin} ← {routeData.destination_city?.name || routeData.destination}</strong> اطمینان دارید؟
                                </p>

                                {routeData.trips && routeData.trips.length > 0 && (
                                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                                        <div className="flex items-center">
                                            <AlertCircle className="w-5 h-5 text-red-600 ml-2" />
                                            <div>
                                                <p className="font-medium text-red-800">توجه!</p>
                                                <p className="text-sm text-red-700">
                                                    این مسیر دارای {routeData.trips.length} سفر است.
                                                    حذف مسیر ممکن است باعث مشکلاتی شود.
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center justify-end space-x-3">
                                    <Button
                                        variant="outline"
                                        onClick={() => setShowDeleteConfirm(false)}
                                    >
                                        انصراف
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        onClick={handleDelete}
                                    >
                                        حذف مسیر
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>
        </TransportOperatorLayout>
    );
}

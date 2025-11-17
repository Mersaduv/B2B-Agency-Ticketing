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
    Route,
    Bus,
    Eye,
    Edit,
    Trash2,
    Power,
    PowerOff,
    Settings
} from 'lucide-react';

export default function SchedulesIndex({ schedules }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');

    const filteredSchedules = schedules.data.filter(schedule => {
        const matchesSearch = schedule.route.origin_city.name.includes(searchTerm) ||
                             schedule.route.destination_city.name.includes(searchTerm) ||
                             schedule.vehicle_type.name.includes(searchTerm);

        const matchesStatus = statusFilter === 'all' ||
                             (statusFilter === 'active' && schedule.is_active) ||
                             (statusFilter === 'inactive' && !schedule.is_active);

        const matchesType = typeFilter === 'all' ||
                           schedule.recurrence_type === typeFilter;

        return matchesSearch && matchesStatus && matchesType;
    });

    const handleDelete = (schedule) => {
        if (confirm('آیا مطمئن هستید که می‌خواهید این برنامه را حذف کنید؟')) {
            router.delete(route('transport.schedules.destroy', schedule.id));
        }
    };

    const handleToggleStatus = (schedule) => {
        router.post(route('transport.schedules.toggle-status', schedule.id));
    };

    const getStatusBadge = (isActive) => {
        return isActive ? (
            <Badge variant="default" className="bg-green-100 text-green-800">
                <Power className="w-3 h-3 ml-1" />
                فعال
            </Badge>
        ) : (
            <Badge variant="secondary" className="bg-gray-100 text-gray-600">
                <PowerOff className="w-3 h-3 ml-1" />
                غیرفعال
            </Badge>
        );
    };

    const getTypeBadge = (type) => {
        const configs = {
            daily: { label: 'روزانه', className: 'bg-blue-100 text-blue-800' },
            weekly: { label: 'هفتگی', className: 'bg-purple-100 text-purple-800' },
            custom: { label: 'سفارشی', className: 'bg-orange-100 text-orange-800' }
        };

        const config = configs[type] || { label: type, className: 'bg-gray-100 text-gray-800' };

        return (
            <Badge variant="outline" className={config.className}>
                {config.label}
            </Badge>
        );
    };

    const formatTime = (timeString) => {
        return timeString;
    };

    const formatPrice = (price) => {
        return new Intl.NumberFormat('fa-IR').format(price) + ' افغانی';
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
                            <p className="text-gray-600">مدیریت برنامه‌های تکرارشونده سفرها</p>
                        </div>
                    </div>
                    <Link href={route('transport.schedules.create')}>
                        <Button>
                            <Plus className="w-4 h-4 ml-2" />
                            ایجاد برنامه جدید
                        </Button>
                    </Link>
                </div>

                {/* Filters */}
                <Card>
                    <CardContent className="p-6">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="relative">
                                <Search className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                                <Input
                                    placeholder="جستجو در برنامه‌ها..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pr-10"
                                />
                            </div>

                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger>
                                    <SelectValue placeholder="وضعیت" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">همه وضعیت‌ها</SelectItem>
                                    <SelectItem value="active">فعال</SelectItem>
                                    <SelectItem value="inactive">غیرفعال</SelectItem>
                                </SelectContent>
                            </Select>

                            <Select value={typeFilter} onValueChange={setTypeFilter}>
                                <SelectTrigger>
                                    <SelectValue placeholder="نوع تکرار" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">همه انواع</SelectItem>
                                    <SelectItem value="daily">روزانه</SelectItem>
                                    <SelectItem value="weekly">هفتگی</SelectItem>
                                    <SelectItem value="custom">سفارشی</SelectItem>
                                </SelectContent>
                            </Select>

                            <Button variant="outline" onClick={() => {
                                setSearchTerm('');
                                setStatusFilter('all');
                                setTypeFilter('all');
                            }}>
                                <Filter className="w-4 h-4 ml-2" />
                                پاک کردن فیلترها
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Schedules List */}
                {filteredSchedules.length > 0 ? (
                    <div className="grid gap-6">
                        {filteredSchedules.map((schedule) => (
                            <Card key={schedule.id} className="hover:shadow-md transition-shadow">
                                <CardContent className="p-6">
                                    <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                            <div className="flex items-center space-x-3 mb-3">
                                                <div className="flex items-center space-x-2">
                                                    <Route className="w-5 h-5 text-blue-600" />
                                                    <span className="font-semibold text-lg">
                                                        {schedule.route.origin_city.name} ← {schedule.route.destination_city.name}
                                                    </span>
                                                </div>
                                                {getStatusBadge(schedule.is_active)}
                                                {getTypeBadge(schedule.recurrence_type)}
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                                <div className="flex items-center space-x-2 text-gray-600">
                                                    <Bus className="w-4 h-4" />
                                                    <span>{schedule.vehicle_type.name}</span>
                                                </div>

                                                <div className="flex items-center space-x-2 text-gray-600">
                                                    <Clock className="w-4 h-4" />
                                                    <span>{formatTime(schedule.departure_time)}</span>
                                                    {schedule.arrival_estimated_time && (
                                                        <span> - {formatTime(schedule.arrival_estimated_time)}</span>
                                                    )}
                                                </div>

                                                <div className="flex items-center space-x-2 text-gray-600">
                                                    <Calendar className="w-4 h-4" />
                                                    <span>{schedule.days_of_week_names}</span>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center space-x-4 text-sm text-gray-500">
                                                    <span>قیمت پایه: {formatPrice(schedule.base_price)}</span>
                                                    {schedule.commission_percent > 0 && (
                                                        <span>کمیسیون: {schedule.commission_percent}%</span>
                                                    )}
                                                </div>

                                                <div className="flex items-center space-x-2">
                                                    <Link href={route('transport.schedules.show', schedule.id)}>
                                                        <Button variant="outline" size="sm">
                                                            <Eye className="w-4 h-4 ml-1" />
                                                            مشاهده
                                                        </Button>
                                                    </Link>

                                                    <Link href={route('transport.schedules.edit', schedule.id)}>
                                                        <Button variant="outline" size="sm">
                                                            <Edit className="w-4 h-4 ml-1" />
                                                            ویرایش
                                                        </Button>
                                                    </Link>

                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleToggleStatus(schedule)}
                                                    >
                                                        {schedule.is_active ? (
                                                            <PowerOff className="w-4 h-4 ml-1" />
                                                        ) : (
                                                            <Power className="w-4 h-4 ml-1" />
                                                        )}
                                                        {schedule.is_active ? 'غیرفعال' : 'فعال'}
                                                    </Button>

                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleDelete(schedule)}
                                                        className="text-red-600 hover:text-red-700"
                                                    >
                                                        <Trash2 className="w-4 h-4 ml-1" />
                                                        حذف
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <Card>
                        <CardContent className="p-12 text-center">
                            <Settings className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                هیچ برنامه‌ای یافت نشد
                            </h3>
                            <p className="text-gray-600 mb-6">
                                برای شروع، یک برنامه سفر جدید ایجاد کنید
                            </p>
                            <Link href={route('transport.schedules.create')}>
                                <Button>
                                    <Plus className="w-4 h-4 ml-2" />
                                    ایجاد برنامه جدید
                                </Button>
                            </Link>
                        </CardContent>
                    </Card>
                )}
            </div>
        </TransportOperatorLayout>
    );
}

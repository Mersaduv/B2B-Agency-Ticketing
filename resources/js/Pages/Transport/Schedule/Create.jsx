import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import BackButton from '@/Components/BackButton';
import JalaliDateInput from '@/Components/JalaliDateInput';
import {
    Route,
    Bus,
    User,
    Calendar,
    Clock,
    DollarSign,
    Save,
    ArrowLeft,
    AlertCircle
} from 'lucide-react';

import { asList } from '@/Utils/pageList';

export default function CreateSchedule({ routes: routesProp, vehicles: vehiclesProp, drivers: driversProp }) {
    const routes = asList(routesProp);
    const vehicles = asList(vehiclesProp);
    const drivers = asList(driversProp);
    const { data, setData, post, processing, errors } = useForm({
        route_id: '',
        vehicle_id: '',
        driver_id: '',
        departure_date: '',
        departure_time: '',
        arrival_time: '',
        base_fare: '',
        status: 'draft',
        notes: ''
    });

    const [selectedRoute, setSelectedRoute] = useState(null);
    const [selectedVehicle, setSelectedVehicle] = useState(null);
    const [selectedDriver, setSelectedDriver] = useState(null);

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('transport.schedule.store'));
    };

    const handleRouteChange = (routeId) => {
        setData('route_id', routeId);
        const route = routes.find(r => r.id == routeId);
        setSelectedRoute(route);
    };

    const handleVehicleChange = (vehicleId) => {
        setData('vehicle_id', vehicleId);
        const vehicle = vehicles.find(v => v.id == vehicleId);
        setSelectedVehicle(vehicle);
    };

    const handleDriverChange = (driverId) => {
        setData('driver_id', driverId);
        const driver = drivers.find(d => d.id == driverId);
        setSelectedDriver(driver);
    };

    return (
        <TransportOperatorLayout title="ایجاد سفر جدید">
            <Head title="ایجاد سفر جدید" />

            <div className="max-w-4xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center space-x-4">
                    <BackButton />
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">ایجاد سفر جدید</h1>
                        <p className="text-gray-600">اطلاعات سفر جدید را وارد کنید</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Route Selection */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Route className="w-5 h-5 ml-2" />
                                انتخاب مسیر
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="route_id">مسیر *</Label>
                                <Select value={data.route_id} onValueChange={handleRouteChange}>
                                    <SelectTrigger className={errors.route_id ? 'border-red-500' : ''}>
                                        <SelectValue placeholder="مسیر را انتخاب کنید" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {routes.map((route) => (
                                            <SelectItem key={route.id} value={route.id.toString()}>
                                                {route.origin} ← {route.destination}
                                                {route.distance_km && ` (${route.distance_km} کیلومتر)`}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {errors.route_id && (
                                    <p className="text-sm text-red-600">{errors.route_id}</p>
                                )}
                            </div>

                            {selectedRoute && (
                                <div className="p-4 bg-blue-50 rounded-lg">
                                    <div className="flex items-center space-x-4">
                                        <div>
                                            <p className="font-medium text-blue-900">
                                                {selectedRoute.origin} ← {selectedRoute.destination}
                                            </p>
                                            <p className="text-sm text-blue-700">
                                                {selectedRoute.distance_km && `${selectedRoute.distance_km} کیلومتر`}
                                                {selectedRoute.duration_minutes && ` - ${selectedRoute.duration_minutes} دقیقه`}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Vehicle and Driver */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <Bus className="w-5 h-5 ml-2" />
                                    وسیله نقلیه
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="vehicle_id">وسیله نقلیه *</Label>
                                    <Select value={data.vehicle_id} onValueChange={handleVehicleChange}>
                                        <SelectTrigger className={errors.vehicle_id ? 'border-red-500' : ''}>
                                            <SelectValue placeholder="وسیله نقلیه را انتخاب کنید" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {vehicles.map((vehicle) => (
                                                <SelectItem key={vehicle.id} value={vehicle.id.toString()}>
                                                    {vehicle.name || vehicle.bus_type} - {vehicle.bus_number || vehicle.plate_number}
                                                    {vehicle.capacity && ` (${vehicle.capacity} صندلی)`}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {errors.vehicle_id && (
                                        <p className="text-sm text-red-600">{errors.vehicle_id}</p>
                                    )}
                                </div>

                                {selectedVehicle && (
                                    <div className="p-3 bg-green-50 rounded-lg">
                                        <p className="font-medium text-green-900">{selectedVehicle.name}</p>
                                        <p className="text-sm text-green-700">
                                            {selectedVehicle.bus_number || selectedVehicle.plate_number} - {selectedVehicle.capacity || selectedVehicle.seat_capacity} صندلی
                                        </p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center">
                                    <User className="w-5 h-5 ml-2" />
                                    راننده
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="driver_id">راننده</Label>
                                    <Select value={data.driver_id} onValueChange={handleDriverChange}>
                                        <SelectTrigger>
                                            <SelectValue placeholder="راننده را انتخاب کنید (اختیاری)" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="">بدون راننده</SelectItem>
                                            {drivers.map((driver) => (
                                                <SelectItem key={driver.id} value={driver.id.toString()}>
                                                    {driver.name} - {driver.license_number}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {selectedDriver && (
                                    <div className="p-3 bg-purple-50 rounded-lg">
                                        <p className="font-medium text-purple-900">{selectedDriver.name}</p>
                                        <p className="text-sm text-purple-700">
                                            {selectedDriver.license_number}
                                        </p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Schedule */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Calendar className="w-5 h-5 ml-2" />
                                زمان‌بندی
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="departure_date">تاریخ حرکت *</Label>
                                    <JalaliDateInput
                                        id="departure_date"
                                        value={data.departure_date}
                                        onChange={(v) => setData('departure_date', v)}
                                        minDate={new Date().toISOString().split('T')[0]}
                                        placeholder="تاریخ حرکت"
                                        inputClass={`w-full h-10 rounded-lg border px-3 text-sm ${errors.departure_date ? 'border-red-500' : 'border-gray-300'}`}
                                    />
                                    {errors.departure_date && (
                                        <p className="text-sm text-red-600">{errors.departure_date}</p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="departure_time">ساعت حرکت *</Label>
                                    <Input
                                        id="departure_time"
                                        type="time"
                                        value={data.departure_time}
                                        onChange={(e) => setData('departure_time', e.target.value)}
                                        className={errors.departure_time ? 'border-red-500' : ''}
                                    />
                                    {errors.departure_time && (
                                        <p className="text-sm text-red-600">{errors.departure_time}</p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="arrival_time">ساعت رسیدن</Label>
                                    <Input
                                        id="arrival_time"
                                        type="time"
                                        value={data.arrival_time}
                                        onChange={(e) => setData('arrival_time', e.target.value)}
                                        className={errors.arrival_time ? 'border-red-500' : ''}
                                    />
                                    {errors.arrival_time && (
                                        <p className="text-sm text-red-600">{errors.arrival_time}</p>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Pricing */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <DollarSign className="w-5 h-5 ml-2" />
                                قیمت‌گذاری
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="base_fare">قیمت پایه (افغانی) *</Label>
                                <Input
                                    id="base_fare"
                                    type="number"
                                    value={data.base_fare}
                                    onChange={(e) => setData('base_fare', e.target.value)}
                                    placeholder="قیمت پایه بلیت"
                                    min="0"
                                    step="1"
                                    className={errors.base_fare ? 'border-red-500' : ''}
                                />
                                {errors.base_fare && (
                                    <p className="text-sm text-red-600">{errors.base_fare}</p>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Status and Notes */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Clock className="w-5 h-5 ml-2" />
                                وضعیت و توضیحات
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label htmlFor="status">وضعیت</Label>
                                <Select value={data.status} onValueChange={(value) => setData('status', value)}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="draft">پیش‌نویس</SelectItem>
                                        <SelectItem value="published">منتشر شده</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="notes">توضیحات</Label>
                                <Textarea
                                    id="notes"
                                    value={data.notes}
                                    onChange={(e) => setData('notes', e.target.value)}
                                    placeholder="توضیحات اضافی درباره سفر..."
                                    rows={3}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Actions */}
                    <div className="flex items-center justify-between pt-6 border-t">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => window.history.back()}
                            className="flex items-center"
                        >
                            <ArrowLeft className="w-4 h-4 ml-2" />
                            بازگشت
                        </Button>

                        <div className="flex items-center space-x-3">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setData('status', 'draft');
                                    post(route('transport.schedule.store'));
                                }}
                                disabled={processing}
                            >
                                ذخیره به عنوان پیش‌نویس
                            </Button>

                            <Button
                                type="submit"
                                disabled={processing}
                                className="flex items-center"
                            >
                                <Save className="w-4 h-4 ml-2" />
                                {processing ? 'در حال ذخیره...' : 'ایجاد سفر'}
                            </Button>
                        </div>
                    </div>
                </form>
            </div>
        </TransportOperatorLayout>
    );
}

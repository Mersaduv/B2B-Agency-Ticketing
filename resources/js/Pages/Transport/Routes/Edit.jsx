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
import {
    MapPin,
    Clock,
    Route,
    Save,
    ArrowLeft
} from 'lucide-react';

export default function EditRoute({ route, cities = [] }) {
    const { data, setData, put, processing, errors } = useForm({
        origin_city_id: route.origin_city_id?.toString() || '',
        destination_city_id: route.destination_city_id?.toString() || '',
        distance_km: route.distance_km?.toString() || '',
        estimated_duration_hours: route.estimated_duration_hours?.toString() || '',
        is_active: route.is_active ?? true,
        description: route.description || ''
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        put(route('transport.routes.update', route.id));
    };

    return (
        <TransportOperatorLayout title="ویرایش مسیر">
            <Head title="ویرایش مسیر" />

            <div className="max-w-4xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center space-x-4">
                    <BackButton />
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">ویرایش مسیر</h1>
                        <p className="text-gray-600">اطلاعات مسیر را ویرایش کنید</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Basic Information */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Route className="w-5 h-5 ml-2" />
                                اطلاعات پایه
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-2">
                                            <Label htmlFor="origin_city_id" className="text-sm font-medium text-gray-700 flex items-center">
                                                <MapPin className="w-4 h-4 ml-2 text-blue-500" />
                                                شهر مبدا *
                                            </Label>
                                            <div className="relative">
                                                <Select
                                                    value={data.origin_city_id}
                                                    onValueChange={(value) => setData('origin_city_id', value)}
                                                    className={`w-full pr-4 pl-12 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 ${errors.origin_city_id ? 'border-red-500' : 'border-gray-300'}`}
                                                >
                                                    <SelectValue placeholder="انتخاب شهر مبدا" />
                                                    {cities.map((city) => (
                                                        <SelectItem key={city.id} value={city.id.toString()}>
                                                            {city.name} - {city.province}
                                                        </SelectItem>
                                                    ))}
                                                </Select>
                                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                    <MapPin className="h-4 w-4 text-gray-400" />
                                                </div>
                                            </div>
                                            {errors.origin_city_id && (
                                                <p className="text-sm text-red-600 flex items-center">
                                                    <span className="w-1 h-1 bg-red-500 rounded-full ml-2"></span>
                                                    {errors.origin_city_id}
                                                </p>
                                            )}
                                        </div>

                                <div className="space-y-2">
                                    <Label htmlFor="destination_city_id" className="text-sm font-medium text-gray-700 flex items-center">
                                        <MapPin className="w-4 h-4 ml-2 text-green-500" />
                                        شهر مقصد *
                                    </Label>
                                    <div className="relative">
                                        <Select
                                            value={data.destination_city_id}
                                            onValueChange={(value) => setData('destination_city_id', value)}
                                            className={`w-full pr-4 pl-12 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 ${errors.destination_city_id ? 'border-red-500' : 'border-gray-300'}`}
                                        >
                                            <SelectValue placeholder="انتخاب شهر مقصد" />
                                            {cities.map((city) => (
                                                <SelectItem key={city.id} value={city.id.toString()}>
                                                    {city.name} - {city.province}
                                                </SelectItem>
                                            ))}
                                        </Select>
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <MapPin className="h-4 w-4 text-gray-400" />
                                        </div>
                                    </div>
                                    {errors.destination_city_id && (
                                        <p className="text-sm text-red-600 flex items-center">
                                            <span className="w-1 h-1 bg-red-500 rounded-full ml-2"></span>
                                            {errors.destination_city_id}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="description">توضیحات</Label>
                                <Textarea
                                    id="description"
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="توضیحات اضافی درباره مسیر..."
                                    rows={3}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Distance and Duration */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <MapPin className="w-5 h-5 ml-2" />
                                فاصله و زمان
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="distance_km" className="text-sm font-medium text-gray-700 flex items-center">
                                        <Route className="w-4 h-4 ml-2 text-purple-500" />
                                        فاصله (کیلومتر) *
                                    </Label>
                                    <div className="relative">
                                        <Input
                                            id="distance_km"
                                            type="number"
                                            value={data.distance_km}
                                            onChange={(e) => setData('distance_km', e.target.value)}
                                            placeholder="فاصله به کیلومتر"
                                            min="1"
                                            required
                                            className={`w-full pr-4 pl-12 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 ${errors.distance_km ? 'border-red-500' : 'border-gray-300'}`}
                                        />
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Route className="h-4 w-4 text-gray-400" />
                                        </div>
                                    </div>
                                    {errors.distance_km && (
                                        <p className="text-sm text-red-600 flex items-center">
                                            <span className="w-1 h-1 bg-red-500 rounded-full ml-2"></span>
                                            {errors.distance_km}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="estimated_duration_hours" className="text-sm font-medium text-gray-700 flex items-center">
                                        <Clock className="w-4 h-4 ml-2 text-orange-500" />
                                        مدت زمان (ساعت) *
                                    </Label>
                                    <div className="relative">
                                        <Input
                                            id="estimated_duration_hours"
                                            type="number"
                                            step="0.5"
                                            value={data.estimated_duration_hours}
                                            onChange={(e) => setData('estimated_duration_hours', e.target.value)}
                                            placeholder="مدت زمان سفر به ساعت (مثال: 1.5)"
                                            min="0.5"
                                            required
                                            className={`w-full pr-4 pl-12 py-3 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 ${errors.estimated_duration_hours ? 'border-red-500' : 'border-gray-300'}`}
                                        />
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                            <Clock className="h-4 w-4 text-gray-400" />
                                        </div>
                                    </div>
                                    {errors.estimated_duration_hours && (
                                        <p className="text-sm text-red-600 flex items-center">
                                            <span className="w-1 h-1 bg-red-500 rounded-full ml-2"></span>
                                            {errors.estimated_duration_hours}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Status */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Clock className="w-5 h-5 ml-2" />
                                وضعیت
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center space-x-2">
                                <input
                                    type="checkbox"
                                    id="is_active"
                                    checked={data.is_active}
                                    onChange={(e) => setData('is_active', e.target.checked)}
                                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                                />
                                <Label htmlFor="is_active">مسیر فعال</Label>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Submit Button */}
                    <div className="flex items-center justify-end space-x-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => window.history.back()}
                        >
                            <ArrowLeft className="w-4 h-4 ml-2" />
                            انصراف
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="bg-blue-600 hover:bg-blue-700"
                        >
                            <Save className="w-4 h-4 ml-2" />
                            {processing ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                        </Button>
                    </div>
                </form>
            </div>
        </TransportOperatorLayout>
    );
}

import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import CityAutocomplete from '@/Components/CityAutocomplete';
import BackButton from '@/Components/BackButton';
import { MapPin, Clock, Route, Save, ArrowLeft } from 'lucide-react';

export default function EditRoute({ routeData, cities = [] }) {
    const { data, setData, put, processing, errors } = useForm({
        origin_city_id: routeData.origin_city_id?.toString() || '',
        destination_city_id: routeData.destination_city_id?.toString() || '',
        distance_km: routeData.distance_km?.toString() || '',
        estimated_duration_hours: routeData.estimated_duration_hours?.toString() || '',
        is_active: routeData.is_active ?? true,
        description: routeData.description || '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        put(route('transport.routes.update', routeData.id));
    };

    return (
        <TransportOperatorLayout title="ویرایش مسیر">
            <Head title="ویرایش مسیر" />

            <div className="max-w-4xl mx-auto space-y-6">
                <div className="flex items-center space-x-4">
                    <BackButton href={route('transport.routes.index')} />
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">ویرایش مسیر</h1>
                        <p className="text-gray-600">اطلاعات مسیر را ویرایش کنید</p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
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
                                    <Label className="text-sm font-medium text-gray-700 flex items-center">
                                        <MapPin className="w-4 h-4 ml-2 text-blue-500" />
                                        شهر مبدا *
                                    </Label>
                                    <CityAutocomplete
                                        cities={cities}
                                        value={data.origin_city_id}
                                        onChange={(id) => setData('origin_city_id', id)}
                                        placeholder="جستجو شهر مبدا..."
                                        error={errors.origin_city_id}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-sm font-medium text-gray-700 flex items-center">
                                        <MapPin className="w-4 h-4 ml-2 text-green-500" />
                                        شهر مقصد *
                                    </Label>
                                    <CityAutocomplete
                                        cities={cities}
                                        value={data.destination_city_id}
                                        onChange={(id) => setData('destination_city_id', id)}
                                        placeholder="جستجو شهر مقصد..."
                                        error={errors.destination_city_id}
                                    />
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
                                    <Label htmlFor="distance_km">فاصله (کیلومتر) *</Label>
                                    <Input
                                        id="distance_km"
                                        type="number"
                                        value={data.distance_km}
                                        onChange={(e) => setData('distance_km', e.target.value)}
                                        min="1"
                                        required
                                    />
                                    {errors.distance_km && <p className="text-sm text-red-600">{errors.distance_km}</p>}
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="estimated_duration_hours">مدت زمان (ساعت) *</Label>
                                    <Input
                                        id="estimated_duration_hours"
                                        type="number"
                                        step="0.5"
                                        value={data.estimated_duration_hours}
                                        onChange={(e) => setData('estimated_duration_hours', e.target.value)}
                                        min="0.5"
                                        required
                                    />
                                    {errors.estimated_duration_hours && (
                                        <p className="text-sm text-red-600">{errors.estimated_duration_hours}</p>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>وضعیت</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <label className="flex items-center">
                                <input
                                    type="checkbox"
                                    checked={data.is_active}
                                    onChange={(e) => setData('is_active', e.target.checked)}
                                    className="ml-2 rounded border-gray-300"
                                />
                                <span>مسیر فعال</span>
                            </label>
                        </CardContent>
                    </Card>

                    <div className="flex items-center justify-end space-x-4">
                        <Button type="button" variant="outline" onClick={() => window.history.back()}>
                            <ArrowLeft className="w-4 h-4 ml-2" />
                            انصراف
                        </Button>
                        <Button type="submit" disabled={processing}>
                            <Save className="w-4 h-4 ml-2" />
                            {processing ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                        </Button>
                    </div>
                </form>
            </div>
        </TransportOperatorLayout>
    );
}

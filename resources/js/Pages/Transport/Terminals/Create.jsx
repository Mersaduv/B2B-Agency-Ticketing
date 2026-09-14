import React from "react";
import { Head, useForm } from "@inertiajs/react";
import TransportOperatorLayout from "@/Layouts/TransportOperatorLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/Components/ui/card";
import { Button } from "@/Components/ui/button";
import { Input } from "@/Components/ui/input";
import { Label } from "@/Components/ui/label";
import { Textarea } from "@/Components/ui/textarea";
import CityAutocomplete from "@/Components/CityAutocomplete";
import BackButton from "@/Components/BackButton";
import { Building2, MapPin, Phone, Save, Wifi } from "lucide-react";

export default function CreateTerminal({ cities = [], facilityOptions = [] }) {
    const { data, setData, post, processing, errors } = useForm({
        city_id: "",
        name: "",
        name_en: "",
        address: "",
        contact_number: "",
        contact_email: "",
        latitude: "",
        longitude: "",
        facilities: ["parking", "waiting_area", "ticket_office", "security", "restroom"],
        is_active: true,
    });

    const toggleFacility = (key) => {
        const current = data.facilities || [];
        if (current.includes(key)) {
            setData(
                "facilities",
                current.filter((item) => item !== key)
            );
        } else {
            setData("facilities", [...current, key]);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route("transport.terminals.store"));
    };

    return (
        <TransportOperatorLayout title="ایجاد ترمینال">
            <Head title="ایجاد ترمینال" />

            <div className="max-w-4xl mx-auto space-y-6">
                <div className="flex items-center space-x-4 space-x-reverse">
                    <BackButton href={route("transport.terminals.index")} />
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">ایجاد ترمینال جدید</h1>
                        <p className="text-gray-600">
                            ترمینال‌ها در فرم ایجاد سفر به‌عنوان مبدا و مقصد قابل انتخاب هستند
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Building2 className="w-5 h-5 ml-2" />
                                اطلاعات پایه
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label className="flex items-center">
                                    <MapPin className="w-4 h-4 ml-2 text-blue-500" />
                                    شهر *
                                </Label>
                                <CityAutocomplete
                                    cities={cities}
                                    value={data.city_id}
                                    onChange={(id) => setData("city_id", id)}
                                    placeholder="جستجو و انتخاب شهر..."
                                    error={errors.city_id}
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="name">نام ترمینال *</Label>
                                    <Input
                                        id="name"
                                        value={data.name}
                                        onChange={(e) => setData("name", e.target.value)}
                                        placeholder="مثلاً ترمینال مرکزی کابل"
                                    />
                                    {errors.name && (
                                        <p className="text-sm text-red-600">{errors.name}</p>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="name_en">نام انگلیسی</Label>
                                    <Input
                                        id="name_en"
                                        value={data.name_en}
                                        onChange={(e) => setData("name_en", e.target.value)}
                                        placeholder="Kabul Central Terminal"
                                        dir="ltr"
                                        className="text-left"
                                    />
                                    {errors.name_en && (
                                        <p className="text-sm text-red-600">{errors.name_en}</p>
                                    )}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="address">آدرس</Label>
                                <Textarea
                                    id="address"
                                    value={data.address}
                                    onChange={(e) => setData("address", e.target.value)}
                                    placeholder="آدرس دقیق ترمینال..."
                                    rows={3}
                                />
                                {errors.address && (
                                    <p className="text-sm text-red-600">{errors.address}</p>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Phone className="w-5 h-5 ml-2" />
                                تماس و موقعیت
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="contact_number">شماره تماس</Label>
                                    <Input
                                        id="contact_number"
                                        value={data.contact_number}
                                        onChange={(e) => setData("contact_number", e.target.value)}
                                        placeholder="0700123456"
                                        dir="ltr"
                                        className="text-left"
                                    />
                                    {errors.contact_number && (
                                        <p className="text-sm text-red-600">{errors.contact_number}</p>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="contact_email">ایمیل</Label>
                                    <Input
                                        id="contact_email"
                                        type="email"
                                        value={data.contact_email}
                                        onChange={(e) => setData("contact_email", e.target.value)}
                                        placeholder="terminal@example.com"
                                        dir="ltr"
                                        className="text-left"
                                    />
                                    {errors.contact_email && (
                                        <p className="text-sm text-red-600">{errors.contact_email}</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="latitude">عرض جغرافیایی</Label>
                                    <Input
                                        id="latitude"
                                        type="number"
                                        step="any"
                                        value={data.latitude}
                                        onChange={(e) => setData("latitude", e.target.value)}
                                        placeholder="34.5553"
                                        dir="ltr"
                                        className="text-left"
                                    />
                                    {errors.latitude && (
                                        <p className="text-sm text-red-600">{errors.latitude}</p>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="longitude">طول جغرافیایی</Label>
                                    <Input
                                        id="longitude"
                                        type="number"
                                        step="any"
                                        value={data.longitude}
                                        onChange={(e) => setData("longitude", e.target.value)}
                                        placeholder="69.2075"
                                        dir="ltr"
                                        className="text-left"
                                    />
                                    {errors.longitude && (
                                        <p className="text-sm text-red-600">{errors.longitude}</p>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center">
                                <Wifi className="w-5 h-5 ml-2" />
                                امکانات و وضعیت
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                {facilityOptions.map((option) => {
                                    const checked = (data.facilities || []).includes(option.key);
                                    return (
                                        <label
                                            key={option.key}
                                            className={`flex items-center gap-2 p-3 rounded-xl border cursor-pointer transition-colors ${
                                                checked
                                                    ? "border-blue-400 bg-blue-50"
                                                    : "border-gray-200 hover:border-gray-300"
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => toggleFacility(option.key)}
                                                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="text-sm text-gray-800">{option.label}</span>
                                        </label>
                                    );
                                })}
                            </div>

                            <label className="flex items-center gap-3 p-4 rounded-xl border border-gray-200 bg-gray-50 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={!!data.is_active}
                                    onChange={(e) => setData("is_active", e.target.checked)}
                                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                                <div>
                                    <div className="font-medium text-gray-900">ترمینال فعال</div>
                                    <div className="text-sm text-gray-500">
                                        فقط ترمینال‌های فعال در فرم ایجاد سفر نمایش داده می‌شوند
                                    </div>
                                </div>
                            </label>
                        </CardContent>
                    </Card>

                    <div className="flex justify-end gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => window.history.back()}
                        >
                            انصراف
                        </Button>
                        <Button
                            type="submit"
                            disabled={processing}
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                            <Save className="w-4 h-4 ml-2" />
                            {processing ? "در حال ذخیره..." : "ذخیره ترمینال"}
                        </Button>
                    </div>
                </form>
            </div>
        </TransportOperatorLayout>
    );
}

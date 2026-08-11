import React, { useState, useEffect } from 'react';
import { Head, router } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import { formatDate as formatDateUtil } from '@/Utils/formatters';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { Badge } from '@/Components/ui/badge';
import {
    Search,
    MapPin,
    Clock,
    Users,
    DollarSign,
    Wifi,
    Power,
    Accessibility,
    ArrowRight,
    Filter,
    Calendar,
    Bus,
    Star,
    Shield,
    Coffee,
    Car,
    Plane,
    Train,
    Zap,
    Heart,
    Snowflake,
    Sun,
    Moon
} from 'lucide-react';

export default function SearchTrips({ routes = [], companies = [] }) {
    const [searchForm, setSearchForm] = useState({
        origin: '',
        destination: '',
        departure_date: '',
        passengers: 1,
        trip_type: '',
        bus_type: '',
        min_price: 0,
        max_price: 200000,
        amenities: [],
        company: ''
    });

    const [trips, setTrips] = useState([]);
    const [loading, setLoading] = useState(false);
    const [activatingTripId, setActivatingTripId] = useState(null);
    const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

    // Static data for dropdowns
    const tripTypes = [
        { value: 'regular', label: 'عادی', icon: Bus },
        { value: 'one_way', label: 'یک طرفه', icon: ArrowRight },
        { value: 'round_trip', label: 'رفت و برگشت', icon: ArrowRight },
        { value: 'charter', label: 'چارتر', icon: Car }
    ];

    const busTypes = [
        { value: 'Regular', label: 'عادی', icon: Bus, color: 'bg-gray-100 text-gray-800' },
        { value: 'VIP', label: 'وی آی پی', icon: Star, color: 'bg-yellow-100 text-yellow-800' },
        { value: 'Semi-VIP', label: 'نیمه وی آی پی', icon: Star, color: 'bg-blue-100 text-blue-800' }
    ];

    const amenities = [
        { value: 'wifi', label: 'وای‌فای', icon: Wifi, color: 'bg-blue-100 text-blue-800' },
        { value: 'power', label: 'پریز برق', icon: Power, color: 'bg-green-100 text-green-800' },
        { value: 'accessible', label: 'دسترسی آسان', icon: Accessibility, color: 'bg-purple-100 text-purple-800' },
        { value: 'ac', label: 'تهویه مطبوع', icon: Snowflake, color: 'bg-cyan-100 text-cyan-800' },
        { value: 'coffee', label: 'سرویس قهوه', icon: Coffee, color: 'bg-orange-100 text-orange-800' },
        { value: 'security', label: 'امنیت بالا', icon: Shield, color: 'bg-red-100 text-red-800' }
    ];

    const handleSearch = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const response = await fetch('/agency/bookings/search-trips', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify(searchForm),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            if (data.success) {
                setTrips(data.data);
            } else {
                console.error('API returned error:', data);
            }
        } catch (error) {
            console.error('Error searching trips:', error);
            // Show user-friendly error message
            alert('خطا در جستجوی سفرها. لطفاً دوباره تلاش کنید.');
        } finally {
            setLoading(false);
        }
    };

    const handleTripSelect = async (trip) => {
        if (!trip) return;

        if (trip.is_virtual) {
            const activationKey = trip.virtual_id || `${trip.schedule_id}-${trip.departure_date}`;
            setActivatingTripId(activationKey);

            try {
                const response = await fetch('/agency/bookings/materialize-trip', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json',
                    },
                    body: JSON.stringify({
                        schedule_id: trip.schedule_id,
                        departure_date: trip.departure_date,
                    }),
                });

                const data = await response.json();

                if (response.ok && data.success) {
                    router.get(`/agency/bookings/create?trip_id=${data.data.trip_id}`);
                } else {
                    throw new Error(data.message || 'خطا در فعال‌سازی سفر');
                }
            } catch (error) {
                console.error('Error materializing trip:', error);
                alert('خطا در آماده‌سازی سفر. لطفاً مجدداً تلاش کنید.');
            } finally {
                setActivatingTripId(null);
            }

            return;
        }

        router.get(`/agency/bookings/create?trip_id=${trip.id}`);
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('fa-IR', {
            style: 'currency',
            currency: 'AFN',
            minimumFractionDigits: 0,
        }).format(amount);
    };

    const formatTime = (time) => {
        if (!time) return '-';

        return new Date(`2000-01-01T${time}`).toLocaleTimeString('fa-IR', {
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const formatDate = (date) => {
        return formatDateUtil(date);
    };

    const getOccupancyColor = (percentage) => {
        if (percentage < 50) return 'text-green-600 bg-green-50';
        if (percentage < 80) return 'text-yellow-600 bg-yellow-50';
        return 'text-red-600 bg-red-50';
    };

    const toggleAmenity = (amenity) => {
        setSearchForm(prev => ({
            ...prev,
            amenities: prev.amenities.includes(amenity)
                ? prev.amenities.filter(a => a !== amenity)
                : [...prev.amenities, amenity]
        }));
    };

    return (
        <AgencyLayout>
            <Head title="جستجوی سفر" />

            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {/* Header */}
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full mb-4">
                            <Search className="w-8 h-8 text-white" />
                        </div>
                        <h1 className="text-4xl font-bold text-gray-900 mb-2">جستجوی سفر</h1>
                        <p className="text-lg text-gray-600">سفر بعدی خود را پیدا کنید و رزرو کنید</p>
                    </div>

                    {/* Search Form */}
                    <Card className="mb-8 shadow-xl border-0 bg-white/80 backdrop-blur-sm">
                        <CardHeader className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white rounded-t-lg">
                            <CardTitle className="flex items-center text-xl">
                                <Filter className="w-6 h-6 ml-3" />
                                معیارهای جستجو
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8">
                            <form onSubmit={handleSearch} className="space-y-8">
                                {/* Basic Search */}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                    <div className="space-y-3">
                                        <Label htmlFor="origin" className="text-sm font-semibold text-gray-700 flex items-center">
                                            <MapPin className="w-4 h-4 ml-2 text-blue-500" />
                                            مبدا
                                        </Label>
                                        <Select
                                            value={searchForm.origin}
                                            onValueChange={(value) => setSearchForm({...searchForm, origin: value})}
                                        >
                                            <SelectTrigger className="h-12 border-2 border-gray-200 focus:border-blue-500 rounded-xl">
                                                <SelectValue placeholder="مبدا را انتخاب کنید" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {routes.map((route, index) => (
                                                    <SelectItem key={index} value={route.origin}>
                                                        {route.origin}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-3">
                                        <Label htmlFor="destination" className="text-sm font-semibold text-gray-700 flex items-center">
                                            <MapPin className="w-4 h-4 ml-2 text-green-500" />
                                            مقصد
                                        </Label>
                                        <Select
                                            value={searchForm.destination}
                                            onValueChange={(value) => setSearchForm({...searchForm, destination: value})}
                                        >
                                            <SelectTrigger className="h-12 border-2 border-gray-200 focus:border-green-500 rounded-xl">
                                                <SelectValue placeholder="مقصد را انتخاب کنید" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {routes
                                                    .filter(route => route.origin === searchForm.origin)
                                                    .map((route, index) => (
                                                        <SelectItem key={index} value={route.destination}>
                                                            {route.destination}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-3">
                                        <Label htmlFor="departure_date" className="text-sm font-semibold text-gray-700 flex items-center">
                                            <Calendar className="w-4 h-4 ml-2 text-purple-500" />
                                            تاریخ حرکت
                                        </Label>
                                        <Input
                                            id="departure_date"
                                            type="date"
                                            value={searchForm.departure_date}
                                            onChange={(e) => setSearchForm({...searchForm, departure_date: e.target.value})}
                                            min={new Date().toISOString().split('T')[0]}
                                            className="h-12 border-2 border-gray-200 focus:border-purple-500 rounded-xl"
                                        />
                                    </div>

                                    <div className="space-y-3">
                                        <Label htmlFor="passengers" className="text-sm font-semibold text-gray-700 flex items-center">
                                            <Users className="w-4 h-4 ml-2 text-orange-500" />
                                            مسافران
                                        </Label>
                                        <Input
                                            id="passengers"
                                            type="number"
                                            min="1"
                                            max="10"
                                            value={searchForm.passengers}
                                            onChange={(e) => setSearchForm({...searchForm, passengers: parseInt(e.target.value)})}
                                            className="h-12 border-2 border-gray-200 focus:border-orange-500 rounded-xl"
                                        />
                                    </div>
                                </div>

                                {/* Advanced Filters Toggle */}
                                <div className="flex justify-center">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
                                        className="px-6 py-3 border-2 border-blue-200 text-blue-600 hover:bg-blue-50 rounded-xl"
                                    >
                                        <Filter className="w-4 h-4 ml-2" />
                                        {showAdvancedFilters ? 'مخفی کردن فیلترهای پیشرفته' : 'نمایش فیلترهای پیشرفته'}
                                    </Button>
                                </div>

                                {/* Advanced Filters */}
                                {showAdvancedFilters && (
                                    <div className="space-y-8 p-6 bg-gray-50 rounded-xl border-2 border-gray-100">
                                        <h3 className="text-lg font-semibold text-gray-800 mb-4">فیلترهای پیشرفته</h3>

                                        {/* Trip Type & Bus Type */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="space-y-3">
                                                <Label className="text-sm font-semibold text-gray-700">نوع سفر</Label>
                                                <div className="grid grid-cols-2 gap-3">
                                                    {tripTypes.map((type) => (
                                                        <button
                                                            key={type.value}
                                                            type="button"
                                                            onClick={() => setSearchForm({...searchForm, trip_type: searchForm.trip_type === type.value ? '' : type.value})}
                                                            className={`p-3 rounded-lg border-2 transition-all ${
                                                                searchForm.trip_type === type.value
                                                                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                                                                    : 'border-gray-200 hover:border-gray-300'
                                                            }`}
                                                        >
                                                            <type.icon className="w-5 h-5 mx-auto mb-1" />
                                                            <span className="text-sm font-medium">{type.label}</span>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="space-y-3">
                                                <Label className="text-sm font-semibold text-gray-700">نوع اتوبوس</Label>
                                                <div className="space-y-2">
                                                    {busTypes.map((type) => (
                                                        <button
                                                            key={type.value}
                                                            type="button"
                                                            onClick={() => setSearchForm({...searchForm, bus_type: searchForm.bus_type === type.value ? '' : type.value})}
                                                            className={`w-full p-3 rounded-lg border-2 transition-all flex items-center ${
                                                                searchForm.bus_type === type.value
                                                                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                                                                    : 'border-gray-200 hover:border-gray-300'
                                                            }`}
                                                        >
                                                            <type.icon className="w-5 h-5 ml-3" />
                                                            <span className="font-medium">{type.label}</span>
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Price Range */}
                                        <div className="space-y-4">
                                            <Label className="text-sm font-semibold text-gray-700 flex items-center">
                                                <DollarSign className="w-4 h-4 ml-2 text-green-500" />
                                                محدوده قیمت
                                            </Label>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="space-y-2">
                                                    <Label htmlFor="min_price" className="text-xs text-gray-600">حداقل قیمت</Label>
                                                    <Input
                                                        id="min_price"
                                                        type="number"
                                                        min="0"
                                                        max="200000"
                                                        step="1000"
                                                        value={searchForm.min_price}
                                                        onChange={(e) => setSearchForm({...searchForm, min_price: parseInt(e.target.value) || 0})}
                                                        className="h-10 border-2 border-gray-200 focus:border-green-500 rounded-lg"
                                                        placeholder="حداقل قیمت"
                                                    />
                                                </div>
                                                <div className="space-y-2">
                                                    <Label htmlFor="max_price" className="text-xs text-gray-600">حداکثر قیمت</Label>
                                                    <Input
                                                        id="max_price"
                                                        type="number"
                                                        min="0"
                                                        max="200000"
                                                        step="1000"
                                                        value={searchForm.max_price}
                                                        onChange={(e) => setSearchForm({...searchForm, max_price: parseInt(e.target.value) || 200000})}
                                                        className="h-10 border-2 border-gray-200 focus:border-green-500 rounded-lg"
                                                        placeholder="حداکثر قیمت"
                                                    />
                                                </div>
                                            </div>
                                            <div className="flex justify-between text-sm text-gray-600">
                                                <span>{formatCurrency(searchForm.min_price)}</span>
                                                <span>{formatCurrency(searchForm.max_price)}</span>
                                            </div>
                                        </div>

                                        {/* Amenities */}
                                        <div className="space-y-4">
                                            <Label className="text-sm font-semibold text-gray-700">امکانات</Label>
                                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                                                {amenities.map((amenity) => (
                                                    <button
                                                        key={amenity.value}
                                                        type="button"
                                                        onClick={() => toggleAmenity(amenity.value)}
                                                        className={`p-3 rounded-lg border-2 transition-all flex items-center ${
                                                            searchForm.amenities.includes(amenity.value)
                                                                ? 'border-blue-500 bg-blue-50 text-blue-700'
                                                                : 'border-gray-200 hover:border-gray-300'
                                                        }`}
                                                    >
                                                        <amenity.icon className="w-4 h-4 ml-2" />
                                                        <span className="text-sm font-medium">{amenity.label}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Company */}
                                        <div className="space-y-3">
                                            <Label className="text-sm font-semibold text-gray-700">شرکت ترانسپورتی</Label>
                                            <Select
                                                value={searchForm.company}
                                                onValueChange={(value) => setSearchForm({...searchForm, company: value})}
                                            >
                                                <SelectTrigger className="h-12 border-2 border-gray-200 focus:border-blue-500 rounded-xl">
                                                    <SelectValue placeholder="شرکت را انتخاب کنید" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {companies.map((company) => (
                                                        <SelectItem key={company.id} value={company.id.toString()}>
                                                            {company.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                )}

                                {/* Search Button */}
                                <div className="flex justify-center pt-6">
                                    <Button
                                        type="submit"
                                        disabled={loading}
                                        className="px-12 py-4 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                                    >
                                        {loading ? (
                                            <div className="flex items-center">
                                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent ml-3"></div>
                                                در حال جستجو...
                                            </div>
                                        ) : (
                                            <div className="flex items-center">
                                                <Search className="w-5 h-5 ml-3" />
                                                جستجوی سفرها
                                            </div>
                                        )}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>

                    {/* Search Results */}
                    {trips.length > 0 && (
                        <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
                            <CardHeader className="bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-t-lg">
                                <CardTitle className="flex items-center text-xl">
                                    <Bus className="w-6 h-6 ml-3" />
                                    سفرهای موجود ({trips.length})
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-8">
                                <div className="space-y-6">
                                    {trips.map((trip) => {
                                        const tripKey = trip.id ?? trip.virtual_id ?? `${trip.schedule_id}-${trip.departure_date}`;
                                        const isActivating = trip.is_virtual && activatingTripId === (trip.virtual_id || `${trip.schedule_id}-${trip.departure_date}`);
                                        const availableSeats = trip.available_seats ?? trip.total_seats ?? 0;

                                        return (
                                        <div key={tripKey} className="border-2 border-gray-100 rounded-2xl p-6 hover:shadow-lg transition-all duration-300 bg-white">
                                            <div className="flex justify-between items-start">
                                                <div className="flex-1">
                                                    <div className="flex items-center space-x-4 space-x-reverse mb-4 flex-wrap gap-2">
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <MapPin className="w-5 h-5 text-blue-500" />
                                                            <span className="font-semibold text-lg">{trip.route?.origin ?? 'نامشخص'}</span>
                                                        </div>
                                                        <ArrowRight className="w-4 h-4 text-gray-400" />
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <MapPin className="w-5 h-5 text-green-500" />
                                                            <span className="font-semibold text-lg">{trip.route?.destination ?? 'نامشخص'}</span>
                                                        </div>
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <Clock className="w-5 h-5 text-green-500" />
                                                            <span className="font-medium">{formatTime(trip.departure_time)}</span>
                                                        </div>
                                                    </div>

                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <Bus className="w-4 h-4 text-gray-500" />
                                                            <span className="text-sm text-gray-600">شرکت:</span>
                                                            <span className="font-medium">{trip.company?.name ?? 'نامشخص'}</span>
                                                        </div>
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <Star className="w-4 h-4 text-yellow-500" />
                                                            <span className="text-sm text-gray-600">نوع:</span>
                                                            <span className="font-medium">{trip.bus_type}</span>
                                                        </div>
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <Calendar className="w-4 h-4 text-purple-500" />
                                                            <span className="text-sm text-gray-600">تاریخ:</span>
                                                            <span className="font-medium">{formatDate(trip.departure_date)}</span>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center space-x-4 space-x-reverse">
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <Users className="w-4 h-4 text-gray-500" />
                                                            <span className="text-sm">
                                                                {availableSeats} صندلی خالی از {trip.total_seats ?? 'نامشخص'}
                                                            </span>
                                                        </div>
                                                        {trip.occupancy_percentage !== null && trip.occupancy_percentage !== undefined ? (
                                                            <div className={`text-sm font-medium px-3 py-1 rounded-full ${getOccupancyColor(trip.occupancy_percentage)}`}>
                                                                {Number(trip.occupancy_percentage).toFixed(1)}% اشغال
                                                            </div>
                                                        ) : (
                                                            trip.is_virtual && (
                                                                <div className="text-sm font-medium px-3 py-1 rounded-full bg-indigo-50 text-indigo-600">
                                                                    آماده رزرو روزانه
                                                                </div>
                                                            )
                                                        )}
                                                    </div>

                                                    {trip.amenities && trip.amenities.length > 0 && (
                                                        <div className="flex items-center space-x-2 space-x-reverse mt-3 flex-wrap gap-2">
                                                            {trip.amenities.map((amenity, index) => {
                                                                const amenityData = amenities.find(a => a.value === amenity);
                                                                if (!amenityData) return null;
                                                                return (
                                                                    <Badge key={index} variant="outline" className={`flex items-center space-x-1 space-x-reverse ${amenityData.color}`}>
                                                                        <amenityData.icon className="w-3 h-3" />
                                                                        <span>{amenityData.label}</span>
                                                                    </Badge>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="text-right ml-6">
                                                    <div className="text-3xl font-bold text-gray-900 mb-2">
                                                        {formatCurrency(trip.base_price)}
                                                    </div>
                                                    <Button
                                                        onClick={() => handleTripSelect(trip)}
                                                        disabled={isActivating}
                                                        className="w-full bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 disabled:opacity-70 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                                                    >
                                                        {isActivating ? 'در حال آماده‌سازی...' : 'انتخاب سفر'}
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    )})}
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {trips.length === 0 && !loading && (
                        <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
                            <CardContent className="text-center py-16">
                                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                    <Search className="w-10 h-10 text-gray-400" />
                                </div>
                                <h3 className="text-2xl font-semibold text-gray-900 mb-3">هیچ سفری یافت نشد</h3>
                                <p className="text-gray-600 mb-6">معیارهای جستجوی خود را تغییر دهید</p>
                                <Button
                                    onClick={() => setTrips([])}
                                    variant="outline"
                                    className="px-6 py-3 border-2 border-blue-200 text-blue-600 hover:bg-blue-50 rounded-xl"
                                >
                                    پاک کردن جستجو
                                </Button>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </AgencyLayout>
    );
}

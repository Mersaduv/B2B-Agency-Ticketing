import React, { useState, useEffect, useRef } from "react";
import { Head, Link, router } from "@inertiajs/react";
import TransportOperatorLayout from "@/Layouts/TransportOperatorLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/Components/ui/card";
import { Button } from "@/Components/ui/button";
import { Badge } from "@/Components/ui/badge";
import { Input } from "@/Components/ui/input";
import { Select, SelectItem, SelectValue } from "@/Components/ui/select";
import AdvancedFilter from "@/Components/AdvancedFilter";
import FilterSearchInput from "@/Components/FilterSearchInput";
import FilterSelect from "@/Components/FilterSelect";
import BackButton from "@/Components/BackButton";
import {
    Plus,
    Search,
    Filter,
    MapPin,
    Clock,
    TrendingUp,
    Eye,
    Edit,
    Trash2,
    MoreHorizontal,
    Route,
    Calendar,
    Users,
} from "lucide-react";
import {
    FaFilter,
    FaCog,
    FaBuilding,
    FaRoute,
    FaClock,
    FaSort,
} from "react-icons/fa";
import { formatDate } from "@/Utils/formatters";

export default function RoutesIndex({
    routes = [],
    cities = [],
    filters = {},
}) {
    const [search, setSearch] = useState(filters.search || "");
    const [status, setStatus] = useState(filters.status || "");
    const [originCity, setOriginCity] = useState(filters.origin_city || "");
    const [destinationCity, setDestinationCity] = useState(
        filters.destination_city || ""
    );
    const [sortBy, setSortBy] = useState(filters.sort_by || "created_at");
    const [sortOrder, setSortOrder] = useState(filters.sort_order || "desc");
    const [isLoading, setIsLoading] = useState(false);
    const isFirstRender = useRef(true);

    // Get route function from global scope
    const route = window.route;

    // Auto-apply filters with debounce
    useEffect(() => {
        // Skip first render
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timeoutId = setTimeout(() => {
            applyFilters();
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [search, status, originCity, destinationCity, sortBy, sortOrder]);

    const applyFilters = () => {
        setIsLoading(true);

        // Only include non-empty filters
        const params = {};
        if (search) params.search = search;
        if (status && status !== "") params.status = status;
        if (originCity && originCity !== "") params.origin_city = originCity;
        if (destinationCity && destinationCity !== "")
            params.destination_city = destinationCity;
        if (sortBy) params.sort_by = sortBy;
        if (sortOrder) params.sort_order = sortOrder;

        router.get(route("transport.routes.index"), params, {
            preserveState: true,
            replace: true,
            onFinish: () => setIsLoading(false),
        });
    };

    const resetFilters = () => {
        setSearch("");
        setStatus("");
        setOriginCity("");
        setDestinationCity("");
        setSortBy("created_at");
        setSortOrder("desc");
    };

    // Prepare filter options
    const statusOptions = [
        { value: "", label: "همه وضعیت‌ها" },
        { value: "active", label: "فعال" },
        { value: "inactive", label: "غیرفعال" },
    ];

    const cityOptions = cities.map((city) => ({
        value: city.id,
        label: `${city.name} - ${city.province}`,
    }));

    const sortOptions = [
        { value: "created_at", label: "تاریخ ایجاد" },
        { value: "distance_km", label: "فاصله" },
        { value: "estimated_duration_min", label: "مدت زمان" },
        { value: "trips_count", label: "تعداد سفر" },
    ];

    const sortOrderOptions = [
        { value: "asc", label: "صعودی" },
        { value: "desc", label: "نزولی" },
    ];

    const handleDelete = (routeId) => {
        if (confirm("آیا از حذف این مسیر اطمینان دارید؟")) {
            router.delete(route("transport.routes.destroy", routeId));
        }
    };

    const getStatusBadge = (isActive) => {
        return isActive ? (
            <Badge variant="default" className="bg-green-100 text-green-800">
                فعال
            </Badge>
        ) : (
            <Badge variant="secondary" className="bg-gray-100 text-gray-800">
                غیرفعال
            </Badge>
        );
    };

    return (
        <TransportOperatorLayout title="مدیریت مسیرها">
            <Head title="مدیریت مسیرها" />

            <div className="">
                {/* Header */}
                <div className="flex mb-6 px-6 py-4 items-center justify-between bg-white rounded-2xl shadow-lg border border-gray-200">
                    <div className="flex items-center space-x-4 space-x-reverse">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">
                                مدیریت مسیرها
                            </h1>
                            <p className="text-gray-600">
                                مدیریت و برنامه‌ریزی مسیرهای حمل‌ونقل
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-3 space-x-reverse">
                        <Link href={route("transport.routes.analytics")}>
                            <Button variant="outline" size="sm">
                                <TrendingUp className="w-4 h-4 ml-2" />
                                گزارشات
                            </Button>
                        </Link>
                        <Link href={route("transport.routes.create")}>
                            <Button>
                                <Plus className="w-4 h-4 ml-2" />
                                مسیر جدید
                            </Button>
                        </Link>
                    </div>
                </div>

                {/* Modern Stats Dashboard */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    {/* Total Routes */}
                    <div className="group relative bg-gradient-to-br from-blue-50 to-indigo-100 rounded-2xl border border-blue-200 hover:border-blue-300 hover:shadow-lg transition-all duration-300 overflow-hidden">
                        <div className="absolute top-0 right-0 w-20 h-20 bg-blue-200 opacity-20 rounded-full -translate-y-10 translate-x-10"></div>
                        <div className="relative p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className="p-3 bg-blue-500 rounded-xl shadow-lg">
                                    <Route className="w-6 h-6 text-white" />
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-bold text-blue-900">
                                        {routes.length}
                                    </div>
                                    <div className="text-sm text-blue-700">
                                        کل مسیرها
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center text-blue-600 text-sm">
                                <TrendingUp className="w-4 h-4 ml-1" />
                                <span>همه مسیرهای شما</span>
                            </div>
                        </div>
                    </div>

                    {/* Active Routes */}
                    <div className="group relative bg-gradient-to-br from-green-50 to-emerald-100 rounded-2xl border border-green-200 hover:border-green-300 hover:shadow-lg transition-all duration-300 overflow-hidden">
                        <div className="absolute top-0 right-0 w-20 h-20 bg-green-200 opacity-20 rounded-full -translate-y-10 translate-x-10"></div>
                        <div className="relative p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className="p-3 bg-green-500 rounded-xl shadow-lg">
                                    <Calendar className="w-6 h-6 text-white" />
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-bold text-green-900">
                                        {
                                            routes.filter((r) => r.is_active)
                                                .length
                                        }
                                    </div>
                                    <div className="text-sm text-green-700">
                                        مسیرهای فعال
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center text-green-600 text-sm">
                                <div className="w-2 h-2 bg-green-500 rounded-full ml-2 animate-pulse"></div>
                                <span>در حال استفاده</span>
                            </div>
                        </div>
                    </div>

                    {/* Total Trips */}
                    <div className="group relative bg-gradient-to-br from-purple-50 to-violet-100 rounded-2xl border border-purple-200 hover:border-purple-300 hover:shadow-lg transition-all duration-300 overflow-hidden">
                        <div className="absolute top-0 right-0 w-20 h-20 bg-purple-200 opacity-20 rounded-full -translate-y-10 translate-x-10"></div>
                        <div className="relative p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className="p-3 bg-purple-500 rounded-xl shadow-lg">
                                    <Users className="w-6 h-6 text-white" />
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-bold text-purple-900">
                                        {routes.reduce(
                                            (sum, route) =>
                                                sum + (route.trips_count || 0),
                                            0
                                        )}
                                    </div>
                                    <div className="text-sm text-purple-700">
                                        کل سفرها
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center text-purple-600 text-sm">
                                <Users className="w-4 h-4 ml-1" />
                                <span>تعداد کل سفرها</span>
                            </div>
                        </div>
                    </div>

                    {/* Average Trips */}
                    <div className="group relative bg-gradient-to-br from-orange-50 to-amber-100 rounded-2xl border border-orange-200 hover:border-orange-300 hover:shadow-lg transition-all duration-300 overflow-hidden">
                        <div className="absolute top-0 right-0 w-20 h-20 bg-orange-200 opacity-20 rounded-full -translate-y-10 translate-x-10"></div>
                        <div className="relative p-6">
                            <div className="flex items-center justify-between mb-4">
                                <div className="p-3 bg-orange-500 rounded-xl shadow-lg">
                                    <TrendingUp className="w-6 h-6 text-white" />
                                </div>
                                <div className="text-right">
                                    <div className="text-2xl font-bold text-orange-900">
                                        {routes.length > 0
                                            ? Math.round(
                                                  routes.reduce(
                                                      (sum, route) =>
                                                          sum +
                                                          (route.trips_count ||
                                                              0),
                                                      0
                                                  ) / routes.length
                                              )
                                            : 0}
                                    </div>
                                    <div className="text-sm text-orange-700">
                                        میانگین سفر
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center text-orange-600 text-sm">
                                <TrendingUp className="w-4 h-4 ml-1" />
                                <span>در هر مسیر</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Advanced Filters */}
                <AdvancedFilter
                    onReset={resetFilters}
                    resultCount={routes?.length || 0}
                >
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {/* Search Field */}
                        <FilterSearchInput
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="نام مبدا، مقصد یا توضیحات..."
                            delay={300}
                        />

                        {/* Status Filter */}
                        <FilterSelect
                            value={status}
                            onChange={(e) => setStatus(e.target.value)}
                            options={statusOptions}
                            placeholder="همه وضعیت‌ها"
                            icon={FaCog}
                            delay={400}
                        />

                        {/* Origin City Filter */}
                        <FilterSelect
                            value={originCity}
                            onChange={(e) => setOriginCity(e.target.value)}
                            options={cityOptions}
                            placeholder="همه شهرهای مبدا"
                            icon={FaRoute}
                            delay={500}
                        />

                        {/* Destination City Filter */}
                        <FilterSelect
                            value={destinationCity}
                            onChange={(e) => setDestinationCity(e.target.value)}
                            options={cityOptions}
                            placeholder="همه شهرهای مقصد"
                            icon={FaBuilding}
                            delay={600}
                        />
                    </div>

                    {/* Sort Controls */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6 pt-6 border-t border-gray-200">
                        <FilterSelect
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value)}
                            options={sortOptions}
                            placeholder="مرتب‌سازی بر اساس"
                            icon={FaSort}
                            delay={700}
                        />

                        <FilterSelect
                            value={sortOrder}
                            onChange={(e) => setSortOrder(e.target.value)}
                            options={sortOrderOptions}
                            placeholder="ترتیب"
                            icon={FaClock}
                            delay={800}
                        />
                    </div>
                </AdvancedFilter>

                {/* Routes List */}
                <div className="bg-white rounded-2xl border border-gray-200 relative overflow-hidden">
                    {isLoading && (
                        <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center z-20 backdrop-blur-sm">
                            <div className="flex items-center space-x-3 space-x-reverse">
                                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                                <span className="text-gray-600">
                                    در حال بارگذاری...
                                </span>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 p-6">
                        {routes.length > 0 ? (
                            routes.map((routeItem) => (
                                <div
                                    key={routeItem.id}
                                    className="group relative bg-white rounded-2xl border border-gray-200 hover:border-blue-300 hover:shadow-xl transition-all duration-300 overflow-hidden"
                                >
                                    {/* Header */}
                                    <div className="p-6 pb-4">
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="flex-1">
                                                {/* <div className="flex items-center mb-2">
                                                    <div className="flex items-center space-x-2 space-x-reverse">
                                                        <div className="p-2 bg-blue-100 rounded-lg">
                                                            <MapPin className="w-4 h-4 text-blue-600" />
                                                        </div>
                                                        <div className="p-2 bg-green-100 rounded-lg">
                                                            <MapPin className="w-4 h-4 text-green-600" />
                                                        </div>
                                                    </div>
                                                </div> */}

                                                <div className="flex gap-2 items-center text-gray-500 text-sm mt-1">
                                                    <h3 className="text-lg border-b border-gray-300 pb-1 font-bold text-gray-900 leading-tight">
                                                        {routeItem.origin_city
                                                            ?.name ||
                                                            routeItem.origin}
                                                    </h3>
                                                    <span className="text-xs">
                                                        به
                                                    </span>
                                                    <h3 className="text-lg border-b border-gray-300 pb-1 font-bold text-gray-900 leading-tight">
                                                        {routeItem
                                                            .destination_city
                                                            ?.name ||
                                                            routeItem.destination}
                                                    </h3>
                                                </div>
                                            </div>

                                            {/* Status Badge */}
                                            <div className="flex flex-col items-end space-y-2">
                                                <div
                                                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                                                        routeItem.is_active
                                                            ? "bg-green-100 text-green-800"
                                                            : "bg-gray-100 text-gray-800"
                                                    }`}
                                                >
                                                    {routeItem.is_active
                                                        ? "فعال"
                                                        : "غیرفعال"}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    {formatDate( new Date(
                                                        routeItem.created_at
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Route Info Cards */}
                                        <div className="grid grid-cols-2 gap-4 mb-4">
                                            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4">
                                                <div className="flex items-center mb-2">
                                                    <Route className="w-4 h-4 text-blue-600 ml-2" />
                                                    <span className="text-xs font-medium text-blue-800">
                                                        فاصله
                                                    </span>
                                                </div>
                                                <div className="text-lg font-bold text-blue-900">
                                                    {routeItem.distance_km
                                                        ? `${routeItem.distance_km} کیلومتر`
                                                        : "نامشخص"}
                                                </div>
                                            </div>

                                            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-4">
                                                <div className="flex items-center mb-2">
                                                    <Clock className="w-4 h-4 text-orange-600 ml-2" />
                                                    <span className="text-xs font-medium text-orange-800">
                                                        مدت زمان
                                                    </span>
                                                </div>
                                                <div className="text-lg font-bold text-orange-900">
                                                    {routeItem.estimated_duration_min
                                                        ? (
                                                              routeItem.estimated_duration_min /
                                                              60
                                                          ).toFixed(1) + " ساعت"
                                                        : routeItem.duration_minutes
                                                        ? (
                                                              routeItem.duration_minutes /
                                                              60
                                                          ).toFixed(1) + " ساعت"
                                                        : "نامشخص"}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Stats */}
                                        <div className="flex items-center justify-between bg-gray-50 rounded-xl p-4">
                                            <div className="flex items-center space-x-4 space-x-reverse">
                                                <div className="flex items-center">
                                                    <Users className="w-4 h-4 text-gray-600 ml-2" />
                                                    <span className="text-sm text-gray-600">
                                                        سفرها:
                                                    </span>
                                                    <span className="text-sm font-bold text-gray-900 mr-2">
                                                        {routeItem.trips_count ||
                                                            0}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Quick Actions */}
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <Link
                                                    href={route(
                                                        "transport.routes.show",
                                                        routeItem.id
                                                    )}
                                                >
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-8 px-3 text-xs hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors"
                                                    >
                                                        <Eye className="w-3 h-3 ml-1" />
                                                        مشاهده
                                                    </Button>
                                                </Link>
                                                <Link
                                                    href={route(
                                                        "transport.routes.edit",
                                                        routeItem.id
                                                    )}
                                                >
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-8 px-3 text-xs hover:bg-green-50 hover:border-green-300 hover:text-green-700 transition-colors"
                                                    >
                                                        <Edit className="w-3 h-3 ml-1" />
                                                        ویرایش
                                                    </Button>
                                                </Link>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Footer Actions */}
                                    <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                                        <div className="flex items-center space-x-2 space-x-reverse">
                                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                            <span className="text-xs text-gray-600">
                                                آخرین به‌روزرسانی:{" "}
                                                {formatDate( new Date(
                                                    routeItem.updated_at
                                                ))}
                                            </span>
                                        </div>

                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() =>
                                                handleDelete(routeItem.id)
                                            }
                                            className="h-8 px-3 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 hover:border-red-300 transition-colors"
                                        >
                                            <Trash2 className="w-3 h-3 ml-1" />
                                            حذف
                                        </Button>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="col-span-full">
                                <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-2xl border-2 border-dashed border-gray-300 p-12 text-center">
                                    <div className="max-w-md mx-auto">
                                        <div className="relative mb-6">
                                            <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                                                <Route className="w-10 h-10 text-blue-600" />
                                            </div>
                                            <div className="absolute -top-2 -right-2 w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center">
                                                <span className="text-xs">
                                                    !
                                                </span>
                                            </div>
                                        </div>

                                        <h3 className="text-2xl font-bold text-gray-900 mb-3">
                                            {search ||
                                            status ||
                                            originCity ||
                                            destinationCity
                                                ? "مسیری یافت نشد"
                                                : "هنوز مسیری ایجاد نکرده‌اید"}
                                        </h3>

                                        <p className="text-gray-600 mb-8 leading-relaxed">
                                            {search ||
                                            status ||
                                            originCity ||
                                            destinationCity
                                                ? "با فیلترهای انتخابی مسیری یافت نشد. لطفاً فیلترها را تغییر دهید یا پاک کنید."
                                                : "برای شروع، اولین مسیر خود را ایجاد کنید و سیستم مدیریت مسیرها را راه‌اندازی کنید."}
                                        </p>

                                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                                            {search ||
                                            status ||
                                            originCity ||
                                            destinationCity ? (
                                                <Button
                                                    onClick={resetFilters}
                                                    variant="outline"
                                                    className="px-6 py-3"
                                                >
                                                    <Filter className="w-4 h-4 ml-2" />
                                                    پاک کردن فیلترها
                                                </Button>
                                            ) : null}

                                            <Link
                                                href={route(
                                                    "transport.routes.create"
                                                )}
                                            >
                                                <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-6 py-3 shadow-lg hover:shadow-xl transition-all duration-300">
                                                    <Plus className="w-4 h-4 ml-2" />
                                                    ایجاد مسیر جدید
                                                </Button>
                                            </Link>
                                        </div>

                                        {!search &&
                                            !status &&
                                            !originCity &&
                                            !destinationCity && (
                                                <div className="mt-8 p-4 bg-blue-50 rounded-xl border border-blue-200">
                                                    <div className="flex items-center text-blue-800 text-sm">
                                                        <div className="w-2 h-2 bg-blue-500 rounded-full ml-2"></div>
                                                        <span>
                                                            نکته: پس از ایجاد
                                                            مسیر، می‌توانید
                                                            سفرها و برنامه‌های
                                                            زمانی را تنظیم کنید.
                                                        </span>
                                                    </div>
                                                </div>
                                            )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </TransportOperatorLayout>
    );
}

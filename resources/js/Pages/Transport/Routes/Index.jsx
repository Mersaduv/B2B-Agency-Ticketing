import React, { useState, useEffect, useRef } from "react";
import { Head, Link, router } from "@inertiajs/react";
import TransportOperatorLayout from "@/Layouts/TransportOperatorLayout";
import { Button } from "@/Components/ui/button";
import AdvancedFilter from "@/Components/AdvancedFilter";
import FilterSelect from "@/Components/FilterSelect";
import ListPage from "@/Components/ListPage";
import ListPageHeader from "@/Components/ListPageHeader";
import StatsGrid from "@/Components/StatsGrid";
import StatCard from "@/Components/StatCard";
import PageActionButton from "@/Components/PageActionButton";
import ModernPagination from "@/Components/ModernPagination";
import SkeletonLoader from "@/Components/SkeletonLoader";
import SkeletonStats from "@/Components/SkeletonStats";
import {
    Plus,
    Clock,
    TrendingUp,
    Eye,
    Edit,
    Trash2,
    Route,
    Users,
    Calendar,
    Filter,
} from "lucide-react";
import {
    FaCog,
    FaBuilding,
    FaRoute,
    FaClock,
    FaSort,
} from "react-icons/fa";
import { formatDate } from "@/Utils/formatters";
import { asList, paginationLinks, paginationMeta } from "@/Utils/pageList";

export default function RoutesIndex({
    routes = { data: [] },
    stats = { total: 0, active: 0, trips_total: 0, avg_trips: 0 },
    cities = [],
    filters = {},
}) {
    const routeItems = asList(routes);
    const cityItems = asList(cities);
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

    const route = window.route;

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timeoutId = setTimeout(() => {
            applyFilters();
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [search, status, originCity, destinationCity, sortBy, sortOrder]);

    const buildFilterParams = () => {
        const params = {};
        if (search) params.search = search;
        if (status && status !== "") params.status = status;
        if (originCity && originCity !== "") params.origin_city = originCity;
        if (destinationCity && destinationCity !== "")
            params.destination_city = destinationCity;
        if (sortBy) params.sort_by = sortBy;
        if (sortOrder) params.sort_order = sortOrder;
        return params;
    };

    const applyFilters = () => {
        setIsLoading(true);

        router.get(route("transport.routes.index"), buildFilterParams(), {
            preserveState: true,
            replace: true,
            only: ["routes", "stats", "filters"],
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

    const statusOptions = [
        { value: "active", label: "فعال" },
        { value: "inactive", label: "غیرفعال" },
    ];

    const cityOptions = cityItems.map((city) => ({
        value: city.id,
        label: city.display_label || city.name,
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

    const activeFilterCount = [
        status,
        originCity,
        destinationCity,
        sortBy !== "created_at" ? sortBy : "",
        sortOrder !== "desc" ? sortOrder : "",
    ].filter(Boolean).length;

    const handleDelete = (routeId) => {
        if (confirm("آیا از حذف این مسیر اطمینان دارید؟")) {
            router.delete(route("transport.routes.destroy", routeId));
        }
    };

    const resultCount = routes?.meta?.total ?? routes?.total ?? routeItems.length;

    return (
        <TransportOperatorLayout title="مدیریت مسیرها">
            <Head title="مدیریت مسیرها" />

            <ListPage>
                <ListPageHeader
                    title="مدیریت مسیرها"
                    description="مدیریت و برنامه‌ریزی مسیرهای حمل‌ونقل"
                    actions={
                        <>
                            <PageActionButton href={route("transport.routes.analytics")} icon={TrendingUp} variant="outline">
                                گزارشات
                            </PageActionButton>
                            <PageActionButton href={route("transport.routes.create")} icon={Plus}>
                                مسیر جدید
                            </PageActionButton>
                        </>
                    }
                />

                <StatsGrid>
                    {isLoading ? (
                        <div className="col-span-full">
                            <SkeletonStats cards={4} />
                        </div>
                    ) : (
                        <>
                            <StatCard title="کل مسیرها" value={stats.total || 0} icon={Route} color="blue" />
                            <StatCard title="مسیرهای فعال" value={stats.active || 0} icon={Calendar} color="green" />
                            <StatCard title="کل سفرها" value={stats.trips_total || 0} icon={Users} color="purple" />
                            <StatCard title="میانگین سفر" value={stats.avg_trips || 0} icon={TrendingUp} color="orange" />
                        </>
                    )}
                </StatsGrid>

                <AdvancedFilter
                    searchValue={search}
                    onSearchChange={setSearch}
                    searchPlaceholder="نام مبدا، مقصد یا توضیحات..."
                    onReset={resetFilters}
                    resultCount={resultCount}
                    activeCount={activeFilterCount}
                >
                    <FilterSelect
                        label="وضعیت"
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        options={statusOptions}
                        placeholder="همه وضعیت‌ها"
                        icon={FaCog}
                    />
                    <FilterSelect
                        label="شهر مبدا"
                        value={originCity}
                        onChange={(e) => setOriginCity(e.target.value)}
                        options={cityOptions}
                        placeholder="همه شهرهای مبدا"
                        icon={FaRoute}
                    />
                    <FilterSelect
                        label="شهر مقصد"
                        value={destinationCity}
                        onChange={(e) => setDestinationCity(e.target.value)}
                        options={cityOptions}
                        placeholder="همه شهرهای مقصد"
                        icon={FaBuilding}
                    />
                    <FilterSelect
                        label="مرتب‌سازی"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        options={sortOptions}
                        placeholder="مرتب‌سازی بر اساس"
                        icon={FaSort}
                    />
                    <FilterSelect
                        label="ترتیب"
                        value={sortOrder}
                        onChange={(e) => setSortOrder(e.target.value)}
                        options={sortOrderOptions}
                        placeholder="ترتیب"
                        icon={FaClock}
                    />
                </AdvancedFilter>

                <div className="bg-white rounded-2xl border border-gray-200 relative overflow-hidden">
                    {isLoading ? (
                        <div className="p-6">
                            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                                {Array.from({ length: 6 }).map((_, i) => (
                                    <SkeletonLoader key={i} type="card" />
                                ))}
                            </div>
                        </div>
                    ) : (
                    <>
                    <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 p-6">
                        {routeItems.length > 0 ? (
                            routeItems.map((routeItem) => (
                                <div
                                    key={routeItem.id}
                                    className="group relative bg-white rounded-2xl border border-gray-200 hover:border-blue-300 hover:shadow-xl transition-all duration-300 overflow-hidden"
                                >
                                    <div className="p-6 pb-4">
                                        <div className="flex items-start justify-between mb-4">
                                            <div className="flex-1">
                                                <div className="flex gap-2 items-center text-gray-500 text-sm mt-1">
                                                    <h3 className="text-lg border-b border-gray-300 pb-1 font-bold text-gray-900 leading-tight">
                                                        {routeItem.origin_city?.name ||
                                                            routeItem.origin}
                                                    </h3>
                                                    <span className="text-xs">به</span>
                                                    <h3 className="text-lg border-b border-gray-300 pb-1 font-bold text-gray-900 leading-tight">
                                                        {routeItem.destination_city?.name ||
                                                            routeItem.destination}
                                                    </h3>
                                                </div>
                                            </div>

                                            <div className="flex flex-col items-end space-y-2">
                                                <div
                                                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                                                        routeItem.is_active
                                                            ? "bg-green-100 text-green-800"
                                                            : "bg-gray-100 text-gray-800"
                                                    }`}
                                                >
                                                    {routeItem.is_active ? "فعال" : "غیرفعال"}
                                                </div>
                                                <div className="text-xs text-gray-500">
                                                    {routeItem.created_at
                                                        ? formatDate(new Date(routeItem.created_at))
                                                        : "—"}
                                                </div>
                                            </div>
                                        </div>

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
                                                        : "نامشخص"}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between bg-gray-50 rounded-xl p-4">
                                            <div className="flex items-center space-x-4 space-x-reverse">
                                                <div className="flex items-center">
                                                    <Users className="w-4 h-4 text-gray-600 ml-2" />
                                                    <span className="text-sm text-gray-600">
                                                        سفرها:
                                                    </span>
                                                    <span className="text-sm font-bold text-gray-900 mr-2">
                                                        {routeItem.trips_count || 0}
                                                    </span>
                                                </div>
                                            </div>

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

                                    <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
                                        <div className="flex items-center space-x-2 space-x-reverse">
                                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                                            <span className="text-xs text-gray-600">
                                                آخرین به‌روزرسانی:{" "}
                                                {routeItem.updated_at
                                                    ? formatDate(new Date(routeItem.updated_at))
                                                    : "—"}
                                            </span>
                                        </div>

                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleDelete(routeItem.id)}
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
                                        </div>

                                        <h3 className="text-2xl font-bold text-gray-900 mb-3">
                                            {search || status || originCity || destinationCity
                                                ? "مسیری یافت نشد"
                                                : "هنوز مسیری ایجاد نکرده‌اید"}
                                        </h3>

                                        <p className="text-gray-600 mb-8 leading-relaxed">
                                            {search || status || originCity || destinationCity
                                                ? "با فیلترهای انتخابی مسیری یافت نشد. لطفاً فیلترها را تغییر دهید یا پاک کنید."
                                                : "برای شروع، اولین مسیر خود را ایجاد کنید و سیستم مدیریت مسیرها را راه‌اندازی کنید."}
                                        </p>

                                        <div className="flex flex-col sm:flex-row gap-4 justify-center">
                                            {search || status || originCity || destinationCity ? (
                                                <Button
                                                    onClick={resetFilters}
                                                    variant="outline"
                                                    className="px-6 py-3"
                                                >
                                                    <Filter className="w-4 h-4 ml-2" />
                                                    پاک کردن فیلترها
                                                </Button>
                                            ) : null}

                                            <Link href={route("transport.routes.create")}>
                                                <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-6 py-3 shadow-lg hover:shadow-xl transition-all duration-300">
                                                    <Plus className="w-4 h-4 ml-2" />
                                                    ایجاد مسیر جدید
                                                </Button>
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <ModernPagination
                        links={paginationLinks(routes)}
                        meta={paginationMeta(routes)}
                    />
                    </>
                    )}
                </div>
            </ListPage>
        </TransportOperatorLayout>
    );
}

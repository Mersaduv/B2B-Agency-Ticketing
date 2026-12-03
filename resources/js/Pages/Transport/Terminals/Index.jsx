import React, { useEffect, useRef, useState } from "react";
import { Head, Link, router } from "@inertiajs/react";
import TransportOperatorLayout from "@/Layouts/TransportOperatorLayout";
import { Badge } from "@/Components/ui/badge";
import { Button } from "@/Components/ui/button";
import AdvancedFilter from "@/Components/AdvancedFilter";
import FilterSelect from "@/Components/FilterSelect";
import ListPage from "@/Components/ListPage";
import ListPageHeader from "@/Components/ListPageHeader";
import StatsGrid from "@/Components/StatsGrid";
import StatCard from "@/Components/StatCard";
import PageActionButton from "@/Components/PageActionButton";
import ModernPagination from "@/Components/ModernPagination";
import {
    Building2,
    Edit,
    MapPin,
    Phone,
    Plus,
    Trash2,
    Wifi,
} from "lucide-react";
import { FaBuilding, FaCog, FaMapMarkerAlt, FaSort } from "react-icons/fa";
import { asList, paginationLinks, paginationMeta } from "@/Utils/pageList";

export default function TerminalsIndex({
    terminals = { data: [] },
    cities = [],
    filters = {},
    stats = {},
}) {
    const terminalItems = asList(terminals);
    const cityItems = asList(cities);
    const [search, setSearch] = useState(filters.search || "");
    const [status, setStatus] = useState(filters.status || "");
    const [cityId, setCityId] = useState(filters.city_id || "");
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

        const timeoutId = setTimeout(() => applyFilters(), 400);
        return () => clearTimeout(timeoutId);
    }, [search, status, cityId, sortBy, sortOrder]);

    const applyFilters = () => {
        setIsLoading(true);
        const params = {};
        if (search) params.search = search;
        if (status) params.status = status;
        if (cityId) params.city_id = cityId;
        if (sortBy) params.sort_by = sortBy;
        if (sortOrder) params.sort_order = sortOrder;

        router.get(route("transport.terminals.index"), params, {
            preserveState: true,
            replace: true,
            onFinish: () => setIsLoading(false),
        });
    };

    const resetFilters = () => {
        setSearch("");
        setStatus("");
        setCityId("");
        setSortBy("created_at");
        setSortOrder("desc");
    };

    const handleDelete = (terminal) => {
        if (!confirm(`ترمینال «${terminal.name}» حذف شود؟`)) return;

        router.delete(route("transport.terminals.destroy", terminal.id), {
            preserveScroll: true,
        });
    };

    const statusOptions = [
        { value: "active", label: "فعال" },
        { value: "inactive", label: "غیرفعال" },
    ];

    const cityOptions = cityItems.map((city) => ({
        value: String(city.id),
        label: city.display_label || city.name,
    }));

    const sortOptions = [
        { value: "created_at", label: "تاریخ ایجاد" },
        { value: "name", label: "نام ترمینال" },
        { value: "city_id", label: "شهر" },
        { value: "is_active", label: "وضعیت" },
    ];

    const sortOrderOptions = [
        { value: "desc", label: "نزولی" },
        { value: "asc", label: "صعودی" },
    ];

    const activeFilterCount = [
        status,
        cityId,
        sortBy !== "created_at" ? sortBy : "",
        sortOrder !== "desc" ? sortOrder : "",
    ].filter(Boolean).length;

    const activeFacilities = (facilities) => {
        if (!facilities || typeof facilities !== "object") return [];
        return Object.entries(facilities)
            .filter(([, enabled]) => !!enabled)
            .map(([key]) => key);
    };

    const facilityLabels = {
        parking: "پارکینگ",
        waiting_area: "سالن انتظار",
        ticket_office: "باجه بلیت",
        security: "حفاظت",
        wifi: "وای‌فای",
        restroom: "سرویس بهداشتی",
        restaurant: "رستوران",
        cafe: "کافه",
        atm: "خودپرداز",
        prayer_room: "نمازخانه",
        luggage_storage: "انبار بار",
        medical: "پزشکی",
    };

    return (
        <TransportOperatorLayout title="ایستگاه‌ها و ترمینال‌ها">
            <Head title="ایستگاه‌ها و ترمینال‌ها" />

            <ListPage>
                <ListPageHeader
                    title="ایستگاه‌ها و ترمینال‌ها"
                    description="ترمینال‌های مبدا و مقصد سفرهای شرکت را مدیریت کنید"
                    actions={
                        <PageActionButton href={route("transport.terminals.create")} icon={Plus}>
                            ترمینال جدید
                        </PageActionButton>
                    }
                />

                <StatsGrid>
                    <StatCard title="کل ترمینال‌ها" value={stats.total ?? terminalItems.length} icon={Building2} color="blue" />
                    <StatCard title="فعال" value={stats.active ?? 0} icon={Wifi} color="green" />
                    <StatCard title="غیرفعال" value={stats.inactive ?? 0} icon={FaCog} color="yellow" />
                    <StatCard title="شهر پوشش‌داده‌شده" value={stats.cities_covered ?? 0} icon={MapPin} color="purple" />
                </StatsGrid>

                <AdvancedFilter
                    searchValue={search}
                    onSearchChange={setSearch}
                    searchPlaceholder="نام، آدرس، تلفن یا شهر..."
                    onReset={resetFilters}
                    resultCount={terminals?.total || terminalItems.length}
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
                        label="شهر"
                        value={cityId}
                        onChange={(e) => setCityId(e.target.value)}
                        options={cityOptions}
                        placeholder="همه شهرها"
                        icon={FaMapMarkerAlt}
                    />
                    <FilterSelect
                        label="مرتب‌سازی"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        options={sortOptions}
                        placeholder="مرتب‌سازی"
                        icon={FaSort}
                    />
                    <FilterSelect
                        label="ترتیب"
                        value={sortOrder}
                        onChange={(e) => setSortOrder(e.target.value)}
                        options={sortOrderOptions}
                        placeholder="ترتیب"
                        icon={FaBuilding}
                    />
                </AdvancedFilter>

                <div className={`bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden ${isLoading ? "opacity-60" : ""}`}>
                    {terminalItems.length === 0 ? (
                        <div className="text-center py-16 px-6">
                            <Building2 className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                ترمینالی یافت نشد
                            </h3>
                            <p className="text-gray-500 mb-6">
                                برای استفاده در فرم ایجاد سفر، حداقل یک ترمینال برای شهر مبدا و مقصد هر مسیر تعریف کنید.
                            </p>
                            <Link href={route("transport.terminals.create")}>
                                <Button className="bg-blue-600 hover:bg-blue-700 text-white">
                                    <Plus className="w-4 h-4 ml-2" />
                                    ایجاد اولین ترمینال
                                </Button>
                            </Link>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            ترمینال
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            شهر
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            تماس
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            امکانات
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            وضعیت
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            عملیات
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {terminalItems.map((terminal) => {
                                        const facilities = activeFacilities(terminal.facilities);
                                        return (
                                            <tr key={terminal.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4">
                                                    <div className="font-medium text-gray-900">
                                                        {terminal.name}
                                                    </div>
                                                    {terminal.name_en && (
                                                        <div className="text-xs text-gray-500 mt-0.5">
                                                            {terminal.name_en}
                                                        </div>
                                                    )}
                                                    {terminal.address && (
                                                        <div className="text-sm text-gray-500 mt-1 max-w-xs truncate">
                                                            {terminal.address}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center text-sm text-gray-700">
                                                        <MapPin className="w-4 h-4 ml-1 text-blue-500" />
                                                        {terminal.city?.name || "—"}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                                                    {terminal.contact_number ? (
                                                        <div className="flex items-center">
                                                            <Phone className="w-3.5 h-3.5 ml-1 text-gray-400" />
                                                            {terminal.contact_number}
                                                        </div>
                                                    ) : (
                                                        "—"
                                                    )}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-wrap gap-1 max-w-xs">
                                                        {facilities.length === 0 ? (
                                                            <span className="text-xs text-gray-400">—</span>
                                                        ) : (
                                                            facilities.slice(0, 3).map((key) => (
                                                                <Badge key={key} variant="secondary">
                                                                    {facilityLabels[key] || key}
                                                                </Badge>
                                                            ))
                                                        )}
                                                        {facilities.length > 3 && (
                                                            <Badge variant="default">
                                                                +{facilities.length - 3}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <Badge variant={terminal.is_active ? "success" : "danger"}>
                                                        {terminal.is_active ? "فعال" : "غیرفعال"}
                                                    </Badge>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                    <div className="flex items-center gap-2">
                                                        <Link
                                                            href={route("transport.terminals.edit", terminal.id)}
                                                            className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-blue-700 bg-blue-50 hover:bg-blue-100"
                                                        >
                                                            <Edit className="w-3.5 h-3.5 ml-1" />
                                                            ویرایش
                                                        </Link>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(terminal)}
                                                            className="inline-flex items-center px-2.5 py-1.5 rounded-lg text-red-700 bg-red-50 hover:bg-red-100"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5 ml-1" />
                                                            حذف
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                    <ModernPagination links={paginationLinks(terminals)} meta={paginationMeta(terminals)} />
                </div>
            </ListPage>
        </TransportOperatorLayout>
    );
}

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Head, Link, router } from "@inertiajs/react";
import AdminLayout from "@/Layouts/AdminLayout";
import { createPortal } from "react-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/Components/ui/card";
import { Button } from "@/Components/ui/button";
import { Badge } from "@/Components/ui/badge";
import { Input } from "@/Components/ui/input";
// Removed Select components - using native HTML select
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/Components/ui/tabs";
import AdvancedFilter from "@/Components/AdvancedFilter";
import ModernPagination from "@/Components/ModernPagination";
import ReusableModal from "@/Components/ReusableModal";
import ApprovalModal from "@/Components/ApprovalModal";
import SkeletonCard from "@/Components/SkeletonCard";
import Alert from "@/Components/Alert";
import Autocomplete from "@/Components/ui/autocomplete";
import {
    FaSearch,
    FaFilter,
    FaCheckCircle,
    FaTimesCircle,
    FaClock,
    FaExclamationTriangle,
    FaEye,
    FaSync,
    FaArrowUp,
    FaShieldAlt,
    FaMoneyBillWave,
    FaBuilding,
    FaCalendarAlt,
    FaInfoCircle,
    FaDownload,
    FaSortAmountDown,
    FaChartLine,
    FaUserShield,
    FaEllipsisV,
    FaEdit,
    FaTrash,
    FaCoins,
    FaCog,
    FaBan,
    FaCreditCard,
    FaFileAlt,
} from "react-icons/fa";

import { formatCurrency, formatDate } from "@/Utils/formatters";

export default function TopupRequests({
    auth,
    topupRequests,
    stats,
    filters,
    agencies = [],
}) {
    const [requests, setRequests] = useState(
        topupRequests?.data || topupRequests || []
    );
    const [currentStats, setCurrentStats] = useState(stats || {});
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState(filters?.search || "");
    const [statusFilter, setStatusFilter] = useState(filters?.status || "");
    const [priorityFilter, setPriorityFilter] = useState(
        filters?.priority || ""
    );
    const [agencyFilter, setAgencyFilter] = useState(filters?.agency_id || "");
    const [sortBy, setSortBy] = useState(filters?.sort_by || "created_at");
    const [sortOrder, setSortOrder] = useState(filters?.sort_order || "desc");

    // Modal states
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showApprovalModal, setShowApprovalModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [processingRequest, setProcessingRequest] = useState(null);
    const [alert, setAlert] = useState(null);

    // View states
    const [viewMode, setViewMode] = useState("grid"); // 'grid' or 'table'
    const [activeTab, setActiveTab] = useState("all");

    // Dropdown menu states
    const [openDropdown, setOpenDropdown] = useState(null);
    const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0, width: 0 });
    const buttonRefs = useRef({});
    const isFirstRender = useRef(true);
    const [previewSrc, setPreviewSrc] = useState(null);

    // const formatDate = (date) => {
    //     const dateObj = new Date(date);

    //     // Use Persian calendar with Persian locale
    //     const persianDate = new Intl.DateTimeFormat("fa-IR", {
    //         year: "numeric",
    //         month: "long",
    //         day: "numeric",
    //         calendar: "persian"
    //     }).format(dateObj);

    //     // Format time with English numbers
    //     const hours = dateObj.getHours().toString().padStart(2, '0');
    //     const minutes = dateObj.getMinutes().toString().padStart(2, '0');

    //     // Convert Persian numbers to English numbers
    //     const englishDate = persianDate
    //         .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    //         .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

    //     return `${englishDate} - ${hours}:${minutes}`;
    // };

    const getStatusConfig = (status) => {
        const configs = {
            cancelled: {
                color: "bg-gray-50 text-gray-700 border border-gray-200",
                icon: FaBan,
                label: "لغو شده",
                bgColor: "bg-gray-50",
                textColor: "text-gray-700",
            },
            pending: {
                color: "bg-amber-50 text-amber-700 border border-amber-200",
                icon: FaClock,
                label: "در انتظار",
                bgColor: "bg-amber-50",
                textColor: "text-amber-700",
            },
            approved: {
                color: "bg-green-50 text-green-700 border border-green-200",
                icon: FaCheckCircle,
                label: "تأیید شده",
                bgColor: "bg-green-50",
                textColor: "text-green-700",
            },
            rejected: {
                color: "bg-red-50 text-red-700 border border-red-200",
                icon: FaTimesCircle,
                label: "رد شده",
                bgColor: "bg-red-50",
                textColor: "text-red-700",
            },
            processing: {
                color: "bg-blue-50 text-blue-700 border border-blue-200",
                icon: FaSync,
                label: "در حال پردازش",
                bgColor: "bg-blue-50",
                textColor: "text-blue-700",
            },
        };
        return configs[status] || configs.pending;
    };

    const getPaymentMethodInfo = (method) => {
        const map = {
            bank_transfer: { label: 'انتقال بانکی', icon: <FaBuilding className="w-4 h-4 text-blue-600" /> },
            cash: { label: 'نقدی', icon: <FaCoins className="w-4 h-4 text-emerald-600" /> },
            check: { label: 'چک', icon: <FaFileAlt className="w-4 h-4 text-amber-600" /> },
        };
        return map[method] || { label: 'نامشخص', icon: <FaCreditCard className="w-4 h-4 text-gray-600" /> };
    };
    const getStatusBadge = (status) => {
        const config = getStatusConfig(status);
        const Icon = config.icon;

        return (
            <Badge className={`${config.color} font-medium px-3 py-1`}>
                <Icon className="w-3 h-3 ml-1" />
                {config.label}
            </Badge>
        );
    };

    const getPriorityBadge = (priority) => {
        const priorityConfig = {
            low: {
                color: "bg-blue-50 text-blue-700 border border-blue-200",
                label: "پایین",
            },
            normal: {
                color: "bg-gray-50 text-gray-700 border border-gray-200",
                label: "عادی",
            },
            high: {
                color: "bg-orange-50 text-orange-700 border border-orange-200",
                label: "بالا",
            },
            urgent: {
                color: "bg-red-50 text-red-700 border border-red-200",
                label: "فوری",
            },
        };

        const config = priorityConfig[priority] || priorityConfig.normal;

        return (
            <Badge className={`${config.color} font-medium px-2 py-1 text-xs`}>
                {config.label}
            </Badge>
        );
    };

    const getRiskBadge = (riskScore) => {
        if (riskScore >= 70) {
            return (
                <Badge className="bg-red-50 text-red-700 border border-red-200 font-medium px-2 py-1 text-xs">
                    خطر بالا
                </Badge>
            );
        } else if (riskScore >= 40) {
            return (
                <Badge className="bg-orange-50 text-orange-700 border border-orange-200 font-medium px-2 py-1 text-xs">
                    خطر متوسط
                </Badge>
            );
        } else {
            return (
                <Badge className="bg-green-50 text-green-700 border border-green-200 font-medium px-2 py-1 text-xs">
                    خطر پایین
                </Badge>
            );
        }
    };

    // Filter and search functions
    const applyFilters = () => {
        setLoading(true);
        const params = new URLSearchParams();

        if (searchTerm) params.set('search', searchTerm);
        if (statusFilter) params.set('status', statusFilter);
        if (priorityFilter) params.set('priority', priorityFilter);
        if (agencyFilter) params.set('agency_id', agencyFilter);
        if (sortBy) params.set('sort_by', sortBy);
        if (sortOrder) params.set('sort_order', sortOrder);

        // Reset to first page when applying filters (only if there are filters)
        if (params.toString()) {
            params.set('page', '1');
        }

        router.get(route("admin.wallet.topup-requests.index"), Object.fromEntries(params), {
            preserveState: true,
            replace: true,
            onFinish: () => setLoading(false)
        });
    };

    const resetFilters = () => {
        setSearchTerm("");
        setStatusFilter("");
        setPriorityFilter("");
        setAgencyFilter("");
        setSortBy("created_at");
        setSortOrder("desc");

        router.get(
            route("admin.wallet.topup-requests.index"),
            {},
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    // Modal handlers
    const showDetails = (request) => {
        setSelectedRequest(request);
        setShowDetailModal(true);
    };

    const showApprovalDialog = (request) => {
        setSelectedRequest(request);
        setShowApprovalModal(true);
    };

    const showRejectDialog = (request) => {
        setSelectedRequest(request);
        setShowRejectModal(true);
    };

    // Dropdown menu handlers
    const calculateDropdownPosition = (buttonElement) => {
        const rect = buttonElement.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const dropdownWidth = 160;
        const dropdownHeight = 120;

        let x = rect.left;
        let y = rect.bottom + 8;
        let direction = 'bottom';

        // Adjust horizontal position if dropdown would overflow
        if (x + dropdownWidth > viewportWidth - 16) {
            x = viewportWidth - dropdownWidth - 16;
        }

        if (x < 8) {
            x = 8;
        }

        // Adjust vertical position if dropdown would overflow
        const spaceBelow = viewportHeight - rect.bottom;
        const spaceAbove = rect.top;

        if (spaceBelow < dropdownHeight && spaceAbove > dropdownHeight) {
            y = rect.top - dropdownHeight - 8;
            direction = 'top';
        }

        return { x, y, width: dropdownWidth, direction };
    };

    const handleDropdownToggle = (requestId, event) => {
        const newDropdownState = openDropdown === requestId ? null : requestId;
        setOpenDropdown(newDropdownState);

        if (newDropdownState) {
            const position = calculateDropdownPosition(event.currentTarget);
            setDropdownPosition(position);
        }
    };

    // Alert Helper
    const showAlert = (type, message, title = null) => {
        const alertConfig = {
            success: {
                title: title || "عملیات موفقیت‌آمیز",
                duration: 4000,
            },
            error: {
                title: title || "خطا در عملیات",
                duration: 6000,
            },
            warning: {
                title: title || "هشدار",
                duration: 5000,
            },
            info: {
                title: title || "اطلاع",
                duration: 4000,
            },
        };

        const config = alertConfig[type] || alertConfig.info;
        setAlert({
            type,
            title: config.title,
            message,
            duration: config.duration,
        });
    };


    // API handlers
    const handleApprove = async (reason = "") => {
        if (!selectedRequest) return;

        setProcessingRequest(selectedRequest.id);

        try {
            const response = await fetch(
                `/admin/wallet/topup-requests/${selectedRequest.id}/approve`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    body: JSON.stringify({
                        reason: reason?.trim() || null,
                    }),
                }
            );

            if (response.ok) {
                const result = await response.json();
                showAlert(
                    "success",
                    `درخواست کریدیت #${
                        selectedRequest.id
                    } به مبلغ ${formatCurrency(
                        selectedRequest.amount
                    )} با موفقیت تأیید شد`
                );
                // Update local state
                setRequests((prevRequests) =>
                    prevRequests.map((r) =>
                        r.id === selectedRequest.id
                            ? {
                                  ...r,
                                  status: "approved",
                                  approved_at: new Date().toISOString(),
                              }
                            : r
                    )
                );
                router.reload({
                    only: ["topupRequests", "stats"],
                    preserveScroll: true,
                });
            } else {
                const errorData = await response.json();
                const errorMessage = errorData.message || errorData.error || "خطا در تأیید درخواست";
                showAlert("error", errorMessage);
            }
        } catch (error) {
            showAlert("error", "خطا در ارتباط با سرور");
        } finally {
            setProcessingRequest(null);
            setShowApprovalModal(false);
            setSelectedRequest(null);
        }
    };

    const handleReject = async (reason) => {
        if (!selectedRequest || !reason?.trim()) {
            showAlert("warning", "لطفاً دلیل رد را وارد کنید");
            return;
        }

        setProcessingRequest(selectedRequest.id);

        try {
            const response = await fetch(
                `/admin/wallet/topup-requests/${selectedRequest.id}/reject`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    body: JSON.stringify({
                        reason: reason.trim(),
                    }),
                }
            );

            if (response.ok) {
                const result = await response.json();
                showAlert(
                    "success",
                    `درخواست کریدیت #${
                        selectedRequest.id
                    } به دلیل "${reason.trim()}" رد شد`
                );
                // Update local state
                setRequests((prevRequests) =>
                    prevRequests.map((r) =>
                        r.id === selectedRequest.id
                            ? {
                                  ...r,
                                  status: "rejected",
                                  rejected_at: new Date().toISOString(),
                                  rejection_reason: reason.trim(),
                              }
                            : r
                    )
                );
                router.reload({
                    only: ["topupRequests", "stats"],
                    preserveScroll: true,
                });
            } else {
                const errorData = await response.json();
                const errorMessage = errorData.message || errorData.error || "خطا در رد درخواست";
                showAlert("error", errorMessage);
            }
        } catch (error) {
            showAlert("error", "خطا در ارتباط با سرور");
        } finally {
            setProcessingRequest(null);
            setShowRejectModal(false);
            setSelectedRequest(null);
        }
    };

    // Close dropdown when clicking outside or scrolling
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (openDropdown) {
                const button = buttonRefs.current[openDropdown];
                if (button && !button.contains(event.target) && !event.target.closest('.fixed')) {
                    setOpenDropdown(null);
                }
            }
        };

        const handleScroll = () => {
            if (openDropdown) {
                setOpenDropdown(null);
            }
        };

        const handleResize = () => {
            if (openDropdown) {
                setOpenDropdown(null);
            }
        };

        if (openDropdown) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('scroll', handleScroll, true);
            window.addEventListener('resize', handleResize);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('scroll', handleScroll, true);
            window.removeEventListener('resize', handleResize);
        };
    }, [openDropdown]);

    // Auto-hide alert with custom duration
    useEffect(() => {
        if (alert) {
            const duration = alert.duration || 5000;
            const timer = setTimeout(() => setAlert(null), duration);
            return () => clearTimeout(timer);
        }
    }, [alert]);

    // Auto-apply filters with debounce
    useEffect(() => {
        // Skip first render
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }


        const timeoutId = setTimeout(() => {
            applyFilters();
        }, 500); // 500ms debounce

        return () => clearTimeout(timeoutId);
    }, [searchTerm, statusFilter, priorityFilter, agencyFilter, sortBy, sortOrder]);

    // Update local requests when props change
    useEffect(() => {
        if (topupRequests?.data) {
            setRequests(topupRequests.data);
        } else if (topupRequests) {
            setRequests(topupRequests);
        }
    }, [topupRequests]);

    // Use server-side paginated requests (like Users)
    const filteredRequests = topupRequests?.data || topupRequests || [];

    // Use agencies from server (all agencies)
    const allAgencies = useMemo(() => {
        console.log('=== AGENCIES DEBUG ===');
        console.log('Agencies prop:', agencies);
        console.log('Agencies type:', typeof agencies);
        console.log('Agencies length:', agencies?.length);

        if (agencies && agencies.length > 0) {
            console.log('✅ Using agencies from server:', agencies);
            return agencies;
        }

        console.warn('⚠️ No agencies received from server, using empty array');
        return [];
    }, [agencies]);



    // Update stats when requests change
    useEffect(() => {
        if (requests?.length > 0) {
            const pendingRequests = requests.filter(
                (r) => r.status === "pending"
            );
            const approvedRequests = requests.filter(
                (r) => r.status === "approved"
            );
            const rejectedRequests = requests.filter(
                (r) => r.status === "rejected"
            );
            const pendingAmount = pendingRequests.reduce(
                (sum, r) => sum + (parseFloat(r.amount) || 0),
                0
            );

            setCurrentStats((prevStats) => ({
                ...prevStats,
                total_requests: requests.length,
                pending_requests: pendingRequests.length,
                approved_requests: approvedRequests.length,
                rejected_requests: rejectedRequests.length,
                pending_amount: pendingAmount,
            }));
        }
    }, [requests]);

    return (
        <AdminLayout user={auth.user}>
            <Head title="مدیریت درخواست‌های کریدیت" />

            {/* Alert */}
            {alert && (
                <Alert
                    type={alert.type}
                    title={alert.title}
                    message={alert.message}
                    onClose={() => setAlert(null)}
                    className="mx-4 mt-4"
                />
            )}

            <div className="min-h-screen bg-gray-50 py-8">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="bg-white rounded-2xl shadow-lg border border-gray-100 mb-8">
                        <div className="px-8 py-6">
                            <div className="flex justify-between items-start">
                                <div className="flex items-center space-x-4 space-x-reverse">
                                    <div className="p-3 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-xl">
                                        <FaMoneyBillWave className="w-8 h-8 text-blue-600" />
                                    </div>
                                    <div>
                                        <h1 className="text-3xl font-bold text-gray-900 mb-2">
                                            مدیریت درخواست‌های کریدیت
                                        </h1>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-3 space-x-reverse">

                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Enhanced Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
                        <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-blue-700 mb-1">
                                            کل درخواست‌ها
                                        </p>
                                        <p className="text-3xl font-bold text-blue-900">
                                            {stats?.total || 0}
                                        </p>
                                        <p className="text-xs text-blue-600 mt-1">
                                            کل درخواست‌های ارسالی
                                        </p>
                                    </div>
                                    <div className="p-3 bg-blue-200 rounded-full group-hover:bg-blue-300 transition-colors">
                                        <FaChartLine className="w-6 h-6 text-blue-700" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-amber-50 to-amber-100 hover:from-amber-100 hover:to-amber-200">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-amber-700 mb-1">
                                            در انتظار تأیید
                                        </p>
                                        <p className="text-3xl font-bold text-amber-900">
                                            {stats?.pending || 0}
                                        </p>
                                        <p className="text-xs text-amber-600 mt-1">
                                            نیاز به بررسی
                                        </p>
                                    </div>
                                    <div className="p-3 bg-amber-200 rounded-full group-hover:bg-amber-300 transition-colors">
                                        <FaClock className="w-6 h-6 text-amber-700" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-emerald-50 to-emerald-100 hover:from-emerald-100 hover:to-emerald-200">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-emerald-700 mb-1">
                                            مبلغ در انتظار
                                        </p>
                                        <p className="text-2xl font-bold text-emerald-900">
                                            {formatCurrency(stats?.pending_amount || 0)}
                                        </p>
                                        <p className="text-xs text-emerald-600 mt-1">
                                            افغانی
                                        </p>
                                    </div>
                                    <div className="p-3 bg-emerald-200 rounded-full group-hover:bg-emerald-300 transition-colors">
                                        <FaMoneyBillWave className="w-6 h-6 text-emerald-700" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-green-50 to-green-100 hover:from-green-100 hover:to-green-200">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-green-700 mb-1">
                                            تأیید شده
                                        </p>
                                        <p className="text-3xl font-bold text-green-900">
                                            {stats?.approved || 0}
                                        </p>
                                        <p className="text-xs text-green-600 mt-1">
                                            درخواست‌های تأیید شده
                                        </p>
                                    </div>
                                    <div className="p-3 bg-green-200 rounded-full group-hover:bg-green-300 transition-colors">
                                        <FaCheckCircle className="w-6 h-6 text-green-700" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-gray-50 to-gray-100 hover:from-gray-100 hover:to-gray-200">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-gray-700 mb-1">
                                            لغو شده
                                        </p>
                                        <p className="text-3xl font-bold text-gray-900">
                                            {stats?.cancelled || 0}
                                        </p>
                                        <p className="text-xs text-gray-600 mt-1">
                                            درخواست‌های لغو شده
                                        </p>
                                    </div>
                                    <div className="p-3 bg-gray-200 rounded-full group-hover:bg-gray-300 transition-colors">
                                        <FaBan className="w-6 h-6 text-gray-700" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                    </div>

                    {/* Advanced Filters */}
                    <AdvancedFilter
                        onReset={resetFilters}
                        resultCount={topupRequests?.total || 0}
                        defaultOpen={false}
                    >
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">
                                    جستجو
                                </label>
                                <div className="relative">
                                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                                    <Input
                                        placeholder="جستجو بر اساس شماره درخواست..."
                                        value={searchTerm}
                                        onChange={(e) =>
                                            setSearchTerm(e.target.value)
                                        }
                                        className="pl-10 py-3.5 rounded-xl border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">
                                    وضعیت
                                </label>
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="block w-full px-3 py-3.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                >
                                    <option value="">همه وضعیت‌ها</option>
                                    <option value="pending">در انتظار</option>
                                    <option value="approved">تأیید شده</option>
                                    <option value="rejected">رد شده</option>
                                    <option value="cancelled">لغو شده</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">
                                    اولویت
                                </label>
                                <select
                                    value={priorityFilter}
                                    onChange={(e) => setPriorityFilter(e.target.value)}
                                    className="block w-full px-3 py-3.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                >
                                    <option value="">همه اولویت‌ها</option>
                                    <option value="low">پایین</option>
                                    <option value="normal">عادی</option>
                                    <option value="high">بالا</option>
                                    <option value="urgent">فوری</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">
                                    آژانس
                                </label>
                                <Autocomplete
                                    options={allAgencies}
                                    value={agencyFilter}
                                    onSelect={(agency) => {
                                        setAgencyFilter(agency ? agency.id.toString() : "");
                                    }}
                                    placeholder="جستجو و انتخاب آژانس..."
                                    displayKey="name"
                                    valueKey="id"
                                    searchKeys={["name", "license_number"]}
                                    clearable={true}
                                    className="w-full"
                                    noResultsText="هیچ آژانسی یافت نشد"
                                    disabled={loading}
                                    dir="rtl"
                                    maxHeight="300px"
                                />
                            </div>

                        </div>
                    </AdvancedFilter>

                    {/* Enhanced Requests List */}
                    <Card className="bg-white rounded-2xl shadow-lg border border-gray-100">


                        <CardContent noPadding className="p-0">
                            {loading ? (
                                <div className="p-6">
                                    <div className="space-y-4">
                                        {[1, 2, 3].map((i) => (
                                            <SkeletonCard
                                                key={i}
                                                showImage={true}
                                                showActions={true}
                                            />
                                        ))}
                                    </div>
                                </div>
                            ) : (filteredRequests && filteredRequests.length > 0) || (requests && requests.length > 0) ? (
                                <>
                                    {/* Desktop Table View */}
                                    <div className="hidden lg:block">
                                        <div className="overflow-x-auto">
                                            <table className="min-w-full divide-y divide-gray-200">
                                                <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                                                    <tr>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaMoneyBillWave className="w-4 h-4 text-gray-500" />
                                                                <span>
                                                                    درخواست
                                                                </span>
                                                            </div>
                                                        </th>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaBuilding className="w-4 h-4 text-gray-500" />
                                                                <span>
                                                                    آژانس
                                                                </span>
                                                            </div>
                                                        </th>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaCoins className="w-4 h-4 text-gray-500" />
                                                                <span>
                                                                    مبلغ
                                                                </span>
                                                            </div>
                                                        </th>
                                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <FaCreditCard className="w-4 h-4 text-gray-500" />
                                                            <span>
                                                                روش پرداخت
                                                            </span>
                                                        </div>
                                                    </th>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaCheckCircle className="w-4 h-4 text-gray-500" />
                                                                <span>
                                                                    وضعیت
                                                                </span>
                                                            </div>
                                                        </th>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaArrowUp className="w-4 h-4 text-gray-500" />
                                                                <span>
                                                                    اولویت
                                                                </span>
                                                            </div>
                                                        </th>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaCalendarAlt className="w-4 h-4 text-gray-500" />
                                                                <span>
                                                                    تاریخ
                                                                </span>
                                                            </div>
                                                        </th>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaCog className="w-4 h-4 text-gray-500" />
                                                                <span>
                                                                    عملیات
                                                                </span>
                                                            </div>
                                                        </th>
                                                    </tr>
                                                </thead>

                                                <tbody className="bg-white divide-y divide-gray-100">
                                                    {(filteredRequests && filteredRequests.length > 0 ? filteredRequests : requests).map((request) => (
                                                        <tr
                                                            key={request.id}
                                                            className="hover:bg-gray-50 transition-colors"
                                                        >
                                                            <td className="px-6 py-5 border-l border-gray-100">
                                                                <div className="flex items-center space-x-4 space-x-reverse">
                                                                    <div className="flex-1 min-w-0">
                                                                        <div className="text-base font-semibold text-gray-900 truncate">
                                                                            #
                                                                            {
                                                                                request.id
                                                                            }
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-5 border-l border-gray-100">
                                                                <div className="space-y-1">
                                                                    <div className="text-sm font-medium text-gray-900">
                                                                        {
                                                                            request
                                                                                .agency
                                                                                ?.name
                                                                        }
                                                                    </div>
                                                                    <div className="text-sm text-gray-600">
                                                                        {
                                                                            request
                                                                                .agency
                                                                                ?.license_number
                                                                        }
                                                                    </div>
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-5 border-l border-gray-100">
                                                                <div className="text-lg font-bold text-blue-600">
                                                                    {formatCurrency(
                                                                        request.amount
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-5 border-l border-gray-100">
                                                                <div className="flex items-center space-x-2 space-x-reverse text-sm text-gray-800">
                                                                    {getPaymentMethodInfo(request.payment_method).icon}
                                                                    <span>{getPaymentMethodInfo(request.payment_method).label}</span>
                                                                </div>
                                                                {request.payment_method === 'bank_transfer' && (
                                                                    <div className="text-xs text-gray-600 mt-1 space-y-0.5">
                                                                        {request.bank_name && <div>بانک: {request.bank_name}</div>}
                                                                        {request.account_number && <div>حساب: {request.account_number}</div>}
                                                                        {request.reference_number && <div>ریف/شناسه: {request.reference_number}</div>}
                                                                    </div>
                                                                )}
                                                            </td>
                                                            <td className="px-6 py-5 border-l border-gray-100">
                                                                {getStatusBadge(
                                                                    request.status
                                                                )}
                                                            </td>
                                                            <td className="px-6 py-5 border-l border-gray-100">
                                                                {getPriorityBadge(
                                                                    request.priority
                                                                )}
                                                            </td>
                                                            <td className="px-6 py-5 border-l border-gray-100">
                                                                <div className="text-sm text-gray-600">
                                                                    {formatDate(
                                                                        request.created_at
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-5">
                                                                <div className="flex items-center space-x-3 space-x-reverse">
                                                                    <button
                                                                        onClick={() =>
                                                                            showDetails(
                                                                                request
                                                                            )
                                                                        }
                                                                        className="inline-flex items-center px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all duration-200 hover:scale-105"
                                                                        title="مشاهده"
                                                                    >
                                                                        <FaEye className="w-4 h-4 ml-2" />
                                                                        مشاهده
                                                                    </button>

                                                                    {/* Only show actions button for pending requests */}
                                                                    {request.status === 'pending' && (
                                                                        <div className="">
                                                                            <button
                                                                                ref={(el) => buttonRefs.current[request.id] = el}
                                                                                onClick={(e) => handleDropdownToggle(request.id, e)}
                                                                                className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition-all duration-200 hover:scale-105"
                                                                                title="عملیات بیشتر"
                                                                            >
                                                                                <FaEllipsisV className="w-4 h-4" />
                                                                            </button>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>{" "}
                                            {/* ✅ این خط اضافه شد */}
                                        </div>
                                    </div>

                                    {/* Mobile Card View */}
                                    <div className="lg:hidden divide-y divide-gray-200">
                                        {(filteredRequests && filteredRequests.length > 0 ? filteredRequests : requests).map((request) => (
                                            <div key={request.id} className="p-4 hover:bg-gray-50 transition-colors">
                                                <div className="flex items-start justify-between">
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center space-x-3 space-x-reverse mb-2">
                                                            <h3 className="text-lg font-semibold text-gray-900">
                                                                #{request.id}
                                                            </h3>
                                                            {getStatusBadge(request.status)}
                                                        </div>

                                                        <div className="space-y-2">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaBuilding className="w-4 h-4 text-gray-400" />
                                                                <span className="text-sm text-gray-600">
                                                                    {request.agency?.name}
                                                                </span>
                                                            </div>

                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaCoins className="w-4 h-4 text-gray-400" />
                                                                <span className="text-lg font-bold text-blue-600">
                                                                    {formatCurrency(request.amount)}
                                                                </span>
                                                            </div>

                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                {getPaymentMethodInfo(request.payment_method).icon}
                                                                <span className="text-sm text-gray-700">
                                                                    {getPaymentMethodInfo(request.payment_method).label}
                                                                </span>
                                                            </div>
                                                            {request.payment_method === 'bank_transfer' && (
                                                                <div className="text-xs text-gray-600 space-y-0.5">
                                                                    {request.bank_name && <div>بانک: {request.bank_name}</div>}
                                                                    {request.account_number && <div>حساب: {request.account_number}</div>}
                                                                    {request.reference_number && <div>ریف/شناسه: {request.reference_number}</div>}
                                                                </div>
                                                            )}
                                                            {request.voucher_image_url && (
                                                                <div className="pt-1">
                                                                    <img
                                                                        src={request.voucher_image_url}
                                                                        alt="وچر"
                                                                        className="h-14 w-auto object-contain rounded border cursor-pointer bg-white"
                                                                        onClick={() => setPreviewSrc(request.voucher_image_url)}
                                                                    />
                                                                </div>
                                                            )}

                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaCalendarAlt className="w-4 h-4 text-gray-400" />
                                                                <span className="text-sm text-gray-600">
                                                                    {formatDate(request.created_at)}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center space-x-2 space-x-reverse">
                                                        <button
                                                            onClick={() => showDetails(request)}
                                                            className="inline-flex items-center px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all duration-200"
                                                            title="مشاهده"
                                                        >
                                                            <FaEye className="w-4 h-4 ml-1" />
                                                        </button>

                                                        {/* Only show actions button for pending requests */}
                                                        {request.status === 'pending' && (
                                                            <button
                                                                ref={(el) => buttonRefs.current[request.id] = el}
                                                                onClick={(e) => handleDropdownToggle(request.id, e)}
                                                                className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition-all duration-200"
                                                                title="عملیات بیشتر"
                                                            >
                                                                <FaEllipsisV className="w-4 h-4" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <div className="text-center py-16 px-6 text-gray-500">
                                    <FaMoneyBillWave className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">
                                        هیچ درخواستی یافت نشد
                                    </h3>
                                    <p className="text-gray-500">
                                        درخواست‌های کریدیت بر اساس فیلترهای
                                        اعمال شده یافت نشد
                                    </p>
                                    <Button
                                        onClick={resetFilters}
                                        variant="outline"
                                        className="mt-4"
                                    >
                                        پاک کردن فیلترها
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Modern Pagination */}
                    {topupRequests && (
                        <ModernPagination
                            links={topupRequests.links}
                            meta={topupRequests}
                            className="mt-6"
                            onPageChange={() => {
                                // Scroll to top when page changes
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                        />
                    )}
                </div>
            </div>

            {/* Modals */}
            <ApprovalModal
                isOpen={showApprovalModal}
                onClose={() => setShowApprovalModal(false)}
                onConfirm={handleApprove}
                type="approve"
                title="تأیید درخواست کریدیت"
                description={
                    selectedRequest
                        ? `آیا از تأیید درخواست کریدیت به مبلغ ${formatCurrency(
                              selectedRequest.amount
                          )} برای آژانس ${
                              selectedRequest.agency?.name
                          } اطمینان دارید؟`
                        : ""
                }
                isLoading={processingRequest !== null}
                requireReason={false}
            />

            <ApprovalModal
                isOpen={showRejectModal}
                onClose={() => setShowRejectModal(false)}
                onConfirm={handleReject}
                type="reject"
                title="رد درخواست کریدیت"
                description={
                    selectedRequest
                        ? `درخواست کریدیت به مبلغ ${formatCurrency(
                              selectedRequest.amount
                          )} برای آژانس ${
                              selectedRequest.agency?.name
                          } رد خواهد شد.`
                        : ""
                }
                isLoading={processingRequest !== null}
                requireReason={true}
                reasonLabel="دلیل رد درخواست"
                reasonPlaceholder="لطفاً دلیل رد درخواست را به طور کامل شرح دهید..."
            />

            <ReusableModal
                isOpen={showDetailModal}
                onClose={() => setShowDetailModal(false)}
                title={
                    selectedRequest
                        ? `جزئیات درخواست #${selectedRequest.id}`
                        : ""
                }
                size="lg"
            >
                {selectedRequest && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    آژانس
                                </label>
                                <p className="text-gray-900">
                                    {selectedRequest.agency?.name}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    مبلغ
                                </label>
                                <p className="text-blue-600 font-semibold text-lg">
                                    {formatCurrency(selectedRequest.amount)}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    وضعیت
                                </label>
                                {getStatusBadge(selectedRequest.status)}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    اولویت
                                </label>
                                {getPriorityBadge(selectedRequest.priority)}
                            </div>
                            {selectedRequest.risk_score !== undefined && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        ریسک
                                    </label>
                                    {getRiskBadge(selectedRequest.risk_score)}
                                </div>
                            )}
                            <div className="col-span-2">
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    روش پرداخت
                                </label>
                                <div className="flex items-center space-x-2 space-x-reverse text-gray-800">
                                    {getPaymentMethodInfo(selectedRequest.payment_method).icon}
                                    <span>{getPaymentMethodInfo(selectedRequest.payment_method).label}</span>
                                </div>
                                {selectedRequest.payment_method === 'bank_transfer' && (
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-2 text-sm text-gray-700">
                                        {selectedRequest.bank_name && (
                                            <div className="bg-gray-50 p-2 rounded border">بانک: {selectedRequest.bank_name}</div>
                                        )}
                                        {selectedRequest.account_number && (
                                            <div className="bg-gray-50 p-2 rounded border">حساب: {selectedRequest.account_number}</div>
                                        )}
                                        {selectedRequest.reference_number && (
                                            <div className="bg-gray-50 p-2 rounded border">ریف/شناسه: {selectedRequest.reference_number}</div>
                                        )}
                                    </div>
                                )}
                            </div>
                            {selectedRequest.voucher_image_url && (
                                <div className="col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        تصویر/رسید
                                    </label>
                                    <img
                                        src={selectedRequest.voucher_image_url}
                                        alt="وچر"
                                        className="h-40 w-auto object-contain rounded border bg-white cursor-pointer"
                                        onClick={() => setPreviewSrc(selectedRequest.voucher_image_url)}
                                    />
                                </div>
                            )}
                        </div>
                        {selectedRequest.notes && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    یادداشت
                                </label>
                                <p className="text-gray-700 bg-gray-50 p-3 rounded">
                                    {selectedRequest.notes}
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </ReusableModal>

            {/* Image Preview Modal */}
            {previewSrc && (
                <div
                    className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/70 p-4"
                    onClick={() => setPreviewSrc(null)}
                >
                    <div className="relative max-w-full max-h-full">
                        <img
                            src={previewSrc}
                            alt="پیش‌نمایش"
                            className="max-h-[85vh] max-w-[90vw] object-contain rounded shadow-2xl"
                            onClick={(e) => e.stopPropagation()}
                        />
                        <button
                            type="button"
                            onClick={() => setPreviewSrc(null)}
                            className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-white text-gray-800 shadow-lg flex items-center justify-center hover:bg-gray-100"
                            aria-label="بستن پیش‌نمایش"
                            title="بستن"
                        >
                            ✕
                        </button>
                    </div>
                </div>
            )}

            {/* Portal Dropdown Menu */}
            {openDropdown && createPortal(
                <div
                    className="fixed bg-white rounded-lg shadow-xl border border-gray-200 z-[9999] transition-all duration-200 ease-out animate-in fade-in-0 slide-in-from-top-2"
                    style={{
                        left: `${dropdownPosition.x}px`,
                        top: `${dropdownPosition.y}px`,
                        width: `${dropdownPosition.width}px`,
                    }}
                >
                    <div dir="rtl" className="py-1">

                        {/* Approval (Only for pending requests) */}
                        {(filteredRequests && filteredRequests.length > 0 ? filteredRequests : requests).find(r => r.id === openDropdown)?.status === 'pending' && (
                            <>
                                <button
                                    onClick={() => {
                                        const request = (filteredRequests && filteredRequests.length > 0 ? filteredRequests : requests).find(r => r.id === openDropdown);
                                        if (request) {
                                            showApprovalDialog(request);
                                        }
                                        setOpenDropdown(null);
                                    }}
                                    className="flex items-center w-full px-4 py-2 text-sm text-green-600 hover:bg-green-50 transition-colors"
                                    disabled={processingRequest === openDropdown}
                                >
                                    <FaCheckCircle className="w-4 h-4 ml-3" />
                                    تأیید درخواست
                                </button>

                                <button
                                    onClick={() => {
                                        const request = (filteredRequests && filteredRequests.length > 0 ? filteredRequests : requests).find(r => r.id === openDropdown);
                                        if (request) {
                                            showRejectDialog(request);
                                        }
                                        setOpenDropdown(null);
                                    }}
                                    className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                    disabled={processingRequest === openDropdown}
                                >
                                    <FaTimesCircle className="w-4 h-4 ml-3" />
                                    رد درخواست
                                </button>
                            </>
                        )}
                    </div>
                </div>,
                document.body
            )}
        </AdminLayout>
    );
}

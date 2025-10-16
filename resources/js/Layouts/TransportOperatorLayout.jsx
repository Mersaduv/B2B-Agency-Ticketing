import { Head, Link, usePage } from "@inertiajs/react";
import { useState, useEffect } from "react";
import { MdDashboard } from "react-icons/md";
import { FaBus, FaRoute, FaCalendarAlt, FaChair, FaBoxes, FaDollarSign, FaCogs, FaChartLine, FaFileAlt, FaShieldAlt, FaUsers, FaCog } from "react-icons/fa";
import { FaTruck, FaMapMarkedAlt, FaClock, FaTicketAlt, FaWarehouse, FaPercentage, FaHandshake, FaChartBar, FaCertificate, FaUserCog } from "react-icons/fa";

export default function TransportOperatorLayout({ children, title = "پنل ترانسپورت" }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [expandedMenus, setExpandedMenus] = useState({});
    const [userDropdownOpen, setUserDropdownOpen] = useState(false);
    const { auth, url } = usePage().props;
    const user = auth?.user;
    const company = user?.company;

    // Verification Status functions
    const getVerificationStatus = () => {
        if (!company) return 'unknown';
        return company.verification_status || 'pending';
    };

    const isVerificationApproved = () => {
        return getVerificationStatus() === 'approved';
    };

    const isVerificationPending = () => {
        return getVerificationStatus() === 'pending';
    };

    const isVerificationRejected = () => {
        return getVerificationStatus() === 'rejected';
    };

    const isVerificationUnderReview = () => {
        return getVerificationStatus() === 'under_review';
    };

    const getVerificationStatusMessage = () => {
        const status = getVerificationStatus();
        switch (status) {
            case 'approved':
                return 'احراز هویت تایید شده';
            case 'pending':
                return 'در انتظار احراز هویت';
            case 'rejected':
                return 'احراز هویت رد شده';
            case 'under_review':
                return 'در حال بررسی';
            default:
                return 'لطفاً مدارک احراز هویت خود را ارسال کنید';
        }
    };

    const toggleMenu = (menuName) => {
        setExpandedMenus((prev) => ({
            ...prev,
            [menuName]: !prev[menuName],
        }));
    };

    const toggleUserDropdown = () => {
        setUserDropdownOpen(!userDropdownOpen);
    };

    // Function to check if a menu item is active
    const isActive = (href) => {
        const currentPath = window.location.pathname;

        // Exact match
        if (href === currentPath) return true;

        // For dashboard, only match exact path
        if (href === "/transport" && currentPath === "/transport") return true;

        // For other paths, check if current path starts with href followed by '/' or end of string
        if (href !== "/transport" && href !== "/" && currentPath.startsWith(href)) {
            const nextChar = currentPath[href.length];
            return nextChar === "/" || nextChar === undefined;
        }

        return false;
    };

    // Function to check if any child is active
    const hasActiveChild = (children) => {
        if (!children) return false;
        return children.some(child => isActive(child.href));
    };

    // Auto-expand menus with active children
    useEffect(() => {
        const newExpandedMenus = {};
        navigation.forEach(item => {
            if (item.children && hasActiveChild(item.children)) {
                newExpandedMenus[item.name] = true;
            }
        });
        setExpandedMenus(newExpandedMenus);
    }, []);

    const navigation = [
        {
            name: "داشبورد",
            href: "/transport",
            icon: MdDashboard,
            current: true,
        },
        {
            name: "مدیریت ناوگان",
            href: "/transport/fleet",
            icon: FaTruck,
            children: [
                { name: "لیست اتوبوس‌ها", href: "/transport/fleet/vehicles" },
                { name: "پروفایل اتوبوس", href: "/transport/fleet/vehicle-profile" },
                { name: "سرویس‌ها و تعمیرات", href: "/transport/fleet/maintenance" },
                { name: "مدیریت رانندگان", href: "/transport/fleet/drivers" },
                { name: "تخصیص راننده", href: "/transport/fleet/assign-driver" },
            ],
        },
        {
            name: "مسیرها و برنامه‌ریزی",
            href: "/transport/routes",
            icon: FaRoute,
            children: [
                { name: "مسیرهای من", href: "/transport/routes" },
                { name: "ایستگاه‌ها و ترمینال‌ها", href: "/transport/routes/stops" },
                { name: "برنامه‌های تکراری", href: "/transport/routes/recurring" },
                { name: "آپلود دسته‌ای", href: "/transport/routes/bulk-upload" },
            ],
        },
        {
            name: "سفرها",
            href: "/transport/trips",
            icon: FaBus,
            children: [
                { name: "سفرهای آینده", href: "/transport/trips/upcoming" },
                { name: "ایجاد سفر جدید", href: "/transport/trips/create" },
                { name: "ویرایش نقشه صندلی", href: "/transport/trips/seat-map" },
                { name: "مانیفست سفر", href: "/transport/trips/manifest" },
            ],
        },
        {
            name: "موجودی و موجودیت",
            href: "/transport/inventory",
            icon: FaWarehouse,
            children: [
                { name: "وضعیت صندلی‌ها (زنده)", href: "/transport/inventory/seat-availability" },
                { name: "قوانین نگهداری", href: "/transport/inventory/hold-rules" },
                { name: "صندلی‌های مسدود", href: "/transport/inventory/blocked-seats" },
            ],
        },
        {
            name: "قیمت‌گذاری و قوانین",
            href: "/transport/pricing",
            icon: FaDollarSign,
            children: [
                { name: "تعرفه‌های پایه", href: "/transport/pricing/base-fares" },
                { name: "قیمت‌گذاری پویا", href: "/transport/pricing/dynamic" },
                { name: "قوانین تخفیف", href: "/transport/pricing/discounts" },
                { name: "تنظیمات کمیسیون", href: "/transport/pricing/commission" },
            ],
        },
        {
            name: "ادغام و کانال‌ها",
            href: "/transport/integration",
            icon: FaCogs,
            children: [
                { name: "کلیدهای API", href: "/transport/integration/api-keys" },
                { name: "تنظیمات کانال", href: "/transport/integration/channels" },
                { name: "لاگ‌های همگام‌سازی", href: "/transport/integration/sync-logs" },
            ],
        },
        {
            name: "عملیات",
            href: "/transport/operations",
            icon: FaClock,
            children: [
                { name: "چک‌این و سوار شدن", href: "/transport/operations/checkin" },
                { name: "مدیریت تاخیر و لغو", href: "/transport/operations/delays" },
                { name: "گزارش حوادث", href: "/transport/operations/incidents" },
                { name: "تنظیمات اپ موبایل", href: "/transport/operations/mobile-app" },
            ],
        },
        {
            name: "مالی و تسویه",
            href: "/transport/finance",
            icon: FaHandshake,
            children: [
                { name: "داشبورد فروش", href: "/transport/finance/sales-dashboard" },
                { name: "پرداخت‌ها", href: "/transport/finance/payouts" },
                { name: "فاکتورها", href: "/transport/finance/invoices" },
                { name: "بازگشت و چارج‌بک", href: "/transport/finance/refunds" },
            ],
        },
        {
            name: "گزارش‌ها و تحلیل",
            href: "/transport/reports",
            icon: FaChartBar,
            children: [
                { name: "گزارش اشغال", href: "/transport/reports/occupancy" },
                { name: "گزارش درآمد", href: "/transport/reports/revenue" },
                { name: "عملکرد رانندگان", href: "/transport/reports/driver-performance" },
                { name: "مرکز صادرات", href: "/transport/reports/export" },
            ],
        },
        {
            name: "انطباق و مدارک",
            href: "/transport/compliance",
            icon: FaCertificate,
            children: [
                { name: "آپلود گواهینامه‌ها", href: "/transport/compliance/certificates" },
                { name: "ردیابی حسابرسی", href: "/transport/compliance/audit-trail" },
            ],
        },
        {
            name: "مدیریت و کارکنان",
            href: "/transport/staff",
            icon: FaUserCog,
            hasWarning: !isVerificationApproved() && (isVerificationPending() || isVerificationRejected() || isVerificationUnderReview()),
            children: [
                {
                    name: "احراز هویت",
                    href: "/transport/staff/verification",
                    hasWarning: !isVerificationApproved() && (isVerificationPending() || isVerificationRejected() || isVerificationUnderReview())
                },
                { name: "پروفایل شرکت", href: "/transport/staff/company-profile" },
                { name: "مدیریت کارکنان", href: "/transport/staff" },
                { name: "کاربران و نقش‌ها", href: "/transport/staff/users-roles" },
            ],
        },
        {
            name: "تنظیمات",
            href: "/transport/settings",
            icon: FaCog,
            children: [
                { name: "اعلان‌ها", href: "/transport/settings/notifications" },
                { name: "لاگ‌های حسابرسی", href: "/transport/settings/audit-logs" },
            ],
        },
    ];

    return (
        <>
            <Head title={title} />
            <div className="min-h-screen bg-gray-50" dir="rtl">
                {/* Sidebar */}
                <div
                    className={`fixed inset-y-0 right-0 z-50 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out ${
                        sidebarOpen ? "translate-x-0" : "translate-x-full"
                    } lg:translate-x-0`}
                >
                    <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
                        <div className="flex items-center">
                            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                                <FaTruck className="w-6 h-6 text-white" />
                            </div>
                            <div className="mr-4">
                                <h1 className="text-xl font-bold text-gray-900">
                                    پنل ترانسپورت
                                </h1>
                                <p className="text-xs text-gray-500">
                                    مدیریت شرکت حمل‌ونقل
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => setSidebarOpen(false)}
                            className="lg:hidden p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                        >
                            <svg
                                className="w-6 h-6"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        </button>
                    </div>

                    <nav className="mt-6 px-3 flex-1 pb-[180px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100 hover:scrollbar-thumb-gray-400 h-screen">
                        <div className="space-y-0">
                            {navigation.map((item) => (
                                <div key={item.name} className="">
                                    {item.children ? (
                                        <button
                                            onClick={() =>
                                                toggleMenu(item.name)
                                            }
                                            className={`group w-full flex items-center px-2 py-1.5 text-sm font-medium rounded-lg transition-all duration-200 border ${
                                                hasActiveChild(item.children)
                                                    ? 'bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 shadow-sm border-blue-200'
                                                    : 'text-gray-700 hover:bg-gradient-to-r hover:from-sky-50 hover:to-emerald-50 hover:text-sky-700 hover:shadow-sm border-transparent hover:border-blue-200'
                                            }`}
                                        >
                                            <div className="w-12 h-12 bg-gray-100 group-hover:bg-blue-100 rounded-lg flex items-center justify-center ml-3 transition-colors">
                                                {typeof item.icon === 'function' ? (
                                                    <item.icon className="w-7 h-7 text-gray-500 group-hover:text-blue-600" />
                                                ) : (
                                                    <svg
                                                        className="w-7 h-7 text-gray-500 group-hover:text-blue-600"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={2}
                                                            d={item.icon}
                                                        />
                                                    </svg>
                                                )}
                                            </div>
                                            <div className="flex-1 text-right flex items-center justify-between">
                                                <span>{item.name}</span>
                                                {item.hasWarning && (
                                                    <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse ml-2"></div>
                                                )}
                                            </div>
                                            <svg
                                                className={`w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-all duration-300 ease-in-out ${
                                                    expandedMenus[item.name]
                                                        ? "rotate-180"
                                                        : "rotate-0"
                                                }`}
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M19 9l-7 7-7-7"
                                                />
                                            </svg>
                                        </button>
                                    ) : (
                                        <Link
                                            href={item.href}
                                            className={`mb-3 group flex items-center px-2 py-1.5 text-sm font-medium rounded-lg transition-all duration-200 border ${
                                                isActive(item.href)
                                                    ? 'bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 shadow-sm border-blue-200'
                                                    : 'text-gray-700 hover:bg-gradient-to-r hover:from-sky-50 hover:to-emerald-50 hover:text-blue-700 hover:shadow-sm border-transparent hover:border-blue-200'
                                            }`}
                                        >
                                            <div className="w-12 h-12 bg-gray-100 group-hover:bg-blue-100 rounded-lg flex items-center justify-center ml-3 transition-colors">
                                                {typeof item.icon === 'function' ? (
                                                    <item.icon className="w-7 h-7 text-gray-500 group-hover:text-blue-600" />
                                                ) : (
                                                    <svg
                                                        className="w-7 h-7 text-gray-500 group-hover:text-blue-600"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={2}
                                                            d={item.icon}
                                                        />
                                                    </svg>
                                                )}
                                            </div>
                                            <div className="flex-1 text-right flex items-center justify-between">
                                                <span>{item.name}</span>
                                                {item.hasWarning && (
                                                    <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse ml-2"></div>
                                                )}
                                            </div>
                                        </Link>
                                    )}

                                    {item.children && (
                                        <div
                                            className={`mr space-y-1 bg-gray-50 rounded-lg p-2 overflow-hidden transition-all duration-300 ease-in-out z-40 ${
                                                expandedMenus[item.name]
                                                    ? "max-h-96 opacity-100 transform translate-y-0"
                                                    : "max-h-0 opacity-0 transform -translate-y-2"
                                            }`}
                                        >
                                            {item.children.map((child) => (
                                                <Link
                                                    key={child.name}
                                                    href={child.href}
                                                    className={`block px-3 py-3  text-sm rounded-lg transition-all duration-200 ${
                                                        isActive(child.href)
                                                            ? 'bg-white text-blue-700 shadow-sm font-medium'
                                                            : 'text-gray-600 hover:bg-white hover:text-blue-700 hover:shadow-sm'
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span>
                                                            {child.name}
                                                        </span>
                                                        {child.hasWarning && (
                                                            <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse"></div>
                                                        )}
                                                    </div>
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </nav>

                    {/* User Info - Fixed at bottom */}
                    <div className="sticky bottom-0 p-3 border-t border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
                        <div className="relative">
                            <button
                                onClick={toggleUserDropdown}
                                className="w-full flex items-center p-1.5 rounded-lg hover:bg-sky-100 transition-colors"
                            >
                                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                                    <span className="text-white text-sm font-bold">
                                        {user?.name?.charAt(0)?.toUpperCase() ||
                                            "T"}
                                    </span>
                                </div>
                                <div className="mr-3 flex-1 text-right">
                                    <p className="text-sm font-semibold text-gray-900">
                                        {user?.fullname || user?.name}
                                    </p>
                                    <p className="text-xs text-blue-600 font-medium">
                                        @{user?.username}
                                    </p>
                                </div>
                                <svg
                                    className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${
                                        userDropdownOpen ? "rotate-180" : ""
                                    }`}
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M19 9l-7 7-7-7"
                                    />
                                </svg>
                            </button>

                            {/* User Dropdown */}
                            {userDropdownOpen && (
                                <div className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden z-50">
                                    <div className="py-2">
                                        <div className="px-4 py-2 border-b border-gray-100">
                                            <p className="text-sm font-semibold text-gray-900">
                                                {user?.fullname || user?.name}
                                            </p>
                                            <p className="text-xs text-gray-500">
                                                @{user?.username} •{" "}
                                                {user?.email}
                                            </p>
                                        </div>

                                        <Link
                                            href="/profile"
                                            className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                        >
                                            <svg
                                                className="w-4 h-4 ml-3"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                                                />
                                            </svg>
                                            پروفایل
                                        </Link>

                                        <Link
                                            href="/help"
                                            className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                        >
                                            <svg
                                                className="w-4 h-4 ml-3"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                                />
                                            </svg>
                                            راهنما
                                        </Link>

                                        <Link
                                            href="/logout"
                                            method="post"
                                            className="flex items-center px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors w-full"
                                        >
                                            <svg
                                                className="w-4 h-4 ml-3"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                                                />
                                            </svg>
                                            خروج
                                        </Link>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <div className="lg:mr-64 mt-10">
                    {/* Verification Status Banner */}
                    {!isVerificationApproved() && (
                        <div className="fixed top-16 left-0 right-0 lg:right-64 z-30">
                            <div
                                className={`mx-4 mt-4 p-4 rounded-lg border-l-4 ${
                                    isVerificationRejected()
                                        ? "bg-red-50 border-red-500"
                                        : isVerificationPending()
                                        ? "bg-yellow-50 border-yellow-500"
                                        : "bg-blue-50 border-blue-500"
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3 space-x-reverse">
                                        <div
                                            className={`w-3 h-3 rounded-full ${
                                                isVerificationRejected()
                                                    ? "bg-red-500"
                                                    : isVerificationPending()
                                                    ? "bg-yellow-500"
                                                    : "bg-blue-500"
                                            }`}
                                        ></div>
                                        <div>
                                            <h3
                                                className={`text-sm font-semibold ${
                                                    isVerificationRejected()
                                                        ? "text-red-800"
                                                        : isVerificationPending()
                                                        ? "text-yellow-800"
                                                        : "text-blue-800"
                                                }`}
                                            >
                                                {getVerificationStatusMessage()}
                                            </h3>
                                            <p
                                                className={`text-xs ${
                                                    isVerificationRejected()
                                                        ? "text-red-600"
                                                        : isVerificationPending()
                                                        ? "text-yellow-600"
                                                        : "text-blue-600"
                                                }`}
                                            >
                                                {isVerificationRejected()
                                                    ? "لطفاً مدارک خود را مجدداً ارسال کنید"
                                                    : isVerificationPending()
                                                    ? "مدارک شما در انتظار بررسی است"
                                                    : "برای دسترسی کامل به سیستم، مدارک احراز هویت خود را ارسال کنید"}
                                            </p>
                                        </div>
                                    </div>
                                    <Link
                                        href="/transport/staff/verification"
                                        className={`px-4 py-2 text-xs font-medium rounded-md transition-colors ${
                                            isVerificationRejected()
                                                ? "bg-red-600 text-white hover:bg-red-700"
                                                : isVerificationPending()
                                                ? "bg-yellow-600 text-white hover:bg-yellow-700"
                                                : "bg-blue-600 text-white hover:bg-blue-700"
                                        }`}
                                    >
                                        {isVerificationRejected()
                                            ? "ارسال مجدد"
                                            : "احراز هویت"}
                                    </Link>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Top Bar */}
                    <div className="fixed top-0 left-0 right-0 lg:right-64 z-40 bg-white shadow-lg border-b border-gray-200">
                        <div className="flex items-center justify-between h-16 px-6">
                            <div className="flex items-center">
                                <button
                                    onClick={() => setSidebarOpen(true)}
                                    className="lg:hidden p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
                                >
                                    <svg
                                        className="w-6 h-6"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M4 6h16M4 12h16M4 18h16"
                                        />
                                    </svg>
                                </button>
                                <div className="mr-4">
                                    <h1 className="text-xl font-bold text-gray-900">
                                        {title}
                                    </h1>
                                    <p className="text-sm text-gray-500">
                                        مدیریت شرکت حمل‌ونقل
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center space-x-3 space-x-reverse">
                                {/* System Status */}
                                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-4 py-2 rounded-lg border border-blue-200">
                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                                        <span className="text-xs text-gray-600">
                                            وضعیت
                                        </span>
                                    </div>
                                    <p className="text-sm font-bold text-blue-700">
                                        سیستم فعال
                                    </p>
                                </div>

                                {/* Notifications */}
                                <button className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200 relative">
                                    <svg
                                        className="w-6 h-6"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M15 17h5l-5 5v-5zM4.5 19.5L19.5 4.5M15 17h5l-5 5v-5z"
                                        />
                                    </svg>
                                    <span className="absolute top-1 right-1 w-2 h-2 bg-blue-500 rounded-full"></span>
                                </button>

                                {/* Help */}
                                <button className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-200">
                                    <svg
                                        className="w-6 h-6"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                        />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Page Content */}
                    <main className={`flex-1 p-6 ${isVerificationApproved() ? "pt-24" : "pt-[130px]"}`}>
                        <div className="max-w-7xl mx-auto">{children}</div>
                    </main>
                </div>

                {/* Mobile Overlay */}
                {sidebarOpen && (
                    <div
                        className="fixed inset-0 z-40 bg-gray-600 bg-opacity-75 lg:hidden"
                        onClick={() => setSidebarOpen(false)}
                    />
                )}
            </div>
        </>
    );
}

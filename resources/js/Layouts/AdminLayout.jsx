import { Head, Link, usePage } from "@inertiajs/react";
import { useState, useEffect, useRef } from "react";
import { MdDashboard } from "react-icons/md";
import { FaUsersGear } from "react-icons/fa6";
import { RiListSettingsLine } from "react-icons/ri";
import { SlSupport } from "react-icons/sl";
import { FaMoneyBillTransfer } from "react-icons/fa6";
import { HiOutlineClipboardDocumentList } from "react-icons/hi2";
import AppTopBar, { APP_HEADER_HEIGHT_CLASS } from "@/Components/AppTopBar";
import NavigatingContent from "@/Components/NavigatingContent";

export default function AdminLayout({ children, title = "پنل مدیریت" }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [expandedMenus, setExpandedMenus] = useState({});
    const [userDropdownOpen, setUserDropdownOpen] = useState(false);
    const userMenuRef = useRef(null);
    const { auth, url } = usePage().props;
    const user = auth?.user;

    const toggleMenu = (menuName) => {
        setExpandedMenus((prev) => ({
            ...prev,
            [menuName]: !prev[menuName],
        }));
    };

    const toggleUserDropdown = () => {
        setUserDropdownOpen(!userDropdownOpen);
    };

    useEffect(() => {
        if (!userDropdownOpen) return;

        const handleClickOutside = (event) => {
            if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
                setUserDropdownOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") setUserDropdownOpen(false);
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [userDropdownOpen]);

    // Function to check if a menu item is active
    const isActive = (href) => {
        const currentPath = window.location.pathname;

        // Exact match
        if (href === currentPath) return true;

        // For dashboard, only match exact path
        if (href === '/admin' && currentPath === '/admin') return true;

        // For other paths, check if current path starts with href followed by '/' or end of string
        if (href !== '/admin' && href !== '/' && currentPath.startsWith(href)) {
            const nextChar = currentPath[href.length];
            return nextChar === '/' || nextChar === undefined;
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
            href: "/admin",
            icon: MdDashboard,
            current: true,
        },
        {
            name: "مدیریت آژانس‌ها",
            href: "/admin/agencies",
            icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z",
            children: [
                { name: "لیست آژانس‌ها", href: "/admin/agencies" },
                { name: "کاربران آژانس‌ها", href: "/admin/agencies/users" },
            ],
        },
        {
            name: "مالی و تسویه",
            href: "/admin/wallet/topup-requests",
            icon: FaMoneyBillTransfer,
            children: [
                {
                    name: "درخواست‌های کریدیت",
                    href: "/admin/wallet/topup-requests",
                },
                {
                    name: "تراکنش‌های کریدیت",
                    href: "/admin/wallet/transactions",
                },
                {
                    name: "گردش کار تأیید",
                    href: "/admin/approval-workflows",
                },
                {
                    name: "تسویه با شرکت‌ها",
                    href: "/admin/finance/settlements",
                },
                {
                    name: "تطبیق کیف‌پول",
                    href: "/admin/finance/reconciliation",
                },
            ],
        }
        ,
        {
            name: "کاربران و دسترسی",
            href: "/admin/users",
            icon: FaUsersGear,
            children: [
                { name: "مدیریت کاربران", href: "/admin/users" },
                { name: "نقش‌های سیستم", href: "/admin/roles" },
                { name: "گزارش فعالیت‌ها", href: "/admin/audit-logs" },
                { name: "گزارش سیستم", href: "/admin/system-reports" },
                { name: "ورود به عنوان آژانس", href: "/admin/impersonation" },
            ],
        },
        {
            name: "شرکت‌های ترانسپورتی",
            href: "/admin/transport-companies",
            icon: "M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4",
            children: [
                { name: "لیست شرکت‌ها", href: "/admin/transport-companies" },
                { name: "کاربران شرکت‌ها", href: "/admin/transport-companies/users" },
                { name: "بررسی احراز هویت", href: "/admin/transport-companies/verification/review" },
            ],
        },
        {
            name: "مسیرها و سفرها",
            href: "/admin/trips",
            icon: "M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7",
            children: [
                { name: "مدیریت سفرها", href: "/admin/trips" },
                { name: "مدیریت شهرها", href: "/admin/cities" },
                { name: "گزارشات سفرها", href: "/admin/trips/analytics" },
            ],
        },
        {
            name: "بلیت‌ها و مانیفست",
            href: "/admin/bookings",
            icon: HiOutlineClipboardDocumentList,
            children: [
                { name: "همه بلیت‌ها", href: "/admin/bookings" },
                { name: "گزارشات پلتفرم", href: "/admin/reports" },
                { name: "مانیفست ها", href: "/admin/manifests" },
            ],
        },
        {
            name: "پشتیبانی",
            href: "/admin/support/tickets",
            icon: SlSupport,
        },
    ];

    return (
        <>
            <Head title={title} />
            <div className="min-h-screen bg-gray-50" dir="rtl">
                {/* Sidebar */}
                <div
                    className={`fixed inset-y-0 right-0 z-50 w-64 bg-white border-l border-gray-200 transform transition-transform duration-300 ease-in-out ${
                        sidebarOpen ? "translate-x-0" : "translate-x-full"
                    } lg:translate-x-0`}
                >
                    <div className={`flex items-center justify-between ${APP_HEADER_HEIGHT_CLASS} px-4 sm:px-6 border-b border-gray-200 bg-white shrink-0`}>
                        <div className="flex items-center">
                            لوگو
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
                                            className={`group w-full flex items-center px-1.5 py-1.5 text-sm font-medium rounded-lg transition-all duration-200 border ${
                                                hasActiveChild(item.children)
                                                    ? 'bg-gradient-to-r from-blue-50 to-indigo-50 text-blue-700 shadow-sm border-blue-200'
                                                    : 'text-gray-700 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 hover:text-blue-700 hover:shadow-sm border-transparent hover:border-blue-200'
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
                                            <span className="flex-1 text-right whitespace-nowrap">
                                                {item.name}
                                            </span>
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
                                                    : 'text-gray-700 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 hover:text-blue-700 hover:shadow-sm border-transparent hover:border-blue-200'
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
                                            <span className="flex-1 text-right">
                                                {item.name}
                                            </span>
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
                                                    {child.name}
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
                        <div className="relative" ref={userMenuRef}>
                            <button
                                type="button"
                                onClick={toggleUserDropdown}
                                className="w-full flex items-center p-1.5 rounded-lg hover:bg-sky-100 transition-colors"
                            >
                                <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                                    <span className="text-white text-sm font-bold">
                                        {user?.name?.charAt(0)?.toUpperCase() ||
                                            "A"}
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
                <div className="lg:mr-64">
                    <AppTopBar
                        title={title}
                        onMenuClick={() => setSidebarOpen(true)}
                        user={user}
                    />

                    {/* Page Content */}
                    <main className="flex-1 p-6 pt-20">
                        <div className="max-w-7xl mx-auto">
                            <NavigatingContent variant="list">{children}</NavigatingContent>
                        </div>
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

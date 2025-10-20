import { Head, Link } from "@inertiajs/react";
import AdminLayout from "@/Layouts/AdminLayout";
import BackButton from "@/Components/BackButton";
import {
    FaUser,
    FaEnvelope,
    FaPhone,
    FaBuilding,
    FaUserShield,
    FaCalendar,
    FaEdit,
    FaTrash,
    FaCheckCircle,
    FaClock,
    FaExclamationTriangle,
} from "react-icons/fa";

export default function UserShow({ user }) {
    const getStatusBadge = (status) => {
        const statusConfig = {
            active: {
                color: "bg-green-100 text-green-800",
                icon: FaCheckCircle,
                label: "فعال",
            },
            inactive: {
                color: "bg-gray-100 text-gray-800",
                icon: FaClock,
                label: "غیرفعال",
            },
            suspended: {
                color: "bg-yellow-100 text-yellow-800",
                icon: FaExclamationTriangle,
                label: "معلق",
            },
        };

        const config = statusConfig[status] || statusConfig.inactive;
        return (
            <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${config.color}`}
            >
                <config.icon className="w-4 h-4 ml-2" />
                {config.label}
            </span>
        );
    };

    const getRoleBadge = (role) => {
        const roleColors = {
            "مدیر کل سیستم": "bg-purple-100 text-purple-800",
            "مدیر سیستم": "bg-blue-100 text-blue-800",
            "مدیر آژانس": "bg-green-100 text-green-800",
            "کارمند آژانس": "bg-orange-100 text-orange-800",
            صندوق‌دار: "bg-yellow-100 text-yellow-800",
            "مدیر شرکت حمل‌ونقل": "bg-indigo-100 text-indigo-800",
            "مدیر عملیات حمل‌ونقل": "bg-teal-100 text-teal-800",
        };

        return (
            <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${
                    roleColors[role.display_name] || "bg-gray-100 text-gray-800"
                }`}
            >
                {role.display_name}
            </span>
        );
    };

    return (
        <AdminLayout>
            <Head title={`جزئیات کاربر - ${user.fullname || user.name}`} />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <BackButton
                                href="/admin/users"
                                label="بازگشت به لیست کاربران"
                            />

                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">
                                    جزئیات کاربر
                                </h1>
                                <p className="mt-2 text-gray-600">
                                    مشاهده اطلاعات کامل کاربر
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center space-x-3 space-x-reverse">
                            <Link
                                href={`/admin/users/${user.id}/edit`}
                                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                            >
                                <FaEdit className="w-4 h-4 ml-2" />
                                ویرایش کاربر
                            </Link>
                        </div>
                    </div>
                </div>

                {/* User Profile Card */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mb-8">
                    <div className="px-6 py-8">
                        <div className="flex items-start space-x-6 space-x-reverse">
                            {/* Avatar */}
                            <div className="flex-shrink-0">
                                <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white font-bold text-2xl">
                                    {user.name?.charAt(0).toUpperCase() || "U"}
                                </div>
                            </div>

                            {/* User Info */}
                            <div className="flex-1">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h2 className="text-2xl font-bold text-gray-900">
                                            {user.fullname || user.name}
                                        </h2>
                                        <p className="text-lg text-gray-600">
                                            {user.username}
                                        </p>
                                    </div>
                                    <div className="text-left">
                                        {getStatusBadge(user.status)}
                                    </div>
                                </div>

                                <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Contact Info */}
                                    <div className="space-y-4">
                                        <div className="flex items-center space-x-3 space-x-reverse">
                                            <FaEnvelope className="w-5 h-5 text-gray-400" />
                                            <div>
                                                <p className="text-sm font-medium text-gray-500">
                                                    ایمیل
                                                </p>
                                                <p className="text-sm text-gray-900">
                                                    {user.email}
                                                </p>
                                            </div>
                                        </div>
                                        {user.phone_number && (
                                            <div className="flex items-center space-x-3 space-x-reverse">
                                                <FaPhone className="w-5 h-5 text-gray-400" />
                                                <div>
                                                    <p className="text-sm font-medium text-gray-500">
                                                        شماره تلفن
                                                    </p>
                                                    <p className="text-sm text-gray-900">
                                                        {user.phone_number}
                                                    </p>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Agency/Company Info */}
                                    <div className="space-y-4">
                                        {user.agency && (
                                            <div className="flex items-center space-x-3 space-x-reverse">
                                                {user.agency.kyc_status === 'approved' && user.agency.agency_logo_path ? (
                                                    <div className="w-8 h-8 rounded-lg overflow-hidden border border-green-200 shadow-sm">
                                                        <img
                                                            src={user.agency.agency_logo_path.startsWith('/storage/') ? user.agency.agency_logo_path : `/storage/${user.agency.agency_logo_path}`}
                                                            alt="لوگوی آژانس"
                                                            className="w-full h-full object-cover"
                                                            onError={(e) => {
                                                                e.target.style.display = 'none';
                                                                e.target.parentNode.innerHTML = '<div class="w-full h-full bg-gray-100 rounded-lg flex items-center justify-center"><svg class="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-6a1 1 0 00-1-1H9a1 1 0 00-1 1v6a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clip-rule="evenodd"></path></svg></div>';
                                                            }}
                                                        />
                                                    </div>
                                                ) : (
                                                    <FaBuilding className="w-5 h-5 text-gray-400" />
                                                )}
                                                <div>
                                                    <p className="text-sm font-medium text-gray-500">
                                                        آژانس
                                                    </p>
                                                    <p className="text-sm text-gray-900">
                                                        {user.agency.name}
                                                    </p>
                                                    {user.agency.city && (
                                                        <p className="text-xs text-gray-500">
                                                            {user.agency.city}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                        {user.company && (
                                            <div className="flex items-center space-x-3 space-x-reverse">
                                                {user.company.verification_status === 'approved' && user.company.company_logo_path ? (
                                                    <div className="w-8 h-8 rounded-lg overflow-hidden border border-green-200 shadow-sm">
                                                        <img
                                                            src={user.company.company_logo_path.startsWith('/storage/') ? user.company.company_logo_path : `/storage/${user.company.company_logo_path}`}
                                                            alt="لوگوی شرکت"
                                                            className="w-full h-full object-cover"
                                                            onError={(e) => {
                                                                e.target.style.display = 'none';
                                                                e.target.parentNode.innerHTML = '<div class="w-full h-full bg-gray-100 rounded-lg flex items-center justify-center"><svg class="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-6a1 1 0 00-1-1H9a1 1 0 00-1 1v6a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clip-rule="evenodd"></path></svg></div>';
                                                            }}
                                                        />
                                                    </div>
                                                ) : (
                                                    <FaBuilding className="w-5 h-5 text-gray-400" />
                                                )}
                                                <div>
                                                    <p className="text-sm font-medium text-gray-500">
                                                        شرکت ترانسپورتی
                                                    </p>
                                                    <p className="text-sm text-gray-900">
                                                        {user.company.name}
                                                    </p>
                                                    {user.company.city && (
                                                        <p className="text-xs text-gray-500">
                                                            {user.company.city}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Roles and Permissions */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                    {/* Roles */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center space-x-3 space-x-reverse mb-4">
                            <FaUserShield className="w-5 h-5 text-blue-600" />
                            <h3 className="text-lg font-semibold text-gray-900">
                                نقش‌ها
                            </h3>
                        </div>
                        <div className="space-y-3">
                            {user.roles && user.roles.length > 0 ? (
                                user.roles.map((role) => (
                                    <div
                                        key={role.id}
                                        className="flex items-center justify-between"
                                    >
                                        <div>
                                            <p className="font-medium text-gray-900">
                                                {role.display_name}
                                            </p>
                                            <p className="text-sm text-gray-500">
                                                {role.scope === "system"
                                                    ? "سیستم"
                                                    : role.scope === "admin"
                                                    ? "پنل مدیریت"
                                                    : role.scope === "transport"
                                                    ? "پنل شرکت ترانسپورتی"
                                                    : "پنل آژانس"}
                                            </p>
                                        </div>
                                        {getRoleBadge(role)}
                                    </div>
                                ))
                            ) : (
                                <p className="text-gray-500">بدون نقش</p>
                            )}
                        </div>
                    </div>

                    {/* Account Info */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center space-x-3 space-x-reverse mb-4">
                            <FaUser className="w-5 h-5 text-green-600" />
                            <h3 className="text-lg font-semibold text-gray-900">
                                اطلاعات حساب
                            </h3>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-500">
                                    شناسه کاربری
                                </span>
                                <span className="text-sm text-gray-900">
                                    #{user.id}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-500">
                                    نام کامل
                                </span>
                                <span className="text-sm text-gray-900">
                                    {user.fullname || user.name}
                                </span>
                            </div>
                            {user.username && (
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-gray-500">
                                        نام کاربری
                                    </span>
                                    <span className="text-sm text-gray-900">
                                        {user.username}
                                    </span>
                                </div>
                            )}
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-500">
                                    وضعیت
                                </span>
                                {getStatusBadge(user.status)}
                            </div>
                            {user.last_login_at && (
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium text-gray-500">
                                        آخرین ورود
                                    </span>
                                    <span className="text-sm text-gray-900">
                                        {new Date(
                                            user.last_login_at
                                        ).toLocaleDateString("fa-IR", {
                                            year: "numeric",
                                            month: "short",
                                            day: "numeric",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Additional Information */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                    {/* System Information */}
                    {/* <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center space-x-3 space-x-reverse mb-4">
                            <FaUser className="w-5 h-5 text-indigo-600" />
                            <h3 className="text-lg font-semibold text-gray-900">
                                اطلاعات سیستم
                            </h3>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-500">
                                    نقش قدیمی
                                </span>
                                <span className="text-sm text-gray-900">
                                    {user.role || "تعریف نشده"}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-500">
                                    شناسه نقش اصلی
                                </span>
                                <span className="text-sm text-gray-900">
                                    {user.primary_role_id || "تعریف نشده"}
                                </span>
                            </div>
                        </div>
                    </div> */}

                    {/* Activity Timeline */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center space-x-3 space-x-reverse mb-6">
                            <FaCalendar className="w-5 h-5 text-purple-600" />
                            <h3 className="text-lg font-semibold text-gray-900">
                                تاریخچه فعالیت
                            </h3>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center space-x-4 space-x-reverse">
                                <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                                <div>
                                    <p className="text-sm font-medium text-gray-900">
                                        حساب کاربری ایجاد شد
                                    </p>
                                    <p className="text-sm text-gray-500">
                                        {new Date(
                                            user.created_at
                                        ).toLocaleDateString("fa-IR", {
                                            year: "numeric",
                                            month: "long",
                                            day: "numeric",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </p>
                                </div>
                            </div>
                            {user.updated_at !== user.created_at && (
                                <div className="flex items-center space-x-4 space-x-reverse">
                                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">
                                            آخرین به‌روزرسانی
                                        </p>
                                        <p className="text-sm text-gray-500">
                                            {new Date(
                                                user.updated_at
                                            ).toLocaleDateString("fa-IR", {
                                                year: "numeric",
                                                month: "long",
                                                day: "numeric",
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            })}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

import { Head, Link, router, useForm } from "@inertiajs/react";
import AdminLayout from "@/Layouts/AdminLayout";
import BackButton from "@/Components/BackButton";
import { useState } from "react";
import {
    FaTruck,
    FaCheckCircle,
    FaTimesCircle,
    FaBan,
    FaUndo,
    FaEdit,
    FaUser,
    FaBus,
    FaRoute,
    FaCalendarAlt,
    FaFileAlt,
    FaImage,
    FaSearchPlus,
    FaMapMarkerAlt,
    FaUsers,
} from "react-icons/fa";
import ReusableModal from "@/Components/ReusableModal";

export default function TransportCompanyShow({ company }) {
    // Debug: Log company data
    console.log("Transport Company Data:", company);
    console.log("Users:", company.users);
    console.log("Vehicles:", company.vehicles);
    console.log("Routes:", company.routes);
    console.log("Trips:", company.trips);

    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [showSuspendModal, setShowSuspendModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showVerificationModal, setShowVerificationModal] = useState(false);
    const [showUnsuspendModal, setShowUnsuspendModal] = useState(false);
    const [zoomedImage, setZoomedImage] = useState(null);
    const [activeTab, setActiveTab] = useState(
        company.verification_status === 'pending' || company.verification_status === 'under_review'
            ? 'documents'
            : 'addresses'
    );

    const {
        data: rejectData,
        setData: setRejectData,
        post: postReject,
        processing: rejectProcessing,
    } = useForm({
        reason: "",
    });

    const {
        data: suspendData,
        setData: setSuspendData,
        post: postSuspend,
        processing: suspendProcessing,
    } = useForm({
        reason: "",
    });

    const {
        data: unsuspendData,
        setData: setUnsuspendData,
        post: postUnsuspend,
        processing: unsuspendProcessing,
    } = useForm({
        unsuspend_reason: "",
    });

    const {
        data: editData,
        setData: setEditData,
        put: putEdit,
        processing: editProcessing,
        errors,
    } = useForm({
        name: company.name,
        email: company.email,
        phone: company.phone,
        telephone: company.telephone || "",
        fax: company.fax || "",
        city: company.city || "",
        address: company.address,
        description: company.description || "",
        license_number: company.license_number,
    });

    const {
        data: verificationData,
        setData: setVerificationData,
        post: postVerification,
        processing: verificationProcessing,
    } = useForm({
        notes: "",
        reason: "",
    });

    const handleApprove = () => {
        router.post(
            route("admin.transport-companies.approve", company.id),
            {},
            {
                onSuccess: () => setShowApproveModal(false),
            }
        );
    };

    const handleReject = (e) => {
        e.preventDefault();
        postReject(route("admin.transport-companies.reject", company.id), {
            onSuccess: () => {
                setShowRejectModal(false);
                setRejectData("reason", "");
            },
        });
    };

    const handleSuspend = (e) => {
        e.preventDefault();
        postSuspend(route("admin.transport-companies.suspend", company.id), {
            onSuccess: () => {
                setShowSuspendModal(false);
                setSuspendData("reason", "");
            },
        });
    };

    const handleUnsuspend = (e) => {
        e.preventDefault();
        postUnsuspend(
            route("admin.transport-companies.unsuspend", company.id),
            {
                onSuccess: () => {
                    setShowUnsuspendModal(false);
                    setUnsuspendData("unsuspend_reason", "");
                },
            }
        );
    };

    const handleEdit = (e) => {
        e.preventDefault();
        putEdit(route("admin.transport-companies.update", company.id), {
            onSuccess: () => setShowEditModal(false),
        });
    };

    const handleApproveVerification = (e) => {
        e.preventDefault();
        postVerification(
            route("admin.transport-companies.approve-verification", company.id),
            {
                onSuccess: () => {
                    setShowVerificationModal(false);
                    setVerificationData({ notes: "", reason: "" });
                },
            }
        );
    };

    const handleRejectVerification = (e) => {
        e.preventDefault();
        postVerification(
            route("admin.transport-companies.reject-verification", company.id),
            {
                onSuccess: () => {
                    setShowVerificationModal(false);
                    setVerificationData({ notes: "", reason: "" });
                },
            }
        );
    };

    const handleSetUnderReview = () => {
        router.post(
            route("admin.transport-companies.under-review", company.id)
        );
    };

    const getStatusBadge = (isActive) => {
        return isActive ? (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">
                <FaCheckCircle className="ml-1" />
                فعال
            </span>
        ) : (
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800">
                <FaTimesCircle className="ml-1" />
                غیرفعال
            </span>
        );
    };

    const getVerificationBadge = (status) => {
        const badges = {
            pending: "bg-yellow-100 text-yellow-800",
            approved: "bg-green-100 text-green-800",
            rejected: "bg-red-100 text-red-800",
            under_review: "bg-blue-100 text-blue-800",
        };

        const labels = {
            pending: "در انتظار احراز هویت",
            approved: "احراز هویت تأیید شده",
            rejected: "احراز هویت رد شده",
            under_review: "در حال بررسی",
        };

        return (
            <span
                className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${badges[status]}`}
            >
                {labels[status]}
            </span>
        );
    };

    return (
        <AdminLayout>
            <Head title={`جزئیات شرکت - ${company.name}`} />

            <div className="min-h-screen bg-gray-50 py-8">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header Section */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-8">
                        <div className="px-6 py-8">
                            <div className="mb-4">
                                <BackButton
                                    href={route(
                                        "admin.transport-companies.index"
                                    )}
                                    label="بازگشت به لیست شرکت‌ها"
                                />
                            </div>
                            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                                <div className="flex items-center space-x-4 space-x-reverse mb-4 lg:mb-0">
                                    <div className="flex-shrink-0">
                                        <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl flex items-center justify-center">
                                            <FaTruck className="text-3xl text-white" />
                                        </div>
                                    </div>
                                    <div>
                                        <h1 className="text-3xl font-bold text-gray-900">
                                            {company.name}
                                        </h1>
                                        <p className="text-gray-600 text-lg">
                                            شماره مجوز:{" "}
                                            {company.license_number ||
                                                "ثبت نشده"}
                                        </p>
                                        <p className="text-sm text-gray-500 mt-1">
                                            تاریخ ثبت:{" "}
                                            {new Date(
                                                company.created_at
                                            ).toLocaleDateString("fa-IR")}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    {getStatusBadge(company.is_active)}
                                    {getVerificationBadge(
                                        company.verification_status
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Main Content Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Company Information Card */}
                        <div className="lg:col-span-2">
                            <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-8">
                                <div className="px-6 py-6">
                                    <div className="flex items-center mb-6">
                                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center ml-3">
                                            <svg
                                                className="w-5 h-5 text-blue-600"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                                />
                                            </svg>
                                        </div>
                                        <h2 className="text-xl font-bold text-gray-900">
                                            اطلاعات شرکت
                                        </h2>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-4">
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    نام شرکت
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {company.name}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    ایمیل
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {company.email}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    تلفن همراه
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {company.phone}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    شماره مجوز
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {company.license_number ||
                                                        "ثبت نشده"}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    تلفن ثابت
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {company.telephone ||
                                                        "ثبت نشده"}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    فکس
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {company.fax || "ثبت نشده"}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    شهر
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {company.city || "ثبت نشده"}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    تاریخ ثبت
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {new Date(
                                                        company.created_at
                                                    ).toLocaleDateString(
                                                        "fa-IR",
                                                        {
                                                            year: "numeric",
                                                            month: "long",
                                                            day: "numeric",
                                                        }
                                                    )}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    تاریخ تاسیس
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {company.establishment_date
                                                        ? new Date(company.establishment_date).toLocaleDateString('fa-IR', {
                                                            year: 'numeric',
                                                            month: 'long',
                                                            day: 'numeric'
                                                        })
                                                        : "ثبت نشده"
                                                    }
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {company.description && (
                                        <div className="mt-6">
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    توضیحات
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {company.description}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Tabs Section */}
                            <div className="mt-8">
                                <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                                    {/* Tab Navigation */}
                                    <div className="border-b border-gray-200">
                                        <nav
                                            className="flex space-x-8 space-x-reverse px-6"
                                            aria-label="Tabs"
                                        >
                                            <button
                                                onClick={() =>
                                                    setActiveTab("addresses")
                                                }
                                                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                                                    activeTab === "addresses"
                                                        ? "border-blue-500 text-blue-600"
                                                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                                }`}
                                            >
                                                <div className="flex items-center">
                                                    <FaMapMarkerAlt className="w-4 h-4 ml-2" />
                                                    نشانی‌های شرکت
                                                </div>
                                            </button>
                                            <button
                                                onClick={() =>
                                                    setActiveTab("documents")
                                                }
                                                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                                                    activeTab === "documents"
                                                        ? "border-blue-500 text-blue-600"
                                                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                                }`}
                                            >
                                                <div className="flex items-center">
                                                    <FaFileAlt className="w-4 h-4 ml-2" />
                                                    مدارک احراز هویت
                                                </div>
                                            </button>
                                            <button
                                                onClick={() =>
                                                    setActiveTab("vehicles")
                                                }
                                                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                                                    activeTab === "vehicles"
                                                        ? "border-blue-500 text-blue-600"
                                                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                                }`}
                                            >
                                                <div className="flex items-center">
                                                    <FaBus className="w-4 h-4 ml-2" />
                                                    وسایل نقلیه
                                                </div>
                                            </button>
                                            <button
                                                onClick={() =>
                                                    setActiveTab("routes")
                                                }
                                                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                                                    activeTab === "routes"
                                                        ? "border-blue-500 text-blue-600"
                                                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                                }`}
                                            >
                                                <div className="flex items-center">
                                                    <FaRoute className="w-4 h-4 ml-2" />
                                                    مسیرها
                                                </div>
                                            </button>

                                            <button
                                                onClick={() =>
                                                    setActiveTab("users")
                                                }
                                                className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                                                    activeTab === "users"
                                                        ? "border-blue-500 text-blue-600"
                                                        : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                                }`}
                                            >
                                                <div className="flex items-center">
                                                    <FaUsers className="w-4 h-4 ml-2" />
                                                    کاربران شرکت
                                                </div>
                                            </button>
                                        </nav>
                                    </div>

                                    {/* Tab Content */}
                                    <div className="p-6">
                                        {/* Addresses Tab */}
                                        {activeTab === "addresses" && (
                                            <div>
                                                {/* Main Address */}
                                                <div className="mb-6">
                                                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                                                        <div className="flex items-center justify-between mb-3">
                                                            <h4 className="font-semibold text-blue-900 flex items-center">
                                                                نشانی اصلی
                                                            </h4>
                                                            <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                                                                اصلی
                                                            </span>
                                                        </div>
                                                        <div className="space-y-2">
                                                            <div>
                                                                <span className="text-sm font-medium text-blue-700">
                                                                    شهر:{" "}
                                                                </span>
                                                                <span className="text-blue-900">
                                                                    {
                                                                        company.city
                                                                    }
                                                                </span>
                                                            </div>
                                                            <div>
                                                                <span className="text-sm font-medium text-blue-700">
                                                                    آدرس:{" "}
                                                                </span>
                                                                <span className="text-blue-900">
                                                                    {
                                                                        company.address
                                                                    }
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Additional Addresses */}
                                                {company.additional_addresses &&
                                                    Array.isArray(
                                                        company.additional_addresses
                                                    ) &&
                                                    company.additional_addresses
                                                        .length > 0 && (
                                                        <div>
                                                            <div className="space-y-3">
                                                                {company.additional_addresses.map(
                                                                    (
                                                                        address,
                                                                        index
                                                                    ) => (
                                                                        <div
                                                                            key={
                                                                                address.id ||
                                                                                index
                                                                            }
                                                                            className="bg-gray-50 border border-gray-200 rounded-lg p-4"
                                                                        >
                                                                            <div className="flex items-center justify-between mb-3">
                                                                                <h5 className="font-medium text-gray-900">
                                                                                    نشانی{" "}
                                                                                    {index +
                                                                                        2}
                                                                                </h5>
                                                                                <div className="flex items-center gap-2">
                                                                                    <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded-full">
                                                                                        شعبه
                                                                                    </span>
                                                                                    {company.verification_status !==
                                                                                        "approved" && (
                                                                                        <span
                                                                                            className={`px-2 py-1 text-xs font-medium rounded-full ${
                                                                                                company.verification_status ===
                                                                                                "rejected"
                                                                                                    ? "bg-red-100 text-red-800"
                                                                                                    : "bg-yellow-100 text-yellow-800"
                                                                                            }`}
                                                                                        >
                                                                                            {company.verification_status ===
                                                                                            "rejected"
                                                                                                ? "احراز هویت رد شده"
                                                                                                : "احراز هویت تایید نشده"}
                                                                                        </span>
                                                                                    )}
                                                                                </div>
                                                                            </div>
                                                                            <div className="space-y-2">
                                                                                <div>
                                                                                    <span className="text-sm font-medium text-gray-600">
                                                                                        شهر:{" "}
                                                                                    </span>
                                                                                    <span className="text-gray-900">
                                                                                        {
                                                                                            address.city
                                                                                        }
                                                                                    </span>
                                                                                </div>
                                                                                <div>
                                                                                    <span className="text-sm font-medium text-gray-600">
                                                                                        آدرس:{" "}
                                                                                    </span>
                                                                                    <span className="text-gray-900">
                                                                                        {
                                                                                            address.address
                                                                                        }
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                        </div>
                                                                    )
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                            </div>
                                        )}

                                        {/* Vehicles Tab */}
                                        {activeTab === "vehicles" && (
                                            <div>
                                                {company.vehicles &&
                                                company.vehicles.length > 0 ? (
                                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                                        {company.vehicles.map(
                                                            (vehicle) => (
                                                                <div
                                                                    key={
                                                                        vehicle.id
                                                                    }
                                                                    className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm"
                                                                >
                                                                    <div className="flex items-center justify-between mb-4">
                                                                        <h3 className="font-semibold text-gray-900">
                                                                            {
                                                                                vehicle.license_plate
                                                                            }
                                                                        </h3>
                                                                        <span
                                                                            className={`px-2 py-1 text-xs font-medium rounded-full ${
                                                                                vehicle.status ===
                                                                                "active"
                                                                                    ? "bg-green-100 text-green-800"
                                                                                    : "bg-red-100 text-red-800"
                                                                            }`}
                                                                        >
                                                                            {vehicle.status ===
                                                                            "active"
                                                                                ? "فعال"
                                                                                : "غیرفعال"}
                                                                        </span>
                                                                    </div>
                                                                    <div className="space-y-2">
                                                                        <div className="flex justify-between">
                                                                            <span className="text-sm text-gray-600">
                                                                                نوع
                                                                                وسیله:
                                                                            </span>
                                                                            <span className="text-sm font-medium text-gray-900">
                                                                                {
                                                                                    vehicle.type
                                                                                }
                                                                            </span>
                                                                        </div>
                                                                        <div className="flex justify-between">
                                                                            <span className="text-sm text-gray-600">
                                                                                ظرفیت:
                                                                            </span>
                                                                            <span className="text-sm font-medium text-gray-900">
                                                                                {
                                                                                    vehicle.capacity
                                                                                }{" "}
                                                                                نفر
                                                                            </span>
                                                                        </div>
                                                                        <div className="flex justify-between">
                                                                            <span className="text-sm text-gray-600">
                                                                                مدل:
                                                                            </span>
                                                                            <span className="text-sm font-medium text-gray-900">
                                                                                {
                                                                                    vehicle.model
                                                                                }
                                                                            </span>
                                                                        </div>
                                                                        <div className="flex justify-between">
                                                                            <span className="text-sm text-gray-600">
                                                                                سال
                                                                                ساخت:
                                                                            </span>
                                                                            <span className="text-sm font-medium text-gray-900">
                                                                                {
                                                                                    vehicle.year
                                                                                }
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-12">
                                                        <FaBus className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                                                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                                                            هیچ وسیله نقلیه‌ای
                                                            یافت نشد
                                                        </h3>
                                                        <p className="text-sm text-gray-500">
                                                            هنوز وسیله نقلیه‌ای
                                                            برای این شرکت ثبت
                                                            نشده است
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* Routes Tab */}
                                        {activeTab === "routes" && (
                                            <div>
                                                {company.routes &&
                                                company.routes.length > 0 ? (
                                                    <div className="space-y-4">
                                                        {company.routes.map(
                                                            (route) => (
                                                                <div
                                                                    key={
                                                                        route.id
                                                                    }
                                                                    className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm"
                                                                >
                                                                    <div className="flex items-center justify-between mb-4">
                                                                        <h3 className="font-semibold text-gray-900">
                                                                            {
                                                                                route.name
                                                                            }
                                                                        </h3>
                                                                        <span
                                                                            className={`px-2 py-1 text-xs font-medium rounded-full ${
                                                                                route.status ===
                                                                                "active"
                                                                                    ? "bg-green-100 text-green-800"
                                                                                    : "bg-red-100 text-red-800"
                                                                            }`}
                                                                        >
                                                                            {route.status ===
                                                                            "active"
                                                                                ? "فعال"
                                                                                : "غیرفعال"}
                                                                        </span>
                                                                    </div>
                                                                    <div className="space-y-2">
                                                                        <div className="flex justify-between">
                                                                            <span className="text-sm text-gray-600">
                                                                                مبدا:
                                                                            </span>
                                                                            <span className="text-sm font-medium text-gray-900">
                                                                                {
                                                                                    route.origin
                                                                                }
                                                                            </span>
                                                                        </div>
                                                                        <div className="flex justify-between">
                                                                            <span className="text-sm text-gray-600">
                                                                                مقصد:
                                                                            </span>
                                                                            <span className="text-sm font-medium text-gray-900">
                                                                                {
                                                                                    route.destination
                                                                                }
                                                                            </span>
                                                                        </div>
                                                                        <div className="flex justify-between">
                                                                            <span className="text-sm text-gray-600">
                                                                                مسافت:
                                                                            </span>
                                                                            <span className="text-sm font-medium text-gray-900">
                                                                                {
                                                                                    route.distance
                                                                                }{" "}
                                                                                کیلومتر
                                                                            </span>
                                                                        </div>
                                                                        <div className="flex justify-between">
                                                                            <span className="text-sm text-gray-600">
                                                                                مدت
                                                                                زمان:
                                                                            </span>
                                                                            <span className="text-sm font-medium text-gray-900">
                                                                                {
                                                                                    route.duration
                                                                                }{" "}
                                                                                ساعت
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-12">
                                                        <FaRoute className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                                                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                                                            هیچ مسیری یافت نشد
                                                        </h3>
                                                        <p className="text-sm text-gray-500">
                                                            هنوز مسیری برای این
                                                            شرکت ثبت نشده است
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* Documents Tab */}
                                        {activeTab === "documents" && (
                                            <div>
                                                {!company.verification_submitted_at ? (
                                                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">
                                                        <svg
                                                            className="w-12 h-12 text-gray-400 mx-auto mb-4"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            viewBox="0 0 24 24"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={2}
                                                                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                                            />
                                                        </svg>
                                                        <p className="text-gray-600">
                                                            مدارک احراز هویت
                                                            هنوز ارسال نشده است
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-6">
                                                        {/* Verification Submission Date */}
                                                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                                                            <div className="flex items-center">
                                                                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center ml-3">
                                                                    <svg
                                                                        className="w-4 h-4 text-blue-600"
                                                                        fill="none"
                                                                        stroke="currentColor"
                                                                        viewBox="0 0 24 24"
                                                                    >
                                                                        <path
                                                                            strokeLinecap="round"
                                                                            strokeLinejoin="round"
                                                                            strokeWidth={
                                                                                2
                                                                            }
                                                                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                                                                        />
                                                                    </svg>
                                                                </div>
                                                                <div>
                                                                    <p className="text-blue-700 text-sm mt-1">
                                                                        {new Date(
                                                                            company.verification_submitted_at
                                                                        ).toLocaleDateString(
                                                                            "fa-IR",
                                                                            {
                                                                                year: "numeric",
                                                                                month: "long",
                                                                                day: "numeric",
                                                                                hour: "2-digit",
                                                                                minute: "2-digit",
                                                                            }
                                                                        )}
                                                                    </p>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Document Images Grid */}
                                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                                            {/* Company Logo */}
                                                            {company.company_logo_path && (
                                                                <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                                                                    <div className="flex items-center mb-4">
                                                                        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center ml-3">
                                                                            <FaImage className="text-blue-600" />
                                                                        </div>
                                                                        <h3 className="font-semibold text-gray-900">
                                                                            لوگوی
                                                                            شرکت
                                                                        </h3>
                                                                    </div>
                                                                    <div
                                                                        className="aspect-square bg-gray-50 rounded-lg overflow-hidden mb-4 relative group cursor-pointer"
                                                                        onClick={() =>
                                                                            setZoomedImage(
                                                                                {
                                                                                    src: company.company_logo_path.startsWith(
                                                                                        "/storage/"
                                                                                    )
                                                                                        ? company.company_logo_path
                                                                                        : `/storage/${company.company_logo_path}`,
                                                                                    title: "لوگوی شرکت",
                                                                                }
                                                                            )
                                                                        }
                                                                    >
                                                                        <img
                                                                            src={
                                                                                company.company_logo_path.startsWith(
                                                                                    "/storage/"
                                                                                )
                                                                                    ? company.company_logo_path
                                                                                    : `/storage/${company.company_logo_path}`
                                                                            }
                                                                            alt="لوگوی شرکت"
                                                                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                                                            onError={(
                                                                                e
                                                                            ) => {
                                                                                e.target.style.display =
                                                                                    "none";
                                                                                e.target.parentNode.innerHTML =
                                                                                    '<div class="flex items-center justify-center h-full text-gray-500">خطا در بارگذاری تصویر</div>';
                                                                            }}
                                                                        />
                                                                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                                                                            <FaSearchPlus className="text-white text-2xl" />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Office Exterior */}
                                                            {company.office_exterior_path && (
                                                                <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                                                                    <div className="flex items-center mb-4">
                                                                        <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center ml-3">
                                                                            <svg
                                                                                className="w-4 h-4 text-green-600"
                                                                                fill="none"
                                                                                stroke="currentColor"
                                                                                viewBox="0 0 24 24"
                                                                            >
                                                                                <path
                                                                                    strokeLinecap="round"
                                                                                    strokeLinejoin="round"
                                                                                    strokeWidth={
                                                                                        2
                                                                                    }
                                                                                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                                                                                />
                                                                            </svg>
                                                                        </div>
                                                                        <h3 className="font-semibold text-gray-900">
                                                                            نمای
                                                                            بیرونی
                                                                            دفتر
                                                                        </h3>
                                                                    </div>
                                                                    <div
                                                                        className="aspect-square bg-gray-50 rounded-lg overflow-hidden mb-4 relative group cursor-pointer"
                                                                        onClick={() =>
                                                                            setZoomedImage(
                                                                                {
                                                                                    src: company.office_exterior_path.startsWith(
                                                                                        "/storage/"
                                                                                    )
                                                                                        ? company.office_exterior_path
                                                                                        : `/storage/${company.office_exterior_path}`,
                                                                                    title: "نمای بیرونی دفتر",
                                                                                }
                                                                            )
                                                                        }
                                                                    >
                                                                        <img
                                                                            src={
                                                                                company.office_exterior_path.startsWith(
                                                                                    "/storage/"
                                                                                )
                                                                                    ? company.office_exterior_path
                                                                                    : `/storage/${company.office_exterior_path}`
                                                                            }
                                                                            alt="نمای بیرونی دفتر"
                                                                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                                                            onError={(
                                                                                e
                                                                            ) => {
                                                                                e.target.style.display =
                                                                                    "none";
                                                                                e.target.parentNode.innerHTML =
                                                                                    '<div class="flex items-center justify-center h-full text-gray-500">خطا در بارگذاری تصویر</div>';
                                                                            }}
                                                                        />
                                                                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                                                                            <FaSearchPlus className="text-white text-2xl" />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Owner Photo */}
                                                            {company.owner_photo_path && (
                                                                <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                                                                    <div className="flex items-center mb-4">
                                                                        <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center ml-3">
                                                                            <FaUser className="text-purple-600" />
                                                                        </div>
                                                                        <h3 className="font-semibold text-gray-900">
                                                                            عکس مدیر شرکت
                                                                        </h3>
                                                                    </div>
                                                                    <div
                                                                        className="aspect-square bg-gray-50 rounded-lg overflow-hidden mb-4 relative group cursor-pointer"
                                                                        onClick={() =>
                                                                            setZoomedImage(
                                                                                {
                                                                                    src: company.owner_photo_path.startsWith(
                                                                                        "/storage/"
                                                                                    )
                                                                                        ? company.owner_photo_path
                                                                                        : `/storage/${company.owner_photo_path}`,
                                                                                    title: "عکس مدیر شرکت",
                                                                                }
                                                                            )
                                                                        }
                                                                    >
                                                                        <img
                                                                            src={
                                                                                company.owner_photo_path.startsWith(
                                                                                    "/storage/"
                                                                                )
                                                                                    ? company.owner_photo_path
                                                                                    : `/storage/${company.owner_photo_path}`
                                                                            }
                                                                            alt="عکس مدیر شرکت"
                                                                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                                                            onError={(
                                                                                e
                                                                            ) => {
                                                                                e.target.style.display =
                                                                                    "none";
                                                                                e.target.parentNode.innerHTML =
                                                                                    '<div class="flex items-center justify-center h-full text-gray-500">خطا در بارگذاری تصویر</div>';
                                                                            }}
                                                                        />
                                                                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                                                                            <FaSearchPlus className="text-white text-2xl" />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Business License */}
                                                            {company.business_license_path && (
                                                                <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                                                                    <div className="flex items-center mb-4">
                                                                        <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center ml-3">
                                                                            <FaFileAlt className="text-yellow-600" />
                                                                        </div>
                                                                        <h3 className="font-semibold text-gray-900">
                                                                            مجوز
                                                                            کسب
                                                                            و
                                                                            کار
                                                                        </h3>
                                                                    </div>
                                                                    <div
                                                                        className="aspect-square bg-gray-50 rounded-lg overflow-hidden mb-4 relative group cursor-pointer"
                                                                        onClick={() =>
                                                                            setZoomedImage(
                                                                                {
                                                                                    src: company.business_license_path.startsWith(
                                                                                        "/storage/"
                                                                                    )
                                                                                        ? company.business_license_path
                                                                                        : `/storage/${company.business_license_path}`,
                                                                                    title: "مجوز کسب و کار",
                                                                                }
                                                                            )
                                                                        }
                                                                    >
                                                                        <img
                                                                            src={
                                                                                company.business_license_path.startsWith(
                                                                                    "/storage/"
                                                                                )
                                                                                    ? company.business_license_path
                                                                                    : `/storage/${company.business_license_path}`
                                                                            }
                                                                            alt="مجوز کسب و کار"
                                                                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                                                            onError={(
                                                                                e
                                                                            ) => {
                                                                                e.target.style.display =
                                                                                    "none";
                                                                                e.target.parentNode.innerHTML =
                                                                                    '<div class="flex items-center justify-center h-full text-gray-500">خطا در بارگذاری تصویر</div>';
                                                                            }}
                                                                        />
                                                                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                                                                            <FaSearchPlus className="text-white text-2xl" />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {/* Transport License */}
                                                            {company.transport_license_path && (
                                                                <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                                                                    <div className="flex items-center mb-4">
                                                                        <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center ml-3">
                                                                            <FaTruck className="text-red-600" />
                                                                        </div>
                                                                        <h3 className="font-semibold text-gray-900">
                                                                            مجوز
                                                                            حمل‌ونقل
                                                                        </h3>
                                                                    </div>
                                                                    <div
                                                                        className="aspect-square bg-gray-50 rounded-lg overflow-hidden mb-4 relative group cursor-pointer"
                                                                        onClick={() =>
                                                                            setZoomedImage(
                                                                                {
                                                                                    src: company.transport_license_path.startsWith(
                                                                                        "/storage/"
                                                                                    )
                                                                                        ? company.transport_license_path
                                                                                        : `/storage/${company.transport_license_path}`,
                                                                                    title: "مجوز حمل‌ونقل",
                                                                                }
                                                                            )
                                                                        }
                                                                    >
                                                                        <img
                                                                            src={
                                                                                company.transport_license_path.startsWith(
                                                                                    "/storage/"
                                                                                )
                                                                                    ? company.transport_license_path
                                                                                    : `/storage/${company.transport_license_path}`
                                                                            }
                                                                            alt="مجوز حمل‌ونقل"
                                                                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                                                                            onError={(
                                                                                e
                                                                            ) => {
                                                                                e.target.style.display =
                                                                                    "none";
                                                                                e.target.parentNode.innerHTML =
                                                                                    '<div class="flex items-center justify-center h-full text-gray-500">خطا در بارگذاری تصویر</div>';
                                                                            }}
                                                                        />
                                                                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                                                                            <FaSearchPlus className="text-white text-2xl" />
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Verification Notes */}
                                                        {company.verification_notes && (
                                                            <div className="mt-6">
                                                                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                                                                    <div className="flex">
                                                                        <div className="flex-shrink-0">
                                                                            <svg
                                                                                className="h-5 w-5 text-yellow-400"
                                                                                fill="none"
                                                                                stroke="currentColor"
                                                                                viewBox="0 0 24 24"
                                                                            >
                                                                                <path
                                                                                    strokeLinecap="round"
                                                                                    strokeLinejoin="round"
                                                                                    strokeWidth={
                                                                                        2
                                                                                    }
                                                                                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                                                                />
                                                                            </svg>
                                                                        </div>
                                                                        <div className="mr-3">
                                                                            <h3 className="text-sm font-medium text-yellow-800">
                                                                                یادداشت
                                                                                احراز
                                                                                هویت
                                                                            </h3>
                                                                            <div className="mt-2 text-sm text-yellow-700">
                                                                                <p>
                                                                                    {
                                                                                        company.verification_notes
                                                                                    }
                                                                                </p>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                        {/* Users Tab */}
                                        {activeTab === "users" && (
                                            <div>
                                                {company.users &&
                                                company.users.length > 0 ? (
                                                    <div className="overflow-x-auto">
                                                        <table className="min-w-full divide-y divide-gray-200">
                                                            <thead className="bg-gray-50">
                                                                <tr>
                                                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                        نام
                                                                        کاربری
                                                                    </th>
                                                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                        نام کامل
                                                                    </th>
                                                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                        ایمیل
                                                                    </th>
                                                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                        شماره
                                                                        تلفن
                                                                    </th>
                                                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                        نقش
                                                                    </th>
                                                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                        وضعیت
                                                                    </th>
                                                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                        آخرین
                                                                        ورود
                                                                    </th>
                                                                </tr>
                                                            </thead>
                                                            <tbody className="bg-white divide-y divide-gray-200">
                                                                {company.users.map(
                                                                    (user) => (
                                                                        <tr
                                                                            key={
                                                                                user.id
                                                                            }
                                                                            className="hover:bg-gray-50"
                                                                        >
                                                                            <td className="px-6 py-4 whitespace-nowrap">
                                                                                <div className="flex items-center">
                                                                                    <div className="flex-shrink-0 h-10 w-10">
                                                                                        <div className="h-10 w-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                                                                                            <span className="text-white font-medium text-sm">
                                                                                                {user.name
                                                                                                    ? user.name
                                                                                                          .charAt(
                                                                                                              0
                                                                                                          )
                                                                                                          .toUpperCase()
                                                                                                    : "U"}
                                                                                            </span>
                                                                                        </div>
                                                                                    </div>
                                                                                    <div className="mr-4">
                                                                                        <div className="text-sm font-medium text-gray-900">
                                                                                            {user.username ||
                                                                                                user.name ||
                                                                                                "نام کاربری تعریف نشده"}
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                                                {user.fullname ||
                                                                                    user.name ||
                                                                                    "نام کامل تعریف نشده"}
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                                                {
                                                                                    user.email
                                                                                }
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                                                {user.phone_number ||
                                                                                    "تعریف نشده"}
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                                                {user.roles &&
                                                                                user
                                                                                    .roles
                                                                                    .length >
                                                                                    0 ? (
                                                                                    user.roles.map(
                                                                                        (
                                                                                            role,
                                                                                            index
                                                                                        ) => (
                                                                                            <span
                                                                                                key={
                                                                                                    role.id
                                                                                                }
                                                                                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                                                                    role.display_name ===
                                                                                                    "مدیر شرکت"
                                                                                                        ? "bg-indigo-100 text-indigo-800"
                                                                                                        : role.display_name ===
                                                                                                          "مدیر عملیات"
                                                                                                        ? "bg-teal-100 text-teal-800"
                                                                                                        : "bg-gray-100 text-gray-800"
                                                                                                }`}
                                                                                            >
                                                                                                {
                                                                                                    role.display_name
                                                                                                }
                                                                                            </span>
                                                                                        )
                                                                                    )
                                                                                ) : (
                                                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                                                        {user.role ===
                                                                                        "company_admin"
                                                                                            ? "مدیر شرکت"
                                                                                            : user.role ===
                                                                                              "company_manager"
                                                                                            ? "مدیر عملیات"
                                                                                            : user.role ||
                                                                                              "تعریف نشده"}
                                                                                    </span>
                                                                                )}
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap">
                                                                                <span
                                                                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                                                                        user.status ===
                                                                                        "active"
                                                                                            ? "bg-green-100 text-green-800"
                                                                                            : "bg-red-100 text-red-800"
                                                                                    }`}
                                                                                >
                                                                                    {user.status ===
                                                                                    "active"
                                                                                        ? "فعال"
                                                                                        : "غیرفعال"}
                                                                                </span>
                                                                            </td>
                                                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                                                {user.last_login_at
                                                                                    ? new Date(
                                                                                          user.last_login_at
                                                                                      ).toLocaleDateString(
                                                                                          "fa-IR",
                                                                                          {
                                                                                              year: "numeric",
                                                                                              month: "short",
                                                                                              day: "numeric",
                                                                                              hour: "2-digit",
                                                                                              minute: "2-digit",
                                                                                          }
                                                                                      )
                                                                                    : "هرگز"}
                                                                            </td>
                                                                        </tr>
                                                                    )
                                                                )}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                ) : (
                                                    <div className="text-center py-12">
                                                        <FaUsers className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                                                        <h3 className="text-lg font-medium text-gray-900 mb-2">
                                                            هیچ کاربری یافت نشد
                                                        </h3>
                                                        <p className="text-sm text-gray-500">
                                                            هنوز کاربری برای این
                                                            شرکت ثبت نشده است
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                        {/* Sidebar */}
                        <div className="lg:col-span-1">
                            <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-8">
                                <div className="px-6 py-6">
                                    <div className="flex items-center mb-6">
                                        <h2 className="text-xl font-bold text-gray-900">
                                            عملیات
                                        </h2>
                                    </div>
                                    <div className="space-y-3">
                                        <button
                                            onClick={() =>
                                                setShowEditModal(true)
                                            }
                                            className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors flex items-center justify-center"
                                        >
                                            <FaEdit className="ml-2" />
                                            ویرایش اطلاعات
                                        </button>

                                        {/* Verification Action Buttons */}
                                        {company.verification_status === 'pending' || company.verification_status === 'under_review' ? (
                                            <>
                                                <button
                                                    onClick={() => {
                                                        setVerificationData({
                                                            ...verificationData,
                                                            notes: "",
                                                        });
                                                        setShowVerificationModal("approve");
                                                    }}
                                                    className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors flex items-center justify-center"
                                                >
                                                    <FaCheckCircle className="ml-2" />
                                                    تأیید احراز هویت
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setVerificationData({
                                                            ...verificationData,
                                                            reason: "",
                                                        });
                                                        setShowVerificationModal("reject");
                                                    }}
                                                    className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors flex items-center justify-center"
                                                >
                                                    <FaTimesCircle className="ml-2" />
                                                    رد احراز هویت
                                                </button>
                                            </>
                                        ) : null}

                                        {company.is_active ? (
                                            <button
                                                onClick={() =>
                                                    setShowSuspendModal(true)
                                                }
                                                className="w-full px-4 py-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-colors flex items-center justify-center"
                                            >
                                                <FaBan className="ml-2" />
                                                تعلیق شرکت
                                            </button>
                                        ) : (
                                            <button
                                                onClick={() =>
                                                    setShowUnsuspendModal(true)
                                                }
                                                className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors flex items-center justify-center"
                                            >
                                                <FaUndo className="ml-2" />
                                                لغو تعلیق
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Quick Stats Card */}
                            <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-8">
                                <div className="px-6 py-6">
                                    <div className="flex items-center mb-6">
                                        <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center ml-3">
                                            <svg
                                                className="w-5 h-5 text-green-600"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                                                />
                                            </svg>
                                        </div>
                                        <h2 className="text-xl font-bold text-gray-900">
                                            آمار
                                        </h2>
                                    </div>
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                            <div className="flex items-center">
                                                <FaBus className="h-5 w-5 text-blue-500 ml-2" />
                                                <span className="text-sm text-gray-600">
                                                    وسایل نقلیه
                                                </span>
                                            </div>
                                            <span className="text-sm font-bold text-gray-900">
                                                {company.vehicles?.length || 0}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                            <div className="flex items-center">
                                                <FaRoute className="h-5 w-5 text-green-500 ml-2" />
                                                <span className="text-sm text-gray-600">
                                                    مسیرها
                                                </span>
                                            </div>
                                            <span className="text-sm font-bold text-gray-900">
                                                {company.routes?.length || 0}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                            <div className="flex items-center">
                                                <FaCalendarAlt className="h-5 w-5 text-purple-500 ml-2" />
                                                <span className="text-sm text-gray-600">
                                                    سفرها
                                                </span>
                                            </div>
                                            <span className="text-sm font-bold text-gray-900">
                                                {company.trips?.length || 0}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                            <div className="flex items-center">
                                                <FaUser className="h-5 w-5 text-orange-500 ml-2" />
                                                <span className="text-sm text-gray-600">
                                                    کاربران
                                                </span>
                                            </div>
                                            <span className="text-sm font-bold text-gray-900">
                                                {company.users?.length || 0}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Timeline Card */}
                            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                                <div className="px-6 py-6">
                                    <div className="flex items-center mb-6">
                                        <div className="w-10 h-10 bg-pink-100 rounded-lg flex items-center justify-center ml-3">
                                            <FaCalendarAlt className="text-pink-600" />
                                        </div>
                                        <h2 className="text-xl font-bold text-gray-900">
                                            تاریخچه رویدادها
                                        </h2>
                                    </div>
                                    <div className="flow-root">
                                        <ul className="-mb-8">
                                            <li>
                                                <div className="relative pb-8">
                                                    <span
                                                        className="absolute top-4 right-4 -mr-px h-full w-0.5 bg-gray-200"
                                                        aria-hidden="true"
                                                    ></span>
                                                    <div className="relative flex space-x-3 space-x-reverse">
                                                        <div>
                                                            <span className="h-8 w-8 rounded-full bg-blue-500 flex items-center justify-center ring-8 ring-white">
                                                                <FaTruck className="h-4 w-4 text-white" />
                                                            </span>
                                                        </div>
                                                        <div className="flex-1 pt-1.5">
                                                            <p className="text-sm text-gray-500">
                                                                ثبت نام شرکت
                                                            </p>
                                                            <p className="text-xs text-gray-400">
                                                                {new Date(
                                                                    company.created_at
                                                                ).toLocaleDateString(
                                                                    "fa-IR",
                                                                    {
                                                                        year: "numeric",
                                                                        month: "long",
                                                                        day: "numeric",
                                                                    }
                                                                )}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </li>
                                            {company.verification_submitted_at && (
                                                <li>
                                                    <div className="relative pb-8">
                                                        <span
                                                            className="absolute top-4 right-4 -mr-px h-full w-0.5 bg-gray-200"
                                                            aria-hidden="true"
                                                        ></span>
                                                        <div className="relative flex space-x-3 space-x-reverse">
                                                            <div>
                                                                <span className="h-8 w-8 rounded-full bg-yellow-500 flex items-center justify-center ring-8 ring-white">
                                                                    <FaFileAlt className="h-4 w-4 text-white" />
                                                                </span>
                                                            </div>
                                                            <div className="flex-1 pt-1.5">
                                                                <p className="text-sm text-gray-500">
                                                                    ارسال مدارک
                                                                    احراز هویت
                                                                </p>
                                                                <p className="text-xs text-gray-400">
                                                                    {new Date(
                                                                        company.verification_submitted_at
                                                                    ).toLocaleDateString(
                                                                        "fa-IR",
                                                                        {
                                                                            year: "numeric",
                                                                            month: "long",
                                                                            day: "numeric",
                                                                        }
                                                                    )}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </li>
                                            )}
                                            {company.verification_approved_at && (
                                                <li>
                                                    <div className="relative">
                                                        <div className="relative flex space-x-3 space-x-reverse">
                                                            <div>
                                                                <span className="h-8 w-8 rounded-full bg-green-500 flex items-center justify-center ring-8 ring-white">
                                                                    <FaCheckCircle className="h-4 w-4 text-white" />
                                                                </span>
                                                            </div>
                                                            <div className="flex-1 pt-1.5">
                                                                <p className="text-sm text-gray-500">
                                                                    تأیید احراز
                                                                    هویت
                                                                </p>
                                                                <p className="text-xs text-gray-400">
                                                                    {new Date(
                                                                        company.verification_approved_at
                                                                    ).toLocaleDateString(
                                                                        "fa-IR",
                                                                        {
                                                                            year: "numeric",
                                                                            month: "long",
                                                                            day: "numeric",
                                                                        }
                                                                    )}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </li>
                                            )}
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modals */}
            {/* Edit Modal */}
            <ReusableModal
                isOpen={showEditModal}
                onClose={() => setShowEditModal(false)}
                title="ویرایش اطلاعات شرکت"
                size="lg"
            >
                <form onSubmit={handleEdit}>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                نام شرکت
                            </label>
                            <input
                                type="text"
                                value={editData.name}
                                onChange={(e) =>
                                    setEditData("name", e.target.value)
                                }
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required
                            />
                            {errors.name && (
                                <p className="text-red-500 text-sm mt-1">
                                    {errors.name}
                                </p>
                            )}
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    ایمیل
                                </label>
                                <input
                                    type="email"
                                    value={editData.email}
                                    onChange={(e) =>
                                        setEditData("email", e.target.value)
                                    }
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    required
                                />
                                {errors.email && (
                                    <p className="text-red-500 text-sm mt-1">
                                        {errors.email}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    تلفن همراه
                                </label>
                                <input
                                    type="text"
                                    value={editData.phone}
                                    onChange={(e) =>
                                        setEditData("phone", e.target.value)
                                    }
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    required
                                />
                                {errors.phone && (
                                    <p className="text-red-500 text-sm mt-1">
                                        {errors.phone}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    تلفن ثابت
                                </label>
                                <input
                                    type="text"
                                    value={editData.telephone}
                                    onChange={(e) =>
                                        setEditData("telephone", e.target.value)
                                    }
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="اختیاری"
                                />
                                {errors.telephone && (
                                    <p className="text-red-500 text-sm mt-1">
                                        {errors.telephone}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    فکس
                                </label>
                                <input
                                    type="text"
                                    value={editData.fax}
                                    onChange={(e) =>
                                        setEditData("fax", e.target.value)
                                    }
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="اختیاری"
                                />
                                {errors.fax && (
                                    <p className="text-red-500 text-sm mt-1">
                                        {errors.fax}
                                    </p>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    شهر
                                </label>
                                <input
                                    type="text"
                                    value={editData.city}
                                    onChange={(e) =>
                                        setEditData("city", e.target.value)
                                    }
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    placeholder="اختیاری"
                                />
                                {errors.city && (
                                    <p className="text-red-500 text-sm mt-1">
                                        {errors.city}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                شماره مجوز
                            </label>
                            <input
                                type="text"
                                value={editData.license_number}
                                onChange={(e) =>
                                    setEditData(
                                        "license_number",
                                        e.target.value
                                    )
                                }
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required
                            />
                            {errors.license_number && (
                                <p className="text-red-500 text-sm mt-1">
                                    {errors.license_number}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                آدرس
                            </label>
                            <textarea
                                value={editData.address}
                                onChange={(e) =>
                                    setEditData("address", e.target.value)
                                }
                                rows="2"
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                required
                            />
                            {errors.address && (
                                <p className="text-red-500 text-sm mt-1">
                                    {errors.address}
                                </p>
                            )}
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                توضیحات
                            </label>
                            <textarea
                                value={editData.description}
                                onChange={(e) =>
                                    setEditData("description", e.target.value)
                                }
                                rows="3"
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                placeholder="توضیحات اختیاری در مورد شرکت"
                            />
                            {errors.description && (
                                <p className="text-red-500 text-sm mt-1">
                                    {errors.description}
                                </p>
                            )}
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 mt-6">
                        <button
                            type="button"
                            onClick={() => setShowEditModal(false)}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                        >
                            انصراف
                        </button>
                        <button
                            type="submit"
                            disabled={editProcessing}
                            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50"
                        >
                            {editProcessing
                                ? "در حال ذخیره..."
                                : "ذخیره تغییرات"}
                        </button>
                    </div>
                </form>
            </ReusableModal>

            {/* Suspend Modal */}
            <ReusableModal
                isOpen={showSuspendModal}
                onClose={() => setShowSuspendModal(false)}
                title="تعلیق شرکت"
                type="warning"
            >
                <form onSubmit={handleSuspend}>
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            دلیل تعلیق
                        </label>
                        <textarea
                            value={suspendData.reason}
                            onChange={(e) =>
                                setSuspendData("reason", e.target.value)
                            }
                            rows="3"
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500"
                            required
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setShowSuspendModal(false)}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                        >
                            انصراف
                        </button>
                        <button
                            type="submit"
                            disabled={suspendProcessing}
                            className="px-4 py-2 text-sm font-medium text-white bg-yellow-600 rounded-md hover:bg-yellow-700 disabled:opacity-50"
                        >
                            {suspendProcessing
                                ? "در حال پردازش..."
                                : "تعلیق شرکت"}
                        </button>
                    </div>
                </form>
            </ReusableModal>

            {/* Unsuspend Modal */}
            <ReusableModal
                isOpen={showUnsuspendModal}
                onClose={() => setShowUnsuspendModal(false)}
                title="لغو تعلیق شرکت"
                type="success"
            >
                <form onSubmit={handleUnsuspend}>
                    <div className="mb-4">
                        <p className="text-sm text-gray-600 mb-4">
                            آیا از لغو تعلیق این شرکت اطمینان دارید؟
                        </p>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            دلیل لغو تعلیق
                        </label>
                        <textarea
                            value={unsuspendData.unsuspend_reason}
                            onChange={(e) =>
                                setUnsuspendData(
                                    "unsuspend_reason",
                                    e.target.value
                                )
                            }
                            rows="3"
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                            required
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setShowUnsuspendModal(false)}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                        >
                            انصراف
                        </button>
                        <button
                            type="submit"
                            disabled={unsuspendProcessing}
                            className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50"
                        >
                            {unsuspendProcessing
                                ? "در حال پردازش..."
                                : "لغو تعلیق"}
                        </button>
                    </div>
                </form>
            </ReusableModal>

            {/* Verification Modal */}
            <ReusableModal
                isOpen={showVerificationModal}
                onClose={() => setShowVerificationModal(false)}
                title={
                    showVerificationModal === "approve"
                        ? "تأیید احراز هویت"
                        : "رد احراز هویت"
                }
                type={
                    showVerificationModal === "approve" ? "success" : "danger"
                }
            >
                <form
                    onSubmit={
                        showVerificationModal === "approve"
                            ? handleApproveVerification
                            : handleRejectVerification
                    }
                >
                    <div className="mb-4">
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            {showVerificationModal === "approve"
                                ? "یادداشت (اختیاری)"
                                : "دلیل رد"}
                        </label>
                        <textarea
                            value={
                                showVerificationModal === "approve"
                                    ? verificationData.notes
                                    : verificationData.reason
                            }
                            onChange={(e) =>
                                setVerificationData(
                                    showVerificationModal === "approve"
                                        ? "notes"
                                        : "reason",
                                    e.target.value
                                )
                            }
                            rows="3"
                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required={showVerificationModal === "reject"}
                            placeholder={
                                showVerificationModal === "approve"
                                    ? "یادداشت خود را اینجا بنویسید..."
                                    : "لطفاً دلیل رد را مشخص کنید..."
                            }
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setShowVerificationModal(false)}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                        >
                            انصراف
                        </button>
                        <button
                            type="submit"
                            disabled={verificationProcessing}
                            className={`px-4 py-2 text-sm font-medium text-white rounded-md disabled:opacity-50 ${
                                showVerificationModal === "approve"
                                    ? "bg-green-600 hover:bg-green-700"
                                    : "bg-red-600 hover:bg-red-700"
                            }`}
                        >
                            {verificationProcessing
                                ? "در حال پردازش..."
                                : showVerificationModal === "approve"
                                ? "تأیید احراز هویت"
                                : "رد احراز هویت"}
                        </button>
                    </div>
                </form>
            </ReusableModal>

            {/* Image Zoom Modal */}
            {zoomedImage && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4"
                    onClick={() => setZoomedImage(null)}
                >
                    <div className="relative max-w-6xl max-h-full">
                        <button
                            onClick={() => setZoomedImage(null)}
                            className="absolute top-4 left-4 text-white bg-black bg-opacity-50 rounded-full p-2 hover:bg-opacity-75 transition-all z-10"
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
                        <div className="text-white text-center mb-4 text-lg font-semibold">
                            {zoomedImage.title}
                        </div>
                        <img
                            src={zoomedImage.src}
                            alt={zoomedImage.title}
                            className="max-w-full max-h-[85vh] object-contain rounded-lg"
                            onClick={(e) => e.stopPropagation()}
                        />
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}

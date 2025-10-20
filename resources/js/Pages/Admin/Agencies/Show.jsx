import { Head, Link, useForm, router } from "@inertiajs/react";
import AdminLayout from "@/Layouts/AdminLayout";
import BackButton from "@/Components/BackButton";
import { useState } from "react";
import ApprovalModal from "@/Components/ApprovalModal";
import KycApprovalModal from "@/Components/KycApprovalModal";
import {
    FaSearchPlus,
    FaMapMarkerAlt,
    FaFileAlt,
    FaUsers,
} from "react-icons/fa";

export default function AgencyShow({ agency }) {
    const [showApproveModal, setShowApproveModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [showSuspendModal, setShowSuspendModal] = useState(false);
    const [showKycApproveModal, setShowKycApproveModal] = useState(false);
    const [showKycRejectModal, setShowKycRejectModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showUnsuspendModal, setShowUnsuspendModal] = useState(false);
    const [zoomedImage, setZoomedImage] = useState(null);
    const [isSuspending, setIsSuspending] = useState(false);
    const [isUnsuspending, setIsUnsuspending] = useState(false);
    const [activeTab, setActiveTab] = useState(
        agency.kyc_status === 'pending' || agency.kyc_status === 'under_review'
            ? 'documents'
            : 'addresses'
    );

    const {
        data: approveData,
        setData: setApproveData,
        post: approvePost,
        processing: approveProcessing,
    } = useForm({
        license_number: agency.license_number || "",
    });

    const {
        data: rejectData,
        setData: setRejectData,
        post: rejectPost,
        processing: rejectProcessing,
    } = useForm({
        rejection_reason: "",
    });


    const {
        data: kycApproveData,
        setData: setKycApproveData,
        post: kycApprovePost,
        processing: kycApproveProcessing,
    } = useForm({
        kyc_notes: "",
    });

    const {
        data: kycRejectData,
        setData: setKycRejectData,
        post: kycRejectPost,
        processing: kycRejectProcessing,
    } = useForm({
        kyc_notes: "",
    });

    const {
        data: editData,
        setData: setEditData,
        put: editPut,
        processing: editProcessing,
    } = useForm({
        business_type: agency.business_type || "",
        registration_number: agency.registration_number || "",
        establishment_date: agency.establishment_date || "",
    });


    const handleApprove = (reason) => {
        setApproveData("license_number", agency.license_number || "");
        approvePost(route("admin.agencies.approve", agency.id), {
            onSuccess: () => setShowApproveModal(false),
        });
    };

    const handleReject = (reason) => {
        setRejectData("rejection_reason", reason);
        rejectPost(route("admin.agencies.reject", agency.id), {
            onSuccess: () => {
                setShowRejectModal(false);
                setRejectData("rejection_reason", ""); // Reset form data
            },
        });
    };

    const handleSuspend = (reason) => {
        setIsSuspending(true);
        router.post(route("admin.agencies.suspend", agency.id), {
            suspension_reason: reason
        }, {
            onSuccess: () => {
                setShowSuspendModal(false);
                setIsSuspending(false);
            },
            onError: (errors) => {
                console.error('Suspend error:', errors);
                setIsSuspending(false);
            },
            onFinish: () => {
                setIsSuspending(false);
            }
        });
    };

    const handleKycApprove = (notes) => {
        setKycApproveData("kyc_notes", notes);
        kycApprovePost(route("admin.agencies.kyc.approve", agency.id), {
            onSuccess: () => setShowKycApproveModal(false),
        });
    };

    const handleKycReject = (notes) => {
        setKycRejectData("kyc_notes", notes);
        kycRejectPost(route("admin.agencies.kyc.reject", agency.id), {
            onSuccess: () => setShowKycRejectModal(false),
        });
    };

    const handleEdit = (e) => {
        e.preventDefault();
        editPut(route("admin.agencies.update", agency.id), {
            onSuccess: () => setShowEditModal(false),
        });
    };

    const handleUnsuspend = (reason) => {
        setIsUnsuspending(true);
        router.post(route("admin.agencies.unsuspend", agency.id), {
            unsuspend_reason: reason
        }, {
            onSuccess: () => {
                setShowUnsuspendModal(false);
                setIsUnsuspending(false);
            },
            onError: (errors) => {
                console.error('Unsuspend error:', errors);
                setIsUnsuspending(false);
            },
            onFinish: () => {
                setIsUnsuspending(false);
            }
        });
    };

    const getStatusBadge = (status) => {
        const statusClasses = {
            pending: "bg-yellow-100 text-yellow-800",
            approved: "bg-green-100 text-green-800",
            suspended: "bg-red-100 text-red-800",
            rejected: "bg-red-100 text-red-800",
        };
        const statusLabels = {
            pending: "در انتظار تایید",
            approved: "فعال",
            suspended: "تعلیق شده",
            rejected: "رد شده",
        };
        return (
            <span
                className={`px-3 py-1 text-sm font-medium rounded-full ${statusClasses[status]}`}
            >
                {statusLabels[status]}
            </span>
        );
    };

    const getKycStatusBadge = (kycStatus) => {
        const statusClasses = {
            pending: "bg-yellow-100 text-yellow-800",
            approved: "bg-green-100 text-green-800",
            rejected: "bg-red-100 text-red-800",
            under_review: "bg-blue-100 text-blue-800",
        };
        const statusLabels = {
            pending: "در انتظار احراز هویت",
            approved: "احراز هویت تایید شده",
            rejected: "احراز هویت رد شده",
            under_review: "در حال بررسی",
        };
        return (
            <span
                className={`px-3 py-1 text-sm font-medium rounded-full ${statusClasses[kycStatus]}`}
            >
                {statusLabels[kycStatus]}
            </span>
        );
    };

    return (
        <AdminLayout>
            <Head title={`جزئیات آژانس - ${agency.name}`} />

            <div className="min-h-screen bg-gray-50 py-8">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header Section */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-8">
                        <div className="px-6 py-8">
                            {/* Back Button */}
                            <div className="mb-6">
                                <BackButton
                                    href={route("admin.agencies.index")}
                                    label="بازگشت به لیست آژانس‌ها"
                                />
                            </div>

                            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                                <div className="flex items-center space-x-4 space-x-reverse mb-4 lg:mb-0">
                                    <div className="flex-shrink-0">
                                        <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                                            <svg
                                                className="w-8 h-8 text-white"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                                                />
                                            </svg>
                                        </div>
                                    </div>
                                    <div>
                                        <h1 className="text-3xl font-bold text-gray-900">
                                            {agency.name}
                                        </h1>
                                        <p className="text-gray-600 text-lg">
                                            شماره مجوز:{" "}
                                            {agency.license_number ||
                                                "ثبت نشده"}
                                        </p>
                                        <p className="text-sm text-gray-500 mt-1">
                                            تاریخ ثبت:{" "}
                                            {new Date(
                                                agency.created_at
                                            ).toLocaleDateString("fa-IR")}
                                        </p>
                                        <div className="mt-3">
                                            <div className="inline-flex items-center px-4 py-2 bg-green-100 text-green-800 rounded-lg">
                                                <svg
                                                    className="w-5 h-5 ml-2"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1"
                                                    />
                                                </svg>
                                                <span className="font-semibold">
                                                    موجودی کیف پول:{" "}
                                                    {agency.wallet_balance.toLocaleString(
                                                        "fa-IR"
                                                    )}{" "}
                                                    AFN
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    {getStatusBadge(agency.status)}
                                    {getKycStatusBadge(agency.kyc_status)}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Main Content Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Agency Information Card */}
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
                                            اطلاعات آژانس
                                        </h2>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div className="space-y-4">
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    نام آژانس
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {agency.name}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    ایمیل
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {agency.email}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    تلفن همراه
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {agency.phone}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    تلفن ثابت
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {agency.telephone ||
                                                        "ثبت نشده"}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    فکس
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {agency.fax || "ثبت نشده"}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    شهر
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {agency.city}
                                                </p>
                                            </div>
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <label className="block text-sm font-medium text-gray-600 mb-2">
                                                    تاریخ تاسیس آژانس
                                                </label>
                                                <p className="text-gray-900 font-medium">
                                                    {agency.establishment_date
                                                        ? new Date(
                                                              agency.establishment_date
                                                          ).toLocaleDateString(
                                                              "fa-IR"
                                                          )
                                                        : "ثبت نشده"}
                                                </p>
                                            </div>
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
                                                            setActiveTab(
                                                                "addresses"
                                                            )
                                                        }
                                                        className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                                                            activeTab ===
                                                            "addresses"
                                                                ? "border-blue-500 text-blue-600"
                                                                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                                        }`}
                                                    >
                                                        <div className="flex items-center">
                                                            <FaMapMarkerAlt className="w-4 h-4 ml-2" />
                                                            نشانی‌های آژانس
                                                        </div>
                                                    </button>
                                                    <button
                                                        onClick={() =>
                                                            setActiveTab(
                                                                "documents"
                                                            )
                                                        }
                                                        className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                                                            activeTab ===
                                                            "documents"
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
                                                            setActiveTab(
                                                                "users"
                                                            )
                                                        }
                                                        className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                                                            activeTab ===
                                                            "users"
                                                                ? "border-blue-500 text-blue-600"
                                                                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                                                        }`}
                                                    >
                                                        <div className="flex items-center">
                                                            <FaUsers className="w-4 h-4 ml-2" />
                                                            کاربران آژانس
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
                                                                        نشانی
                                                                        اصلی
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
                                                                                agency.city
                                                                            }
                                                                        </span>
                                                                    </div>
                                                                    <div>
                                                                        <span className="text-sm font-medium text-blue-700">
                                                                            آدرس:{" "}
                                                                        </span>
                                                                        <span className="text-blue-900">
                                                                            {
                                                                                agency.address
                                                                            }
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Additional Addresses */}
                                                        {agency.additional_addresses &&
                                                            Array.isArray(
                                                                agency.additional_addresses
                                                            ) &&
                                                            agency
                                                                .additional_addresses
                                                                .length > 0 && (
                                                                <div>
                                                                    <div className="space-y-3">
                                                                        {agency.additional_addresses.map(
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
                                                                                            {agency.kyc_status !==
                                                                                                "approved" && (
                                                                                                <span
                                                                                                    className={`px-2 py-1 text-xs font-medium rounded-full ${
                                                                                                        agency.kyc_status ===
                                                                                                        "rejected"
                                                                                                            ? "bg-red-100 text-red-800"
                                                                                                            : "bg-yellow-100 text-yellow-800"
                                                                                                    }`}
                                                                                                >
                                                                                                    {agency.kyc_status ===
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

                                                {/* Documents Tab */}
                                                {activeTab === "documents" && (
                                                    <div>
                                                        {!agency.kyc_submitted_at ? (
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
                                                                        strokeWidth={
                                                                            2
                                                                        }
                                                                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                                                    />
                                                                </svg>
                                                                <p className="text-gray-600">
                                                                    مدارک احراز
                                                                    هویت هنوز
                                                                    ارسال نشده
                                                                    است
                                                                </p>
                                                            </div>
                                                        ) : (
                                                            <div className="space-y-6">
                                                                {/* KYC Submission Date */}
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
                                                                                    strokeWidth={2}
                                                                                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                                                                                />
                                                                            </svg>
                                                                        </div>
                                                                        <div>
                                                                            <p className="text-blue-700 text-sm mt-1">
                                                                                {new Date(agency.kyc_submitted_at).toLocaleDateString('fa-IR', {
                                                                                    year: 'numeric',
                                                                                    month: 'long',
                                                                                    day: 'numeric',
                                                                                    hour: '2-digit',
                                                                                    minute: '2-digit'
                                                                                })}
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                </div>

                                                                {/* Document Action Buttons */}
                                                                {agency.kyc_status ===
                                                                    "pending" ||
                                                                agency.kyc_status ===
                                                                    "under_review" ? (
                                                                    <div className="flex gap-2 mb-6">

                                                                    </div>
                                                                ) : null}

                                                                {/* Document Images Grid */}
                                                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                                                    {/* Agency Logo */}
                                                                    {agency.agency_logo_path && (
                                                                        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                                                                            <div className="flex items-center mb-4">
                                                                                <h3 className="font-semibold text-gray-900">
                                                                                    لوگوی
                                                                                    آژانس
                                                                                </h3>
                                                                            </div>
                                                                            <div
                                                                                className="aspect-square bg-gray-50 rounded-lg overflow-hidden mb-4 relative group cursor-pointer"
                                                                                onClick={() =>
                                                                                    setZoomedImage(
                                                                                        {
                                                                                            src: agency.agency_logo_path.startsWith(
                                                                                                "/storage/"
                                                                                            )
                                                                                                ? agency.agency_logo_path
                                                                                                : `/storage/${agency.agency_logo_path}`,
                                                                                            title: "لوگوی آژانس",
                                                                                        }
                                                                                    )
                                                                                }
                                                                            >
                                                                                <img
                                                                                    src={
                                                                                        agency.agency_logo_path.startsWith(
                                                                                            "/storage/"
                                                                                        )
                                                                                            ? agency.agency_logo_path
                                                                                            : `/storage/${agency.agency_logo_path}`
                                                                                    }
                                                                                    alt="لوگوی آژانس"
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
                                                                    {agency.office_exterior_path && (
                                                                        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                                                                            <div className="flex items-center mb-4">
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
                                                                                            src: agency.office_exterior_path.startsWith(
                                                                                                "/storage/"
                                                                                            )
                                                                                                ? agency.office_exterior_path
                                                                                                : `/storage/${agency.office_exterior_path}`,
                                                                                            title: "نمای بیرونی دفتر",
                                                                                        }
                                                                                    )
                                                                                }
                                                                            >
                                                                                <img
                                                                                    src={
                                                                                        agency.office_exterior_path.startsWith(
                                                                                            "/storage/"
                                                                                        )
                                                                                            ? agency.office_exterior_path
                                                                                            : `/storage/${agency.office_exterior_path}`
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
                                                                    {agency.owner_photo_path && (
                                                                        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                                                                            <div className="flex items-center mb-4">
                                                                                <h3 className="font-semibold text-gray-900">
                                                                                    عکس
                                                                                    مدیر آژانس
                                                                                </h3>
                                                                            </div>
                                                                            <div
                                                                                className="aspect-square bg-gray-50 rounded-lg overflow-hidden mb-4 relative group cursor-pointer"
                                                                                onClick={() =>
                                                                                    setZoomedImage(
                                                                                        {
                                                                                            src: agency.owner_photo_path.startsWith(
                                                                                                "/storage/"
                                                                                            )
                                                                                                ? agency.owner_photo_path
                                                                                                : `/storage/${agency.owner_photo_path}`,
                                                                                            title: "عکس مدیر آژانس",
                                                                                        }
                                                                                    )
                                                                                }
                                                                            >
                                                                                <img
                                                                                    src={
                                                                                        agency.owner_photo_path.startsWith(
                                                                                            "/storage/"
                                                                                        )
                                                                                            ? agency.owner_photo_path
                                                                                            : `/storage/${agency.owner_photo_path}`
                                                                                    }
                                                                                    alt="عکس مدیر آژانس"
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
                                                                    {agency.business_license_path && (
                                                                        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                                                                            <div className="flex items-center mb-4">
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
                                                                                            src: agency.business_license_path.startsWith(
                                                                                                "/storage/"
                                                                                            )
                                                                                                ? agency.business_license_path
                                                                                                : `/storage/${agency.business_license_path}`,
                                                                                            title: "مجوز کسب و کار",
                                                                                        }
                                                                                    )
                                                                                }
                                                                            >
                                                                                <img
                                                                                    src={
                                                                                        agency.business_license_path.startsWith(
                                                                                            "/storage/"
                                                                                        )
                                                                                            ? agency.business_license_path
                                                                                            : `/storage/${agency.business_license_path}`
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

                                                                    {/* Tazkira Image */}
                                                                    {agency.tazkira_image_path && (
                                                                        <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
                                                                            <div className="flex items-center mb-4">
                                                                                <h3 className="font-semibold text-gray-900">
                                                                                    تصویر
                                                                                    تذکره
                                                                                </h3>
                                                                            </div>
                                                                            <div
                                                                                className="aspect-square bg-gray-50 rounded-lg overflow-hidden mb-4 relative group cursor-pointer"
                                                                                onClick={() =>
                                                                                    setZoomedImage(
                                                                                        {
                                                                                            src: agency.tazkira_image_path.startsWith(
                                                                                                "/storage/"
                                                                                            )
                                                                                                ? agency.tazkira_image_path
                                                                                                : `/storage/${agency.tazkira_image_path}`,
                                                                                            title: "تصویر تذکره",
                                                                                        }
                                                                                    )
                                                                                }
                                                                            >
                                                                                <img
                                                                                    src={
                                                                                        agency.tazkira_image_path.startsWith(
                                                                                            "/storage/"
                                                                                        )
                                                                                            ? agency.tazkira_image_path
                                                                                            : `/storage/${agency.tazkira_image_path}`
                                                                                    }
                                                                                    alt="تصویر تذکره"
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
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Users Tab */}
                                                {activeTab === "users" && (
                                                    <div>
                                                        {agency.users &&
                                                        agency.users.length >
                                                            0 ? (
                                                            <div className="overflow-x-auto">
                                                                <table className="min-w-full divide-y divide-gray-200">
                                                                    <thead className="bg-gray-50">
                                                                        <tr>
                                                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                                نام
                                                                                کاربری
                                                                            </th>
                                                                            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                                                نام
                                                                                کامل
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
                                                                        {agency.users.map(
                                                                            (
                                                                                user
                                                                            ) => (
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
                                                                                                            "مدیر آژانس"
                                                                                                                ? "bg-indigo-100 text-indigo-800"
                                                                                                                : role.display_name ===
                                                                                                                  "مدیر عملیات آژانس"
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
                                                                                                "agency_admin"
                                                                                                    ? "مدیر آژانس"
                                                                                                    : user.role ===
                                                                                                      "agency_manager"
                                                                                                    ? "مدیر عملیات آژانس"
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
                                                                    هیچ کاربری
                                                                    یافت نشد
                                                                </h3>
                                                                <p className="text-sm text-gray-500">
                                                                    هنوز کاربری
                                                                    برای این
                                                                    آژانس ثبت
                                                                    نشده است
                                                                </p>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Sidebar */}
                            <div className="lg:col-span-1">
                                {!agency.kyc_submitted_at ? (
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
                                            مدارک احراز هویت هنوز ارسال نشده است
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-6">
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Action Buttons Card */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-8 h-fit">
                            <div className="px-6 py-6">
                                <div className="flex items-center mb-6">
                                    <h2 className="text-xl font-bold text-gray-900">
                                        عملیات
                                    </h2>
                                </div>
                                <div className="space-y-3">
                                    <button
                                        onClick={() => setShowEditModal(true)}
                                        className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors flex items-center justify-center"
                                    >
                                        ویرایش اطلاعات تکمیلی
                                    </button>

                                    {agency.status === "pending" && (
                                        <>
                                            <button
                                                onClick={() =>
                                                    setShowApproveModal(true)
                                                }
                                                className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors flex items-center justify-center"
                                            >
                                                <svg
                                                    className="w-5 h-5 ml-2"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M5 13l4 4L19 7"
                                                    />
                                                </svg>
                                                تایید آژانس
                                            </button>
                                            <button
                                                onClick={() =>
                                                    setShowRejectModal(true)
                                                }
                                                className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors flex items-center justify-center"
                                            >
                                                <svg
                                                    className="w-5 h-5 ml-2"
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
                                                رد آژانس
                                            </button>
                                        </>
                                    )}
                                    {agency.status === "approved" && (
                                        <button
                                            onClick={() =>
                                                setShowSuspendModal(true)
                                            }
                                            className="w-full px-4 py-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition-colors flex items-center justify-center"
                                        >
                                            تعلیق آژانس
                                        </button>
                                    )}
                                    {agency.status === "suspended" && (
                                        <button
                                            onClick={() =>
                                                setShowUnsuspendModal(true)
                                            }
                                            className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors flex items-center justify-center"
                                        >
                                            <svg
                                                className="w-5 h-5 ml-2"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth={2}
                                                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                                                />
                                            </svg>
                                            لغو تعلیق
                                        </button>
                                    )}

                                    {/* KYC Action Buttons */}
                                    {agency.kyc_status === "pending" && (
                                        <>
                                            <button
                                                onClick={() =>
                                                    setShowKycApproveModal(true)
                                                }
                                                className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors flex items-center justify-center"
                                            >
                                                تایید احراز هویت
                                            </button>
                                            <button
                                                onClick={() =>
                                                    setShowKycRejectModal(true)
                                                }
                                                className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors flex items-center justify-center"
                                            >
                                                رد احراز هویت
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="lg:col-span-1"></div>
                {/* Modals */}

                {/* Agency Approval Modal */}
                <ApprovalModal
                    isOpen={showApproveModal}
                    onClose={() => setShowApproveModal(false)}
                    onConfirm={handleApprove}
                    type="approve"
                    title="تایید آژانس"
                    description={`آیا از تایید آژانس "${agency.name}" اطمینان دارید؟`}
                    confirmButtonText="تایید آژانس"
                    isLoading={approveProcessing}
                    requireReason={false}
                />

                {/* Agency Rejection Modal */}
                <ApprovalModal
                    isOpen={showRejectModal}
                    onClose={() => setShowRejectModal(false)}
                    onConfirm={handleReject}
                    type="reject"
                    title="رد آژانس"
                    description={`آیا از رد آژانس "${agency.name}" اطمینان دارید؟`}
                    confirmButtonText="رد آژانس"
                    isLoading={rejectProcessing}
                    requireReason={true}
                    reasonLabel="دلیل رد"
                    reasonPlaceholder="لطفاً دلیل رد آژانس را به تفصیل توضیح دهید..."
                />

                {/* Agency Suspension Modal */}
                <ApprovalModal
                    isOpen={showSuspendModal}
                    onClose={() => setShowSuspendModal(false)}
                    onConfirm={handleSuspend}
                    type="suspend"
                    title="تعلیق آژانس"
                    description={`آیا از تعلیق آژانس "${agency.name}" اطمینان دارید؟`}
                    confirmButtonText="تعلیق آژانس"
                    isLoading={isSuspending}
                    requireReason={true}
                    reasonLabel="دلیل تعلیق"
                    reasonPlaceholder="لطفاً دلیل تعلیق آژانس را به تفصیل توضیح دهید..."
                />

                {/* KYC Approval Modal */}
                <KycApprovalModal
                    isOpen={showKycApproveModal}
                    onClose={() => setShowKycApproveModal(false)}
                    onConfirm={handleKycApprove}
                    type="approve"
                    agencyName={agency.name}
                    isLoading={kycApproveProcessing}
                />

                {/* KYC Rejection Modal */}
                <KycApprovalModal
                    isOpen={showKycRejectModal}
                    onClose={() => setShowKycRejectModal(false)}
                    onConfirm={handleKycReject}
                    type="reject"
                    agencyName={agency.name}
                    isLoading={kycRejectProcessing}
                />

                {/* Unsuspend Modal */}
                <ApprovalModal
                    isOpen={showUnsuspendModal}
                    onClose={() => setShowUnsuspendModal(false)}
                    onConfirm={handleUnsuspend}
                    type="approve"
                    title="لغو تعلیق آژانس"
                    description={`آیا از لغو تعلیق آژانس "${agency.name}" اطمینان دارید؟`}
                    confirmButtonText="لغو تعلیق"
                    isLoading={isUnsuspending}
                    requireReason={true}
                    reasonLabel="دلیل لغو تعلیق"
                    reasonPlaceholder="لطفاً دلیل لغو تعلیق آژانس را توضیح دهید..."
                />

                {/* Edit Modal */}
                {showEditModal && (
                    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
                        <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
                            <form onSubmit={handleEdit}>
                                <div className="mt-3">
                                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                                        ویرایش اطلاعات تکمیلی
                                    </h3>

                                    <div className="mb-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            نوع کسب و کار
                                        </label>
                                        <select
                                            value={editData.business_type}
                                            onChange={(e) =>
                                                setEditData(
                                                    "business_type",
                                                    e.target.value
                                                )
                                            }
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="">
                                                انتخاب کنید
                                            </option>
                                            <option value="travel_agency">
                                                آژانس مسافرتی
                                            </option>
                                            <option value="bus_company">
                                                شرکت اتوبوسرانی
                                            </option>
                                            <option value="transport_company">
                                                شرکت حمل و نقل
                                            </option>
                                        </select>
                                    </div>

                                    <div className="mb-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            شماره ثبت
                                        </label>
                                        <input
                                            type="text"
                                            value={editData.registration_number}
                                            onChange={(e) =>
                                                setEditData(
                                                    "registration_number",
                                                    e.target.value
                                                )
                                            }
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="شماره ثبت شرکت"
                                        />
                                    </div>

                                    <div className="mb-4">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            تاریخ تاسیس
                                        </label>
                                        <input
                                            type="date"
                                            value={editData.establishment_date}
                                            onChange={(e) =>
                                                setEditData(
                                                    "establishment_date",
                                                    e.target.value
                                                )
                                            }
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            max={
                                                new Date()
                                                    .toISOString()
                                                    .split("T")[0]
                                            }
                                        />
                                    </div>

                                    <div className="flex justify-end space-x-2 space-x-reverse">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowEditModal(false)
                                            }
                                            className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
                                        >
                                            انصراف
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={editProcessing}
                                            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                                        >
                                            {editProcessing
                                                ? "در حال ذخیره..."
                                                : "ذخیره"}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>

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

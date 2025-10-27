import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FaFilter, FaSearch, FaCog, FaCheckCircle, FaClock, FaExclamationTriangle, FaBuilding, FaEye, FaEdit, FaTrash, FaEllipsisV } from 'react-icons/fa';
import ModernPagination from '@/Components/ModernPagination';
import { useAlert, AlertContainer } from '@/Components/Alert';

export default function AgenciesIndex({ agencies, filters, statusOptions, kycStatusOptions }) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [kycStatus, setKycStatus] = useState(filters.kyc_status || '');
    const [showFilters, setShowFilters] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null);
    const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0, width: 0 });
    const [dropdownDirection, setDropdownDirection] = useState('bottom');
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [agencyToReject, setAgencyToReject] = useState(null);
    const [isRejecting, setIsRejecting] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [agencyToDelete, setAgencyToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const isFirstRender = useRef(true);
    const buttonRefs = useRef({});

    // Alert system
    const { alerts, showErrorModal, showSuccessModal, hideAlert } = useAlert();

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
    }, [search, status, kycStatus]);

    const applyFilters = () => {
        setIsLoading(true);

        // Only include non-empty filters
        const params = {};
        if (search) params.search = search;
        if (status && status !== '') params.status = status;
        if (kycStatus && kycStatus !== '') params.kyc_status = kycStatus;

        router.get(route('admin.agencies.index'), params, {
            preserveState: true,
            replace: true,
            onFinish: () => setIsLoading(false)
        });
    };

    const calculateDropdownPosition = (buttonElement) => {
        if (!buttonElement) return { x: 0, y: 0, width: 0, direction: 'bottom' };

        const rect = buttonElement.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const dropdownHeight = 100; // Approximate dropdown height
        const dropdownWidth = 192; // 48 * 4 (w-48)

        // Calculate position
        let x = rect.right - dropdownWidth; // Align to right edge
        let y = rect.bottom + 8; // Below the button
        let direction = 'bottom';

        // Check if dropdown goes off the right edge
        if (x < 8) {
            x = rect.left - dropdownWidth + 8; // Align to left edge
        }

        // Check if dropdown goes off the left edge
        if (x < 8) {
            x = 8; // Minimum margin from edge
        }

        // Check if there's enough space below
        const spaceBelow = viewportHeight - rect.bottom;
        const spaceAbove = rect.top;

        // If not enough space below but enough space above, position above
        if (spaceBelow < dropdownHeight && spaceAbove > dropdownHeight) {
            y = rect.top - dropdownHeight - 8;
            direction = 'top';
        }

        return { x, y, width: dropdownWidth, direction };
    };

    const handleDropdownToggle = (agencyId, event) => {
        const newDropdownState = openDropdown === agencyId ? null : agencyId;
        setOpenDropdown(newDropdownState);

        if (newDropdownState) {
            const position = calculateDropdownPosition(event.currentTarget);
            setDropdownPosition(position);
            setDropdownDirection(position.direction);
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

        document.addEventListener('mousedown', handleClickOutside);
        window.addEventListener('scroll', handleScroll, true);
        window.addEventListener('resize', handleResize);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            window.removeEventListener('scroll', handleScroll, true);
            window.removeEventListener('resize', handleResize);
        };
    }, [openDropdown]);

    const handleFilter = () => {
        applyFilters();
    };

    const handleRejectClick = (agency) => {
        setAgencyToReject(agency);
        setShowRejectModal(true);
        setOpenDropdown(null);
    };

    const handleRejectConfirm = () => {
        if (!agencyToReject) return;

        setIsRejecting(true);

        // Use reject method since agencies are not deleted but rejected
        router.post(route('admin.agencies.reject', agencyToReject.id), {
            rejection_reason: 'رد توسط مدیر سیستم'
        }, {
            onSuccess: () => {
                setShowRejectModal(false);
                setAgencyToReject(null);
                setIsRejecting(false);
                showSuccessModal(
                    'آژانس رد شد',
                    `آژانس "${agencyToReject.name}" با موفقیت رد شد.`,
                    { duration: 0 }
                );
            },
            onError: (errors) => {
                console.error('Reject error:', errors);
                setIsRejecting(false);
                setShowRejectModal(false);
                setAgencyToReject(null);

                // Show error message
                const errorMessage = errors.message || 'خطایی در رد آژانس رخ داد.';
                showErrorModal(
                    'خطا در رد آژانس',
                    errorMessage,
                    { duration: 0 }
                );
            },
            onFinish: () => {
                setIsRejecting(false);
            }
        });
    };

    const handleRejectCancel = () => {
        setShowRejectModal(false);
        setAgencyToReject(null);
    };

    const handleDeleteClick = (agency) => {
        setAgencyToDelete(agency);
        setShowDeleteModal(true);
        setOpenDropdown(null);
    };

    const handleDeleteConfirm = () => {
        if (!agencyToDelete) return;

        setIsDeleting(true);

        router.delete(route('admin.agencies.destroy', agencyToDelete.id), {
            onSuccess: () => {
                setShowDeleteModal(false);
                setAgencyToDelete(null);
                setIsDeleting(false);
                showSuccessModal(
                    'آژانس حذف شد',
                    `آژانس "${agencyToDelete.name}" با موفقیت از سیستم حذف شد.`,
                    { duration: 0 }
                );
            },
            onError: (errors) => {
                console.error('Delete error:', errors);
                setIsDeleting(false);
                setShowDeleteModal(false);
                setAgencyToDelete(null);

                // Show error message
                const errorMessage = errors.message || 'خطایی در حذف آژانس رخ داد.';
                showErrorModal(
                    'خطا در حذف آژانس',
                    errorMessage,
                    { duration: 0 }
                );
            },
            onFinish: () => {
                setIsDeleting(false);
            }
        });
    };

    const handleDeleteCancel = () => {
        setShowDeleteModal(false);
        setAgencyToDelete(null);
    };

    const getStatusBadge = (status) => {
        const statusClasses = {
            pending: 'bg-yellow-100 text-yellow-800',
            approved: 'bg-green-100 text-green-800',
            suspended: 'bg-red-100 text-red-800',
            rejected: 'bg-red-100 text-red-800',
        };
        const statusLabels = {
            pending: 'در انتظار تایید',
            approved: 'تایید شده',
            suspended: 'معلق',
            rejected: 'رد شده',
        };
        return (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusClasses[status]}`}>
                {statusLabels[status]}
            </span>
        );
    };

    const getKycStatusBadge = (kycStatus) => {
        const statusClasses = {
            pending: 'bg-yellow-100 text-yellow-800',
            approved: 'bg-green-100 text-green-800',
            rejected: 'bg-red-100 text-red-800',
            under_review: 'bg-blue-100 text-blue-800',
        };
        const statusLabels = {
            pending: 'در انتظار احراز هویت',
            approved: 'احراز هویت تایید شده',
            rejected: 'احراز هویت رد شده',
            under_review: 'در حال بررسی',
        };
        return (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusClasses[kycStatus]}`}>
                {statusLabels[kycStatus]}
            </span>
        );
    };

    return (
        <AdminLayout>
            <Head title="مدیریت آژانس‌ها" />

            <div className="min-h-screen bg-gray-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                    {/* Header */}
                    <div className="mb-6 sm:mb-8">
                        <div className="flex items-center justify-between bg-white rounded-2xl shadow-lg border border-gray-200">
                            <div className="px-8 py-6">
                                <div>
                                    <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">مدیریت آژانس‌ها</h1>
                                    <p className="mt-1 sm:mt-2 text-sm sm:text-base text-gray-600">مدیریت و نظارت بر آژانس‌های مسافربری</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Filter Toggle Button */}
                    {!showFilters && (
                        <div className="mb-6 w-full">
                            <button
                                onClick={() => setShowFilters(true)}
                                className="inline-flex w-full items-center px-6 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl hover:from-blue-100 hover:to-indigo-100 hover:border-blue-300 transition-all duration-300 shadow-sm hover:shadow-md"
                            >
                                <div className="p-2 bg-blue-100 rounded-lg ml-3">
                                    <FaFilter className="h-5 w-5 text-blue-600" />
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-semibold text-gray-900">فیلترها</div>
                                </div>
                            </button>
                        </div>
                    )}

                    {/* Advanced Filters */}
                    <div className={`transition-all duration-700 ease-in-out overflow-hidden ${
                        showFilters
                            ? 'max-h-screen opacity-100 mb-6 transform scale-100'
                            : 'max-h-0 opacity-0 mb-0 transform scale-95'
                    }`}>
                        <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-2xl border border-gray-200 shadow-lg overflow-hidden transform transition-all duration-500">
                            {/* Filter Header */}
                            <div className="bg-white px-6 py-4 border-b border-gray-100">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-3 space-x-reverse">
                                        <div className="p-2 bg-blue-100 rounded-lg">
                                            <FaFilter className="h-5 w-5 text-blue-600" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-semibold text-gray-900">فیلترهای پیشرفته</h3>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => setShowFilters(!showFilters)}
                                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                        title={showFilters ? 'بستن فیلترها' : 'باز کردن فیلترها'}
                                    >
                                        <FaCog className={`h-4 w-4 transition-transform duration-300 ${showFilters ? 'rotate-45' : 'rotate-0'}`} />
                                    </button>
                                </div>
                            </div>

                            {/* Filter Content */}
                            <div className={`p-6 transition-all duration-500 delay-200 ${
                                showFilters
                                    ? 'opacity-100 transform translate-y-0 scale-100'
                                    : 'opacity-0 transform -translate-y-8 scale-95'
                            }`}>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    {/* Search Field */}
                                    <div className={`space-y-2 transition-all duration-500 delay-300 ${
                                        showFilters
                                            ? 'opacity-100 transform translate-y-0'
                                            : 'opacity-0 transform translate-y-4'
                                    }`}>
                                        <div className="relative group">
                                            <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                                                <FaSearch className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                                            </div>
                                            <input
                                                type="text"
                                                value={search}
                                                onChange={(e) => setSearch(e.target.value)}
                                                placeholder="نام، ایمیل یا شماره مجوز..."
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400"
                                            />
                                        </div>
                                    </div>

                                    {/* Status Filter */}
                                    <div className={`space-y-2 transition-all duration-500 delay-400 ${
                                        showFilters
                                            ? 'opacity-100 transform translate-y-0'
                                            : 'opacity-0 transform translate-y-4'
                                    }`}>
                                        <div className="relative">
                                            <select
                                                value={status}
                                                onChange={(e) => setStatus(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer custom-select"
                                                style={{
                                                    appearance: 'none',
                                                    WebkitAppearance: 'none',
                                                    MozAppearance: 'none',
                                                    backgroundImage: 'none',
                                                    background: 'white'
                                                }}
                                            >
                                                <option value="">همه وضعیت‌ها</option>
                                                {statusOptions.map((option) => (
                                                    <option key={option.value} value={option.value}>
                                                        {option.label}
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaCog className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* KYC Status Filter */}
                                    <div className={`space-y-2 transition-all duration-500 delay-500 ${
                                        showFilters
                                            ? 'opacity-100 transform translate-y-0'
                                            : 'opacity-0 transform translate-y-4'
                                    }`}>
                                        <div className="relative">
                                            <select
                                                value={kycStatus}
                                                onChange={(e) => setKycStatus(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer custom-select"
                                                style={{
                                                    appearance: 'none',
                                                    WebkitAppearance: 'none',
                                                    MozAppearance: 'none',
                                                    backgroundImage: 'none',
                                                    background: 'white'
                                                }}
                                            >
                                                <option value="">همه وضعیت‌های KYC</option>
                                                {kycStatusOptions.map((option) => (
                                                    <option key={option.value} value={option.value}>
                                                        {option.label}
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaCheckCircle className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Filter Actions */}
                                <div className={`flex items-center justify-between mt-6 pt-6 border-t border-gray-200 transition-all duration-500 delay-600 ${
                                    showFilters
                                        ? 'opacity-100 transform translate-y-0'
                                        : 'opacity-0 transform translate-y-4'
                                }`}>
                                    <div className="flex items-center space-x-4 space-x-reverse">
                                        <button
                                            onClick={() => {
                                                setSearch('');
                                                setStatus('');
                                                setKycStatus('');
                                            }}
                                            className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200"
                                        >
                                            <FaCog className="w-4 h-4 ml-2 rotate-180" />
                                            پاک کردن همه
                                        </button>
                                    </div>

                                    <div className="flex items-center space-x-4 space-x-reverse">
                                        <div className="flex items-center space-x-2 space-x-reverse">
                                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                                            <span className="text-sm font-medium text-gray-700">
                                                {agencies.total || 0} نتیجه یافت شد
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Agencies Table */}
                    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 relative overflow-hidden">
                        {isLoading && (
                            <div className="absolute inset-0 bg-white bg-opacity-90 flex items-center justify-center z-20 backdrop-blur-sm">
                                <div className="flex flex-col items-center space-y-4">
                                    <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
                                    <p className="text-sm font-medium text-gray-600">در حال بارگذاری...</p>
                                </div>
                            </div>
                        )}

                        {/* Desktop Table View */}
                        <div className="hidden lg:block">
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                                        <tr>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <FaBuilding className="w-4 h-4 text-gray-500" />
                                                    <span>آژانس</span>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    {/* <FaCog className="w-4 h-4 text-gray-500" /> */}
                                                    <span>تماس</span>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <FaCheckCircle className="w-4 h-4 text-gray-500" />
                                                    <span>وضعیت</span>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <FaClock className="w-4 h-4 text-gray-500" />
                                                    <span>احراز هویت</span>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <span>تاریخ ثبت</span>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <FaCog className="w-4 h-4 text-gray-500" />
                                                    <span>عملیات</span>
                                                </div>
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-100">
                                        {agencies?.data && agencies.data.length > 0 ? (
                                            agencies.data.map((agency, index) => (
                                                <tr key={agency.id} className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        <div className="flex items-center space-x-4 space-x-reverse">
                                                            <div className="flex-shrink-0">
                                                                {agency.kyc_status === 'approved' && agency.agency_logo_path ? (
                                                                    <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-green-200 shadow-sm">
                                                                        <img
                                                                            src={agency.agency_logo_path.startsWith('/storage/') ? agency.agency_logo_path : `/storage/${agency.agency_logo_path}`}
                                                                            alt="لوگوی آژانس"
                                                                            className="w-full h-full object-cover"
                                                                            onError={(e) => {
                                                                                e.target.style.display = 'none';
                                                                                e.target.parentNode.innerHTML = '<div class="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center"><svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-6a1 1 0 00-1-1H9a1 1 0 00-1 1v6a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clip-rule="evenodd"></path></svg></div>';
                                                                            }}
                                                                        />
                                                                    </div>
                                                                ) : (
                                                                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                                                                        <FaBuilding className="w-6 h-6 text-white" />
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="text-base font-semibold text-gray-900 truncate">
                                                                {agency.name}
                                                                </div>
                                                                <div className="text-sm text-gray-600 mt-1">
                                                                    مجوز: {agency.license_number}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        <div className="space-y-1">
                                                            <div className="text-sm font-medium text-gray-900 truncate">
                                                                {agency.email}
                                                            </div>
                                                            <div className="text-sm text-gray-600">
                                                                {agency.phone}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        {getStatusBadge(agency.status)}
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        {getKycStatusBadge(agency.kyc_status)}
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        <div className="text-sm text-gray-600">
                                                        {new Date(agency.created_at).toLocaleDateString('fa-IR')}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5">
                                                        <div className="flex items-center space-x-3 space-x-reverse">
                                                            <Link
                                                                href={route('admin.agencies.show', agency.id)}
                                                                className="inline-flex items-center px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all duration-200 hover:scale-105"
                                                                title="مشاهده"
                                                            >
                                                                <FaEye className="w-4 h-4 ml-2" />
                                                                مشاهده
                                                            </Link>

                                                            <div className="relative">
                                                                <button
                                                                    ref={(el) => buttonRefs.current[agency.id] = el}
                                                                    onClick={(e) => handleDropdownToggle(agency.id, e)}
                                                                    className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition-all duration-200 hover:scale-105"
                                                                    title="عملیات بیشتر"
                                                                >
                                                                    <FaEllipsisV className="w-4 h-4" />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="6" className="px-6 py-16 text-center">
                                                    <div className="flex flex-col items-center space-y-4">
                                                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                                                            <FaBuilding className="w-8 h-8 text-gray-400" />
                                                        </div>
                                                        <div className="text-center">
                                                            <p className="text-lg font-semibold text-gray-900">هیچ آژانسی یافت نشد</p>
                                                            <p className="text-sm text-gray-600 mt-2">لطفاً فیلترهای جستجو را تغییر دهید</p>
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Tablet Table View */}
                        <div className="hidden md:block lg:hidden">
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                                        <tr>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                آژانس
                                            </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                وضعیت
                                            </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                KYC
                                            </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                عملیات
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-100">
                                        {agencies?.data && agencies.data.length > 0 ? (
                                            agencies.data.map((agency, index) => (
                                                <tr key={agency.id} className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                                                    <td className="px-4 py-4">
                                                        <div className="flex items-center space-x-3 space-x-reverse">
                                                            <div className="flex-shrink-0">
                                                                {agency.kyc_status === 'approved' && agency.agency_logo_path ? (
                                                                    <div className="w-10 h-10 rounded-lg overflow-hidden border-2 border-green-200 shadow-sm">
                                                                        <img
                                                                            src={agency.agency_logo_path.startsWith('/storage/') ? agency.agency_logo_path : `/storage/${agency.agency_logo_path}`}
                                                                            alt="لوگوی آژانس"
                                                                            className="w-full h-full object-cover"
                                                                            onError={(e) => {
                                                                                e.target.style.display = 'none';
                                                                                e.target.parentNode.innerHTML = '<div class="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center"><svg class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-6a1 1 0 00-1-1H9a1 1 0 00-1 1v6a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clip-rule="evenodd"></path></svg></div>';
                                                                            }}
                                                                        />
                                                                    </div>
                                                                ) : (
                                                                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                                                                        <FaBuilding className="w-5 h-5 text-white" />
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="text-sm font-semibold text-gray-900 truncate">
                                                                    {agency.name}
                                                                </div>
                                                                <div className="text-xs text-gray-600 mt-1">
                                                                    {agency.email}
                                                                </div>
                                                                <div className="text-xs text-gray-500">
                                                                    {agency.phone}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        {getStatusBadge(agency.status)}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        {getKycStatusBadge(agency.kyc_status)}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <Link
                                                                href={route('admin.agencies.show', agency.id)}
                                                                className="text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-all duration-200"
                                                                title="مشاهده"
                                                            >
                                                                <FaEye className="w-4 h-4" />
                                                            </Link>
                                                            <button
                                                                ref={(el) => buttonRefs.current[agency.id] = el}
                                                                onClick={(e) => handleDropdownToggle(agency.id, e)}
                                                                className="text-gray-600 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-50 transition-all duration-200"
                                                                title="عملیات بیشتر"
                                                            >
                                                                <FaEllipsisV className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="4" className="px-4 py-12 text-center">
                                                    <div className="flex flex-col items-center space-y-3">
                                                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                                                            <FaBuilding className="w-6 h-6 text-gray-400" />
                                                        </div>
                                                        <div className="text-center">
                                                            <p className="text-base font-semibold text-gray-900">هیچ آژانسی یافت نشد</p>
                                                            <p className="text-sm text-gray-600 mt-1">لطفاً فیلترهای جستجو را تغییر دهید</p>
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Mobile Card View */}
                        <div className="block md:hidden">
                            <div className="p-4 space-y-4">
                                {agencies?.data && agencies.data.length > 0 ? (
                                    agencies.data.map((agency) => (
                                        <div key={agency.id} className="bg-gradient-to-r from-white to-gray-50 rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition-all duration-200">
                                            <div className="flex items-start justify-between mb-3">
                                                <div className="flex items-center space-x-3 space-x-reverse">
                                                    {agency.kyc_status === 'approved' && agency.agency_logo_path ? (
                                                        <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-green-200 shadow-sm flex-shrink-0">
                                                            <img
                                                                src={agency.agency_logo_path.startsWith('/storage/') ? agency.agency_logo_path : `/storage/${agency.agency_logo_path}`}
                                                                alt="لوگوی آژانس"
                                                                className="w-full h-full object-cover"
                                                                onError={(e) => {
                                                                    e.target.style.display = 'none';
                                                                    e.target.parentNode.innerHTML = '<div class="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center"><svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-6a1 1 0 00-1-1H9a1 1 0 00-1 1v6a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clip-rule="evenodd"></path></svg></div>';
                                                                }}
                                                            />
                                                        </div>
                                                    ) : (
                                                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0">
                                                            <FaBuilding className="w-6 h-6 text-white" />
                                                        </div>
                                                    )}
                                                    <div className="flex-1 min-w-0">
                                                        <h3 className="text-base font-semibold text-gray-900 truncate">
                                                            {agency.name}
                                                        </h3>
                                                        <p className="text-sm text-gray-600 mt-1">
                                                            مجوز: {agency.license_number}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <Link
                                                        href={route('admin.agencies.show', agency.id)}
                                                        className="text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-all duration-200"
                                                        title="مشاهده"
                                                    >
                                                        <FaEye className="w-4 h-4" />
                                                    </Link>
                                                    <button
                                                        ref={(el) => buttonRefs.current[agency.id] = el}
                                                        onClick={(e) => handleDropdownToggle(agency.id, e)}
                                                        className="text-gray-600 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-50 transition-all duration-200"
                                                        title="عملیات بیشتر"
                                                    >
                                                        <FaEllipsisV className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">ایمیل:</span>
                                                    <span className="text-sm text-gray-600 truncate max-w-[200px]">{agency.email}</span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">تلفن:</span>
                                                    <span className="text-sm text-gray-600">{agency.phone}</span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">وضعیت:</span>
                                                    {getStatusBadge(agency.status)}
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">احراز هویت:</span>
                                                    {getKycStatusBadge(agency.kyc_status)}
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">تاریخ ثبت:</span>
                                                    <span className="text-sm text-gray-600">
                                                        {new Date(agency.created_at).toLocaleDateString('fa-IR')}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-12">
                                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <FaBuilding className="w-8 h-8 text-gray-400" />
                                        </div>
                                        <p className="text-lg font-semibold text-gray-900">هیچ آژانسی یافت نشد</p>
                                        <p className="text-sm text-gray-600 mt-2">لطفاً فیلترهای جستجو را تغییر دهید</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Modern Pagination */}
                        <ModernPagination
                            links={agencies?.links}
                            meta={agencies}
                            onPageChange={() => setIsLoading(true)}
                        />
                    </div>
                </div>

                {/* Portal Dropdown */}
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
                            <Link
                                href={`/admin/agencies/${openDropdown}`}
                                className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                                onClick={() => setOpenDropdown(null)}
                            >
                                <FaEdit className="w-4 h-4 ml-3" />
                                ویرایش
                            </Link>
                            <button
                                onClick={() => {
                                    const agency = agencies.data.find(a => a.id === openDropdown);
                                    if (agency) {
                                        handleRejectClick(agency);
                                    }
                                }}
                                className="flex items-center w-full px-4 py-2 text-sm text-orange-600 hover:bg-orange-50 transition-colors"
                            >
                                <FaExclamationTriangle className="w-4 h-4 ml-3" />
                                رد آژانس
                            </button>
                            <button
                                onClick={() => {
                                    const agency = agencies.data.find(a => a.id === openDropdown);
                                    if (agency) {
                                        handleDeleteClick(agency);
                                    }
                                }}
                                className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                            >
                                <FaTrash className="w-4 h-4 ml-3" />
                                حذف
                            </button>
                        </div>
                    </div>,
                    document.body
                )}

                {/* Reject Confirmation Modal */}
                {showRejectModal && createPortal(
                    <div dir="rtl" className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[10000] p-4">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 transform transition-all duration-300 scale-100">
                            <div className="p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="flex-shrink-0">
                                        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                                            <FaExclamationTriangle className="w-6 h-6 text-red-600" />
                                        </div>
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-lg font-semibold text-gray-900">تأیید رد آژانس</h3>
                                        <p className="text-sm text-gray-600 mt-1">
                                            آیا از رد آژانس "{agencyToReject?.name}" اطمینان دارید؟
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center justify-end space-x-3 space-x-reverse">
                                    <button
                                        onClick={handleRejectCancel}
                                        disabled={isRejecting}
                                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        انصراف
                                    </button>
                                    <button
                                        onClick={handleRejectConfirm}
                                        disabled={isRejecting}
                                        dir='rtl'
                                        className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 space-x-reverse"
                                    >
                                        {isRejecting ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                                <span>در حال رد...</span>
                                            </>
                                        ) : (
                                            <>
                                                <FaExclamationTriangle className="w-4 h-4" />
                                                <span>رد آژانس</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}

                {/* Delete Confirmation Modal */}
                {showDeleteModal && createPortal(
                    <div dir="rtl" className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[10000] p-4">
                        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 transform transition-all duration-300 scale-100">
                            <div className="p-6">
                                <div className="flex items-center gap-2 mb-4">
                                    <div className="flex-shrink-0">
                                        <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                                            <FaTrash className="w-6 h-6 text-red-600" />
                                        </div>
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-lg font-semibold text-gray-900">تأیید حذف  آژانس</h3>
                                        <p className="text-sm text-gray-600 mt-1">
                                            آیا از حذف آژانس "{agencyToDelete?.name}" اطمینان دارید؟
                                        </p>
                                    </div>
                                </div>


                                <div className="flex items-center justify-end space-x-3 space-x-reverse">
                                    <button
                                        onClick={handleDeleteCancel}
                                        disabled={isDeleting}
                                        className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        انصراف
                                    </button>
                                    <button
                                        onClick={handleDeleteConfirm}
                                        disabled={isDeleting}
                                        className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 space-x-reverse"
                                    >
                                        {isDeleting ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                                <span>در حال حذف...</span>
                                            </>
                                        ) : (
                                            <>
                                                <FaTrash className="w-4 h-4" />
                                                <span>حذف</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
            </div>

            {/* Alert Container */}
            <AlertContainer
                alerts={alerts}
                onClose={hideAlert}
            />
        </AdminLayout>
    );
}

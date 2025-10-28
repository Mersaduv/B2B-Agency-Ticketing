import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FaTruck, FaCheckCircle, FaTimesCircle, FaExclamationTriangle, FaClock, FaSearch, FaFilter, FaEye, FaEdit, FaCog, FaTrash, FaEllipsisV, FaBuilding, FaUsers } from 'react-icons/fa';
import ModernPagination from '@/Components/ModernPagination';
import { useAlert, AlertContainer } from '@/Components/Alert';
import { Bus, PlusCircle } from 'lucide-react';

export default function TransportCompaniesIndex({ companies, stats, filters }) {
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [verificationFilter, setVerificationFilter] = useState(filters.verification_status || 'all');
    const [showFilters, setShowFilters] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null);
    const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0, width: 0 });
    const [dropdownDirection, setDropdownDirection] = useState('bottom');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [companyToDelete, setCompanyToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [localCompanies, setLocalCompanies] = useState(companies.data || []);
    const isFirstRender = useRef(true);
    const buttonRefs = useRef({});

    // Alert system
    const { alerts, showErrorModal, showSuccessModal, hideAlert } = useAlert();

    // Update local companies when companies prop changes
    useEffect(() => {
        setLocalCompanies(companies.data || []);
    }, [companies.data]);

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
    }, [searchTerm, statusFilter, verificationFilter]);

    const applyFilters = () => {
        setIsLoading(true);

        // Only include non-empty filters
        const params = {};
        if (searchTerm) params.search = searchTerm;
        if (statusFilter && statusFilter !== 'all') params.status = statusFilter;
        if (verificationFilter && verificationFilter !== 'all') params.verification_status = verificationFilter;

        router.get(route('admin.transport-companies.index'), params, {
            preserveState: true,
            preserveScroll: true,
            onFinish: () => setIsLoading(false)
        });
    };

    // Handle dropdown positioning
    const calculateDropdownPosition = (buttonElement) => {
        if (!buttonElement) return { x: 0, y: 0, width: 192, direction: 'bottom' };

        const rect = buttonElement.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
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

    const handleDropdownToggle = (companyId, event) => {
        const newDropdownState = openDropdown === companyId ? null : companyId;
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

    const handleDeleteClick = (company) => {
        setCompanyToDelete(company);
        setShowDeleteModal(true);
        setOpenDropdown(null);
    };

    const handleDeleteConfirm = () => {
        if (!companyToDelete) return;

        setIsDeleting(true);

        // TODO: Implement actual delete functionality when route is available
        setTimeout(() => {
            // Remove company from local state
            setLocalCompanies(prevCompanies =>
                prevCompanies.filter(company => company.id !== companyToDelete.id)
            );

            setShowDeleteModal(false);
            setCompanyToDelete(null);
            setIsDeleting(false);
            showSuccessModal(
                'شرکت حذف شد',
                `شرکت "${companyToDelete.name}" با موفقیت از سیستم حذف شد.`,
                { duration: 0 }
            );
        }, 1000);
    };

    const handleDeleteCancel = () => {
        setShowDeleteModal(false);
        setCompanyToDelete(null);
    };

    const getStatusBadge = (isActive) => {
        if (isActive) {
            return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    <FaCheckCircle className="w-3 h-3 ml-1" />
                فعال
            </span>
            );
        } else {
            return (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                    <FaTimesCircle className="w-3 h-3 ml-1" />
                غیرفعال
            </span>
        );
        }
    };

    const getVerificationBadge = (status) => {
        switch (status) {
            case 'verified':
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <FaCheckCircle className="w-3 h-3 ml-1" />
                        تایید شده
                    </span>
                );
            case 'pending':
                return (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        <FaClock className="w-3 h-3 ml-1" />
                    در انتظار
                </span>
                );
            case 'rejected':
                return (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                        <FaTimesCircle className="w-3 h-3 ml-1" />
                    رد شده
                </span>
                );
            default:
                return (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                        <FaExclamationTriangle className="w-3 h-3 ml-1" />
                        نامشخص
                </span>
                );
        }
    };

    return (
        <AdminLayout>
            <Head title="مدیریت شرکت‌های حمل‌ونقل" />

            <div className="py-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex justify-between items-center bg-white px-8 py-6 rounded-2xl shadow-lg border border-gray-200">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">مدیریت شرکت‌های حمل‌ونقل</h1>
                                <p className="mt-2 text-gray-600">
                                    مدیریت و نظارت بر شرکت‌های حمل‌ونقل و احراز هویت آن‌ها
                                </p>
                            </div>
                            <div className="flex items-center space-x-4 space-x-reverse">
                                <button
                                    onClick={() => {
                                        // TODO: Implement create company functionality
                                        alert('قابلیت افزودن شرکت جدید در حال توسعه است');
                                    }}
                                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors duration-200"
                                >
                                    <PlusCircle className="w-4 h-4 ml-2" />
                                    افزودن شرکت جدید
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="flex-shrink-0">
                                    <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                        <Bus className="w-4 h-4 text-blue-600" />
                                    </div>
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-500">کل شرکت‌ها</p>
                                    <p className="text-2xl font-semibold text-gray-900">{stats.total}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="flex-shrink-0">
                                    <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                                        <FaCheckCircle className="w-4 h-4 text-green-600" />
                                    </div>
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-500">فعال</p>
                                    <p className="text-2xl font-semibold text-gray-900">{stats.active}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="flex-shrink-0">
                                    <div className="w-8 h-8 bg-yellow-100 rounded-lg flex items-center justify-center">
                                        <FaClock className="w-4 h-4 text-yellow-600" />
                                    </div>
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-500">در انتظار تایید</p>
                                    <p className="text-2xl font-semibold text-gray-900">{stats.verification_pending}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="flex-shrink-0">
                                    <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                                        <FaUsers className="w-4 h-4 text-purple-600" />
                                    </div>
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-500">کل کاربران</p>
                                    <p className="text-2xl font-semibold text-gray-900">{stats.total_users}</p>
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
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <FaSearch className="w-4 h-4 text-blue-600" />
                                                <span>جستجو</span>
                                            </div>
                                        </label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                placeholder="جستجو در نام شرکت، ایمیل یا شماره مجوز..."
                                                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                                            />
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaSearch className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <FaCheckCircle className="w-4 h-4 text-green-600" />
                                                <span>وضعیت</span>
                                            </div>
                                        </label>
                                            <select
                                                value={statusFilter}
                                                onChange={(e) => setStatusFilter(e.target.value)}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 appearance-none"
                                            style={{
                                                appearance: 'none',
                                                WebkitAppearance: 'none',
                                                MozAppearance: 'none',
                                                backgroundImage: 'none',
                                                background: 'white'
                                            }}
                                            >
                                            <option value="all">همه</option>
                                                <option value="active">فعال</option>
                                                <option value="inactive">غیرفعال</option>
                                            </select>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <FaExclamationTriangle className="w-4 h-4 text-yellow-600" />
                                                <span>احراز هویت</span>
                                            </div>
                                        </label>
                                            <select
                                                value={verificationFilter}
                                                onChange={(e) => setVerificationFilter(e.target.value)}
                                            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 appearance-none"
                                            style={{
                                                appearance: 'none',
                                                WebkitAppearance: 'none',
                                                MozAppearance: 'none',
                                                backgroundImage: 'none',
                                                background: 'white'
                                            }}
                                            >
                                            <option value="all">همه</option>
                                            <option value="verified">تایید شده</option>
                                                <option value="pending">در انتظار</option>
                                                <option value="rejected">رد شده</option>
                                            </select>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Companies Table */}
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
                                                    <Bus className="w-4 h-4 text-gray-500" />
                                                    <span>شرکت</span>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <FaCog className="w-4 h-4 text-gray-500" />
                                                    <span>تماس</span>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <FaCheckCircle className="w-4 h-4 text-gray-500" />
                                                    <span>شماره مجوز</span>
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
                                                    <FaExclamationTriangle className="w-4 h-4 text-gray-500" />
                                                    <span>احراز هویت</span>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <FaUsers className="w-4 h-4 text-gray-500" />
                                                    <span>کاربران</span>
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
                                        {localCompanies && localCompanies.length > 0 ? (
                                            localCompanies.map((company, index) => (
                                                <tr key={company.id} className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        <div className="flex items-center space-x-4 space-x-reverse">
                                                            <div className="flex-shrink-0">
                                                                {company.verification_status === 'approved' && company.company_logo_path ? (
                                                                    <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-green-200 shadow-sm">
                                                                        <img
                                                                            src={company.company_logo_path.startsWith('/storage/') ? company.company_logo_path : `/storage/${company.company_logo_path}`}
                                                                            alt="لوگوی شرکت"
                                                                            className="w-full h-full object-cover"
                                                                            onError={(e) => {
                                                                                e.target.style.display = 'none';
                                                                                e.target.parentNode.innerHTML = '<div class="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center"><svg class="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-6a1 1 0 00-1-1H9a1 1 0 00-1 1v6a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clip-rule="evenodd"></path></svg></div>';
                                                                            }}
                                                                        />
                                                                    </div>
                                                                ) : (
                                                                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                                                                        <Bus className="w-6 h-6 text-white" />
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="text-base font-semibold text-gray-900 truncate">
                                                                    {company.name}
                                                                </div>
                                                                <div className="text-sm text-gray-600 mt-1">
                                                                    {company.address}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        <div className="space-y-1">
                                                            <div className="text-sm font-medium text-gray-900">
                                                                {company.email}
                                                            </div>
                                                            <div className="text-sm text-gray-600">
                                                                {company.phone}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        <div className="text-sm text-gray-600">
                                                            {company.license_number}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        {getStatusBadge(company.is_active)}
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        {getVerificationBadge(company.verification_status)}
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        <div className="text-sm text-gray-600">
                                                            {company.users_count} کاربر
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5">
                                                        <div className="flex items-center space-x-3 space-x-reverse">
                                                            <Link
                                                                href={route('admin.transport-companies.show', company.id)}
                                                                className="inline-flex items-center px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all duration-200 hover:scale-105"
                                                                title="مشاهده"
                                                            >
                                                                <FaEye className="w-4 h-4 ml-2" />
                                                                مشاهده
                                                            </Link>

                                                            <div className="relative">
                                                                <button
                                                                    ref={(el) => buttonRefs.current[company.id] = el}
                                                                    onClick={(e) => handleDropdownToggle(company.id, e)}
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
                                                <td colSpan="7" className="px-6 py-16 text-center">
                                                    <div className="flex flex-col items-center space-y-4">
                                                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                                                            <Bus className="w-8 h-8 text-gray-400" />
                                                        </div>
                                                        <div className="text-center">
                                                            <p className="text-lg font-semibold text-gray-900">هیچ شرکتی یافت نشد</p>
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
                                        شرکت
                                    </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                        وضعیت
                                    </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                        احراز هویت
                                    </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                        عملیات
                                    </th>
                                </tr>
                            </thead>
                                    <tbody className="bg-white divide-y divide-gray-100">
                                        {localCompanies && localCompanies.length > 0 ? (
                                            localCompanies.map((company, index) => (
                                                <tr key={company.id} className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                                                    <td className="px-4 py-4">
                                                        <div className="flex items-center space-x-3 space-x-reverse">
                                                            <div className="flex-shrink-0">
                                                                {company.verification_status === 'approved' && company.company_logo_path ? (
                                                                    <div className="w-10 h-10 rounded-lg overflow-hidden border-2 border-green-200 shadow-sm">
                                                                        <img
                                                                            src={company.company_logo_path.startsWith('/storage/') ? company.company_logo_path : `/storage/${company.company_logo_path}`}
                                                                            alt="لوگوی شرکت"
                                                                            className="w-full h-full object-cover"
                                                                            onError={(e) => {
                                                                                e.target.style.display = 'none';
                                                                                e.target.parentNode.innerHTML = '<div class="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center"><svg class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-6a1 1 0 00-1-1H9a1 1 0 00-1 1v6a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clip-rule="evenodd"></path></svg></div>';
                                                                            }}
                                                                        />
                                                                    </div>
                                                                ) : (
                                                                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                                                                        <Bus className="w-5 h-5 text-white" />
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="text-sm font-semibold text-gray-900 truncate">
                                                                    {company.name}
                                                                </div>
                                                                <div className="text-xs text-gray-600 mt-1">
                                                                    {company.email}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        {getStatusBadge(company.is_active)}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        {getVerificationBadge(company.verification_status)}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <Link
                                                                href={route('admin.transport-companies.show', company.id)}
                                                                className="text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-all duration-200"
                                                                title="مشاهده"
                                                            >
                                                                <FaEye className="w-4 h-4" />
                                                            </Link>
                                                            <button
                                                                ref={(el) => buttonRefs.current[company.id] = el}
                                                                onClick={(e) => handleDropdownToggle(company.id, e)}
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
                                                            <Bus className="w-6 h-6 text-gray-400" />
                                                        </div>
                                                        <div className="text-center">
                                                            <p className="text-base font-semibold text-gray-900">هیچ شرکتی یافت نشد</p>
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
                                {localCompanies && localCompanies.length > 0 ? (
                                    localCompanies.map((company) => (
                                        <div key={company.id} className="bg-gradient-to-r from-white to-gray-50 rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition-all duration-200">
                                            <div className="flex items-start justify-between mb-3">
                                                <div className="flex items-center space-x-3 space-x-reverse">
                                                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0">
                                                        <Bus className="w-6 h-6 text-white" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <h3 className="text-base font-semibold text-gray-900 truncate">
                                                            {company.name}
                                                        </h3>
                                                        <p className="text-sm text-gray-600 mt-1">
                                                            {company.email}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <Link
                                                        href={route('admin.transport-companies.show', company.id)}
                                                        className="text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-all duration-200"
                                                        title="مشاهده"
                                                    >
                                                        <FaEye className="w-4 h-4" />
                                                    </Link>
                                                        <button
                                                        ref={(el) => buttonRefs.current[company.id] = el}
                                                        onClick={(e) => handleDropdownToggle(company.id, e)}
                                                        className="text-gray-600 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-50 transition-all duration-200"
                                                            title="عملیات بیشتر"
                                                        >
                                                            <FaEllipsisV className="w-4 h-4" />
                                                                    </button>
                                                                </div>
                                                            </div>

                                            <div className="space-y-3">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">آدرس:</span>
                                                    <span className="text-sm text-gray-600">
                                                        {company.address}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">تلفن:</span>
                                                    <span className="text-sm text-gray-600">
                                                        {company.phone}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">شماره مجوز:</span>
                                                    <span className="text-sm text-gray-600">
                                                        {company.license_number}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">وضعیت:</span>
                                                    {getStatusBadge(company.is_active)}
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">احراز هویت:</span>
                                                    {getVerificationBadge(company.verification_status)}
                                                    </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">کاربران:</span>
                                                    <span className="text-sm text-gray-600">
                                                        {company.users_count} کاربر
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-12">
                                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <Bus className="w-8 h-8 text-gray-400" />
                                        </div>
                                        <p className="text-lg font-semibold text-gray-900">هیچ شرکتی یافت نشد</p>
                                        <p className="text-sm text-gray-600 mt-2">لطفاً فیلترهای جستجو را تغییر دهید</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Modern Pagination */}
                        <ModernPagination
                            links={companies?.links}
                            meta={companies}
                            onPageChange={() => setIsLoading(true)}
                        />
                    </div>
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
                        <button
                            onClick={() => {
                                // TODO: Implement edit company functionality
                                alert('قابلیت ویرایش شرکت در حال توسعه است');
                                setOpenDropdown(null);
                            }}
                            className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                        >
                            <FaEdit className="w-4 h-4 ml-3" />
                            ویرایش
                        </button>
                        <button
                            onClick={() => {
                                const company = companies?.data?.find(c => c.id === openDropdown);
                                if (company) {
                                    handleDeleteClick(company);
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
                                    <h3 className="text-lg font-semibold text-gray-900">تأیید حذف شرکت</h3>
                                    <p className="text-sm text-gray-600 mt-1">
                                        آیا از حذف شرکت "{companyToDelete?.name}" اطمینان دارید؟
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

            {/* Alert Container */}
            <AlertContainer
                alerts={alerts}
                onClose={hideAlert}
            />
        </AdminLayout>
    );
}

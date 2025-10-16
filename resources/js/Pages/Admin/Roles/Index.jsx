import { Head, Link, useForm, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FaPlus, FaEdit, FaTrash, FaEye, FaSearch, FaFilter, FaCopy, FaToggleOn, FaToggleOff, FaEllipsisV, FaShieldAlt, FaBuilding, FaCog, FaSort, FaSortUp, FaSortDown, FaCheckCircle, FaExclamationTriangle, FaClock, FaUsers } from 'react-icons/fa';
import ModernPagination from '@/Components/ModernPagination';
import ReusableModal from '@/Components/ReusableModal';
import { useAlert, AlertContainer } from '@/Components/Alert';

export default function RolesIndex({ roles, stats }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [scopeFilter, setScopeFilter] = useState('all');
    const [systemRoleFilter, setSystemRoleFilter] = useState('all');
    const [sortBy, setSortBy] = useState('created_at');
    const [sortOrder, setSortOrder] = useState('desc');
    const [showFilters, setShowFilters] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null);
    const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0, width: 0 });
    const [dropdownDirection, setDropdownDirection] = useState('bottom');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [roleToDelete, setRoleToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [showRoleModal, setShowRoleModal] = useState(false);
    const [selectedRole, setSelectedRole] = useState(null);
    const isFirstRender = useRef(true);
    const buttonRefs = useRef({});

    const { delete: destroy, post } = useForm();

    // Alert system
    const { alerts, showErrorModal, showSuccessModal, hideAlert } = useAlert();

    // Apply filters function
    const applyFilters = () => {
        setIsLoading(true);
        const params = new URLSearchParams();

        if (searchTerm) params.set('search', searchTerm);
        if (statusFilter !== 'all') params.set('status', statusFilter);
        if (scopeFilter !== 'all') params.set('scope', scopeFilter);
        if (systemRoleFilter !== 'all') params.set('system_role', systemRoleFilter);
        if (sortBy) params.set('sort_by', sortBy);
        if (sortOrder) params.set('sort_order', sortOrder);

        // Reset to first page when applying filters (only if there are filters)
        if (params.toString()) {
            params.set('page', '1');
        }

        router.get('/admin/roles', Object.fromEntries(params), {
            preserveState: true,
            replace: true,
            onFinish: () => setIsLoading(false)
        });
    };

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
    }, [searchTerm, statusFilter, scopeFilter, systemRoleFilter, sortBy, sortOrder]);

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

    const handleDropdownToggle = (roleId, event) => {
        const newDropdownState = openDropdown === roleId ? null : roleId;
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

    // Set loading state when component mounts or data changes
    useEffect(() => {
        if (!roles || !roles.data) {
            setIsLoading(true);
        } else {
            setIsLoading(false);
        }
    }, [roles]);

    // Use server-side filtered roles
    const filteredRoles = roles.data || [];

    const handleSort = (field) => {
        setIsLoading(true);
        if (sortBy === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortBy(field);
            setSortOrder('asc');
        }
    };

    const getSortIcon = (field) => {
        if (sortBy !== field) return <FaSort className="w-3 h-3 text-gray-400" />;
        return sortOrder === 'asc' ? <FaSortUp className="w-3 h-3 text-blue-600" /> : <FaSortDown className="w-3 h-3 text-blue-600" />;
    };

    const handleDeleteClick = (role) => {
        setRoleToDelete(role);
        setShowDeleteModal(true);
        setOpenDropdown(null);
    };

    const handleDeleteConfirm = () => {
        if (!roleToDelete) return;

        setIsDeleting(true);

        router.delete(route('admin.roles.destroy', roleToDelete.id), {
            onSuccess: () => {
                setShowDeleteModal(false);
                setRoleToDelete(null);
                setIsDeleting(false);
                showSuccessModal(
                    'نقش حذف شد',
                    `نقش "${roleToDelete.display_name}" با موفقیت از سیستم حذف شد.`,
                    { duration: 0 }
                );
            },
            onError: (errors) => {
                console.error('Delete error:', errors);
                setIsDeleting(false);
                setShowDeleteModal(false);
                setRoleToDelete(null);

                // Show error message
                const errorMessage = errors.message || 'خطایی در حذف نقش رخ داد.';
                showErrorModal(
                    'خطا در حذف نقش',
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
        setRoleToDelete(null);
    };

    const handleViewRole = (role) => {
        setSelectedRole(role);
        setShowRoleModal(true);
    };

    const handleToggleStatus = (role) => {
        post(route('admin.roles.toggle-status', role.id));
    };

    const handleDuplicate = (role) => {
        post(route('admin.roles.duplicate', role.id));
    };

    const getStatusBadge = (isActive) => {
        return (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}>
                {isActive ? 'فعال' : 'غیرفعال'}
            </span>
        );
    };

    const getSystemRoleBadge = (isSystemRole) => {
        if (!isSystemRole) return null;

        return (
            <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800">
                سیستم
            </span>
        );
    };

    const getScopeBadge = (scope) => {
        const scopeLabels = {
            'admin': 'پنل مدیریت',
            'agency': 'پنل آژانس',
            'transport': 'پنل ترانسپورت',
            'system': 'مدیر کل'
        };

        const scopeColors = {
            'admin': 'bg-blue-100 text-blue-800',
            'agency': 'bg-green-100 text-green-800',
            'transport': 'bg-orange-100 text-orange-800',
            'system': 'bg-purple-100 text-purple-800'
        };

        return (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${scopeColors[scope] || 'bg-gray-100 text-gray-800'}`}>
                {scopeLabels[scope] || scope}
            </span>
        );
    };

    return (
        <AdminLayout>
            <Head title="مدیریت نقش‌ها" />

            <div className="py-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex justify-between items-center">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">مدیریت نقش‌ها</h1>
                                <p className="mt-2 text-gray-600">مدیریت نقش‌ها و دسترسی‌های سیستم</p>
                            </div>
                            <Link
                                href={route('admin.roles.create')}
                                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                            >
                                <FaPlus className="w-4 h-4 ml-2" />
                                افزودن نقش جدید
                            </Link>
                        </div>
                    </div>

                    {/* Statistics Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="p-3 bg-blue-100 rounded-lg">
                                    <FaShieldAlt className="h-6 w-6 text-blue-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">کل نقش‌ها</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="p-3 bg-green-100 rounded-lg">
                                    <FaCheckCircle className="h-6 w-6 text-green-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">فعال</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.active}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="p-3 bg-gray-100 rounded-lg">
                                    <FaClock className="h-6 w-6 text-gray-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">غیرفعال</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.inactive}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="p-3 bg-yellow-100 rounded-lg">
                                    <FaExclamationTriangle className="h-6 w-6 text-yellow-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">سیستم</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.system}</p>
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
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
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
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                onKeyPress={(e) => e.key === 'Enter' && applyFilters()}
                                                placeholder="نام، نام نمایشی یا توضیحات..."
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
                                                value={statusFilter}
                                                onChange={(e) => setStatusFilter(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer custom-select"
                                            >
                                                <option value="all">همه وضعیت‌ها</option>
                                                <option value="active">فعال</option>
                                                <option value="inactive">غیرفعال</option>
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaCog className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Scope Filter */}
                                    <div className={`space-y-2 transition-all duration-500 delay-500 ${
                                        showFilters
                                            ? 'opacity-100 transform translate-y-0'
                                            : 'opacity-0 transform translate-y-4'
                                    }`}>
                                        <div className="relative">
                                            <select
                                                value={scopeFilter}
                                                onChange={(e) => setScopeFilter(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer custom-select"
                                            >
                                                <option value="all">همه پنل‌ها</option>
                                                <option value="admin">پنل مدیریت</option>
                                                <option value="agency">پنل آژانس</option>
                                                <option value="transport">پنل ترانسپورت</option>
                                                <option value="system">سیستم</option>
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaBuilding className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* System Role Filter */}
                                    <div className={`space-y-2 transition-all duration-500 delay-600 ${
                                        showFilters
                                            ? 'opacity-100 transform translate-y-0'
                                            : 'opacity-0 transform translate-y-4'
                                    }`}>
                                        <div className="relative">
                                            <select
                                                value={systemRoleFilter}
                                                onChange={(e) => setSystemRoleFilter(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer custom-select"
                                            >
                                                <option value="all">همه انواع</option>
                                                <option value="system">نقش‌های سیستم</option>
                                                <option value="custom">نقش‌های سفارشی</option>
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaShieldAlt className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Filter Actions */}
                                <div className={`flex items-center justify-between mt-6 pt-6 border-t border-gray-200 transition-all duration-500 delay-700 ${
                                    showFilters
                                        ? 'opacity-100 transform translate-y-0'
                                        : 'opacity-0 transform translate-y-4'
                                }`}>
                                    <div className="flex items-center space-x-4 space-x-reverse">
                                        <button
                                            onClick={() => {
                                                setSearchTerm('');
                                                setStatusFilter('all');
                                                setScopeFilter('all');
                                                setSystemRoleFilter('all');
                                                setSortBy('created_at');
                                                setSortOrder('desc');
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
                                                {roles.total || 0} نتیجه یافت شد
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Loading State */}
                    {isLoading ? (
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                            <div className="animate-pulse">
                                <div className="h-12 bg-gray-200"></div>
                                {[...Array(5)].map((_, i) => (
                                    <div key={i} className="h-16 bg-gray-100 border-t border-gray-200"></div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Roles Table */}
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
                                                            <FaShieldAlt className="w-4 h-4 text-gray-500" />
                                                            <span>نقش</span>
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
                                                            <FaCog className="w-4 h-4 text-gray-500" />
                                                            <span>مجوزها</span>
                                                        </div>
                                                    </th>
                                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <FaUsers className="w-4 h-4 text-gray-500" />
                                                            <span>کاربران</span>
                                                        </div>
                                                    </th>
                                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <FaBuilding className="w-4 h-4 text-gray-500" />
                                                            <span>پنل</span>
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
                                                {filteredRoles && filteredRoles.length > 0 ? (
                                                    filteredRoles.map((role, index) => (
                                                        <tr key={role.id} className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                                                            <td className="px-6 py-5 border-l border-gray-100">
                                                                <div className="space-y-1">
                                                                    <div className="text-base font-semibold text-gray-900">
                                                                        {role.display_name}
                                                                    </div>
                                                                    <div className="text-sm text-gray-600">
                                                                        {role.name}
                                                                    </div>
                                                                    {role.description && (
                                                                        <div className="text-xs text-gray-500 mt-1">
                                                                            {role.description}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-5 border-l border-gray-100">
                                                                {getStatusBadge(role.is_active)}
                                                            </td>
                                                            <td className="px-6 py-5 border-l border-gray-100">
                                                                <div className="text-sm text-gray-600">
                                                                    {role.permissions_count} مجوز
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-5 border-l border-gray-100">
                                                                <div className="text-sm text-gray-600">
                                                                    {role.users_count} کاربر
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-5 border-l border-gray-100">
                                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                                    {getScopeBadge(role.scope)}
                                                                </div>
                                                            </td>
                                                            <td className="px-6 py-5">
                                                                <div className="flex items-center space-x-3 space-x-reverse">
                                                                    <button
                                                                        onClick={() => handleViewRole(role)}
                                                                        className="inline-flex items-center px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all duration-200 hover:scale-105"
                                                                        title="مشاهده"
                                                                    >
                                                                        <FaEye className="w-4 h-4 ml-2" />
                                                                        مشاهده
                                                                    </button>

                                                                    <div className="relative">
                                                                        <button
                                                                            ref={(el) => buttonRefs.current[role.id] = el}
                                                                            onClick={(e) => handleDropdownToggle(role.id, e)}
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
                                                                    <FaShieldAlt className="w-8 h-8 text-gray-400" />
                                                                </div>
                                                                <div className="text-center">
                                                                    <p className="text-lg font-semibold text-gray-900">هیچ نقشی یافت نشد</p>
                                                                    <p className="text-sm text-gray-600 mt-2">
                                                                        {searchTerm || statusFilter !== 'all' || scopeFilter !== 'all' || systemRoleFilter !== 'all'
                                                                            ? 'لطفاً فیلترهای جستجو را تغییر دهید'
                                                                            : 'هنوز هیچ نقشی ایجاد نشده است'}
                                                                    </p>
                                                                    {!searchTerm && statusFilter === 'all' && scopeFilter === 'all' && systemRoleFilter === 'all' && (
                                                                        <Link
                                                                            href={route('admin.roles.create')}
                                                                            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 mt-4"
                                                                        >
                                                                            <FaPlus className="w-4 h-4 ml-2" />
                                                                            افزودن اولین نقش
                                                                        </Link>
                                                                    )}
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
                                                        نقش
                                                    </th>
                                                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                        وضعیت
                                                    </th>
                                                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                        مجوزها
                                                    </th>
                                                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                        عملیات
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="bg-white divide-y divide-gray-100">
                                                {filteredRoles && filteredRoles.length > 0 ? (
                                                    filteredRoles.map((role, index) => (
                                                        <tr key={role.id} className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                                                            <td className="px-4 py-4">
                                                                <div className="space-y-1">
                                                                    <div className="text-sm font-semibold text-gray-900">
                                                                        {role.display_name}
                                                                    </div>
                                                                    <div className="text-xs text-gray-600">
                                                                        {role.name}
                                                                    </div>
                                                                    {role.description && (
                                                                        <div className="text-xs text-gray-500 mt-1">
                                                                            {role.description}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-4">
                                                                {getStatusBadge(role.is_active)}
                                                            </td>
                                                            <td className="px-4 py-4">
                                                                <div className="text-sm text-gray-600">
                                                                    {role.permissions_count} مجوز
                                                                </div>
                                                            </td>
                                                            <td className="px-4 py-4">
                                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                                    <button
                                                                        onClick={() => handleViewRole(role)}
                                                                        className="text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-all duration-200"
                                                                        title="مشاهده"
                                                                    >
                                                                        <FaEye className="w-4 h-4" />
                                                                    </button>
                                                                    <button
                                                                        ref={(el) => buttonRefs.current[role.id] = el}
                                                                        onClick={(e) => handleDropdownToggle(role.id, e)}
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
                                                                    <FaShieldAlt className="w-6 h-6 text-gray-400" />
                                                                </div>
                                                                <div className="text-center">
                                                                    <p className="text-base font-semibold text-gray-900">هیچ نقشی یافت نشد</p>
                                                                    <p className="text-sm text-gray-600 mt-1">
                                                                        {searchTerm || statusFilter !== 'all' || scopeFilter !== 'all' || systemRoleFilter !== 'all'
                                                                            ? 'لطفاً فیلترهای جستجو را تغییر دهید'
                                                                            : 'هنوز هیچ نقشی ایجاد نشده است'}
                                                                    </p>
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
                                        {filteredRoles && filteredRoles.length > 0 ? (
                                            filteredRoles.map((role) => (
                                                <div key={role.id} className="bg-gradient-to-r from-white to-gray-50 rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition-all duration-200">
                                                    <div className="flex items-start justify-between mb-3">
                                                        <div className="flex-1 min-w-0">
                                                            <h3 className="text-base font-semibold text-gray-900 truncate">
                                                                {role.display_name}
                                                            </h3>
                                                            <p className="text-sm text-gray-600 mt-1">
                                                                {role.name}
                                                            </p>
                                                            {role.description && (
                                                                <p className="text-xs text-gray-500 mt-2">
                                                                    {role.description}
                                                                </p>
                                                            )}
                                                        </div>
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <button
                                                                onClick={() => handleViewRole(role)}
                                                                className="text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-all duration-200"
                                                                title="مشاهده"
                                                            >
                                                                <FaEye className="w-4 h-4" />
                                                            </button>
                                                            <button
                                                                ref={(el) => buttonRefs.current[role.id] = el}
                                                                onClick={(e) => handleDropdownToggle(role.id, e)}
                                                                className="text-gray-600 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-50 transition-all duration-200"
                                                                title="عملیات بیشتر"
                                                            >
                                                                <FaEllipsisV className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    </div>

                                                    <div className="space-y-3">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-sm font-medium text-gray-700">وضعیت:</span>
                                                            {getStatusBadge(role.is_active)}
                                                        </div>
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-sm font-medium text-gray-700">مجوزها:</span>
                                                            <span className="text-sm text-gray-600">
                                                                {role.permissions_count} مجوز
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-sm font-medium text-gray-700">کاربران:</span>
                                                            <span className="text-sm text-gray-600">
                                                                {role.users_count} کاربر
                                                            </span>
                                                        </div>
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-sm font-medium text-gray-700">پنل:</span>
                                                            {getScopeBadge(role.scope)}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-center py-12">
                                                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                                    <FaShieldAlt className="w-8 h-8 text-gray-400" />
                                                </div>
                                                <p className="text-lg font-semibold text-gray-900">هیچ نقشی یافت نشد</p>
                                                <p className="text-sm text-gray-600 mt-2">
                                                    {searchTerm || statusFilter !== 'all' || scopeFilter !== 'all' || systemRoleFilter !== 'all'
                                                        ? 'لطفاً فیلترهای جستجو را تغییر دهید'
                                                        : 'هنوز هیچ نقشی ایجاد نشده است'}
                                                </p>
                                                {!searchTerm && statusFilter === 'all' && scopeFilter === 'all' && systemRoleFilter === 'all' && (
                                                    <Link
                                                        href={route('admin.roles.create')}
                                                        className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 mt-4"
                                                    >
                                                        <FaPlus className="w-4 h-4 ml-2" />
                                                        افزودن اولین نقش
                                                    </Link>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Modern Pagination */}
                                <ModernPagination
                                    links={roles?.links}
                                    meta={roles}
                                    onPageChange={() => setIsLoading(true)}
                                />
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            <ReusableModal
                isOpen={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                title="تایید حذف نقش"
                type="error"
                size="md"
            >
                <div className="text-center">
                    <div className="mb-4">
                        <p className="text-gray-700 text-lg mb-2">
                            آیا مطمئن هستید که می‌خواهید این نقش را حذف کنید؟
                        </p>
                        <p className="text-gray-500 text-sm">
                            {roleToDelete?.display_name}
                        </p>
                        <p className="text-red-600 text-sm mt-2">
                            این عمل قابل بازگشت نیست!
                        </p>
                    </div>
                    <div className="flex justify-center space-x-3 space-x-reverse">
                        <button
                            onClick={() => setShowDeleteModal(false)}
                            className="px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
                        >
                            انصراف
                        </button>
                        <button
                            onClick={handleDeleteConfirm}
                            disabled={isDeleting}
                            className="px-6 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 space-x-reverse"
                        >
                            {isDeleting ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                    <span>در حال حذف...</span>
                                </>
                            ) : (
                                <>
                                    <FaTrash className="w-4 h-4" />
                                    <span>حذف نقش</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </ReusableModal>

            {/* Role Details Modal */}
            <ReusableModal
                isOpen={showRoleModal}
                onClose={() => setShowRoleModal(false)}
                title="جزئیات نقش"
                type="info"
                size="lg"
            >
                {selectedRole && (
                    <div className="space-y-6">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                                <span className="text-white text-xl font-bold">
                                    {selectedRole.display_name?.charAt(0)?.toUpperCase() || 'R'}
                                </span>
                            </div>
                            <div>
                                <h3 className="text-xl font-semibold text-gray-900">
                                    {selectedRole.display_name}
                                </h3>
                                <p className="text-gray-600">{selectedRole.name}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">توضیحات</label>
                                <p className="text-gray-900">{selectedRole.description || 'بدون توضیحات'}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">وضعیت</label>
                                <div className="mt-1">
                                    {getStatusBadge(selectedRole.is_active)}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">تعداد مجوزها</label>
                                <p className="text-gray-900">{selectedRole.permissions_count} مجوز</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">تعداد کاربران</label>
                                <p className="text-gray-900">{selectedRole.users_count} کاربر</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">نوع نقش</label>
                                <div className="mt-1">
                                    {getSystemRoleBadge(selectedRole.is_system_role)}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ ایجاد</label>
                                <p className="text-gray-900">
                                    {new Date(selectedRole.created_at).toLocaleDateString('fa-IR')}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </ReusableModal>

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
                            href={route('admin.roles.edit', openDropdown)}
                            className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                            onClick={() => setOpenDropdown(null)}
                        >
                            <FaEdit className="w-4 h-4 ml-3" />
                            ویرایش
                        </Link>
                        <button
                            onClick={() => {
                                const role = filteredRoles.find(r => r.id === openDropdown);
                                if (role && !role.is_system_role) {
                                    handleDeleteClick(role);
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



            {/* Alert Container */}
            <AlertContainer
                alerts={alerts}
                onClose={hideAlert}
            />
        </AdminLayout>
    );
}

import { Head, Link, useForm, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FaPlus, FaEdit, FaTrash, FaEye, FaSearch, FaFilter, FaUser, FaBuilding, FaSort, FaSortUp, FaSortDown, FaCog, FaUsers, FaClock, FaCheckCircle, FaExclamationTriangle, FaEllipsisV } from 'react-icons/fa';
import ModernPagination from '@/Components/ModernPagination';
import SkeletonLoader from '@/Components/SkeletonLoader';
import UsersTableSkeleton from '@/Components/UsersTableSkeleton';
import { useAlert, AlertContainer } from '@/Components/Alert';

export default function UsersIndex({ users, agencies, roles }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [agencyFilter, setAgencyFilter] = useState('all');
    const [roleFilter, setRoleFilter] = useState('all');
    const [sortBy, setSortBy] = useState('created_at');
    const [sortOrder, setSortOrder] = useState('desc');
    const [showFilters, setShowFilters] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null);
    const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0, width: 0 });
    const [dropdownDirection, setDropdownDirection] = useState('bottom');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [userToDelete, setUserToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const isFirstRender = useRef(true);
    const buttonRefs = useRef({});

    const { delete: destroy } = useForm();

    // Alert system
    const { alerts, showErrorModal, showSuccessModal, hideAlert } = useAlert();

    // Apply filters function
    const applyFilters = () => {
        setIsLoading(true);
        const params = new URLSearchParams();

        if (searchTerm) params.set('search', searchTerm);
        if (statusFilter !== 'all') params.set('status', statusFilter);
        if (agencyFilter !== 'all') params.set('agency', agencyFilter);
        if (roleFilter !== 'all') params.set('role', roleFilter);
        if (sortBy) params.set('sort_by', sortBy);
        if (sortOrder) params.set('sort_order', sortOrder);

        // Reset to first page when applying filters (only if there are filters)
        if (params.toString()) {
            params.set('page', '1');
        }

        router.get('/admin/users', Object.fromEntries(params), {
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
    }, [searchTerm, statusFilter, agencyFilter, roleFilter, sortBy, sortOrder]);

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

    const handleDropdownToggle = (userId, event) => {
        const newDropdownState = openDropdown === userId ? null : userId;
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
        if (!users || !users.data) {
            setIsLoading(true);
        } else {
            setIsLoading(false);
        }
    }, [users]);

    // Use server-side filtered users
    const filteredUsers = users.data || [];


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

    const handleDeleteClick = (user) => {
        setUserToDelete(user);
        setShowDeleteModal(true);
        setOpenDropdown(null);
    };

    const handleDeleteConfirm = () => {
        if (!userToDelete) return;

        setIsDeleting(true);

        destroy(`/admin/users/${userToDelete.id}`, {
            onSuccess: () => {
                setShowDeleteModal(false);
                setUserToDelete(null);
                setIsDeleting(false);
                showSuccessModal(
                    'کاربر حذف شد',
                    `کاربر "${userToDelete.fullname || userToDelete.name}" با موفقیت از سیستم حذف شد.`,
                    { duration: 0 }
                );
            },
            onError: (errors) => {
                console.error('Delete error:', errors);
                setIsDeleting(false);
                setShowDeleteModal(false);
                setUserToDelete(null);

                // Show error message
                const errorMessage = errors.message || 'خطایی در حذف کاربر رخ داد.';
                showErrorModal(
                    'خطا در حذف کاربر',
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
        setUserToDelete(null);
    };


    const getStatusBadge = (status) => {
        const statusConfig = {
            active: { color: 'bg-green-100 text-green-800', icon: FaCheckCircle, label: 'فعال' },
            inactive: { color: 'bg-gray-100 text-gray-800', icon: FaClock, label: 'غیرفعال' },
            suspended: { color: 'bg-yellow-100 text-yellow-800', icon: FaExclamationTriangle, label: 'معلق' },
        };

        const config = statusConfig[status] || statusConfig.inactive;
        return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
                <config.icon className="w-3 h-3 ml-1" />
                {config.label}
            </span>
        );
    };

    const getRoleBadge = (role) => {
        const roleColors = {
            'super_admin': 'bg-purple-100 text-purple-800',
            'admin': 'bg-blue-100 text-blue-800',
            'agency_manager': 'bg-green-100 text-green-800',
            'agency_agent': 'bg-orange-100 text-orange-800',
            'agency_counter': 'bg-yellow-100 text-yellow-800',
        };

        return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                roleColors[role.name] || 'bg-gray-100 text-gray-800'
            }`}>
                {role.display_name}
            </span>
        );
    };

    const stats = useMemo(() => {
        const total = users.data?.length || 0;
        const active = users.data?.filter(u => u.status === 'active').length || 0;
        const inactive = users.data?.filter(u => u.status === 'inactive').length || 0;
        const suspended = users.data?.filter(u => u.status === 'suspended').length || 0;

        return { total, active, inactive, suspended };
    }, [users.data]);

    return (
        <AdminLayout>
            <Head title="مدیریت کاربران" />

            <div className="">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">مدیریت کاربران</h1>
                                <p className="mt-2 text-gray-600">مدیریت و نظارت بر کاربران سیستم</p>
                            </div>
                            <div className="flex items-center space-x-3 space-x-reverse">
                                <Link
                                    href="/admin/users/create"
                                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                                >
                                    <FaPlus className="w-4 h-4 ml-2" />
                                    افزودن کاربر
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="p-3 bg-blue-100 rounded-lg">
                                    <FaUsers className="h-6 w-6 text-blue-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">کل کاربران</p>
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
                                    <p className="text-sm font-medium text-gray-600">معلق</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.suspended}</p>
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
                                placeholder="نام، ایمیل یا نام کامل..."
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
                                                <option value="active"> فعال</option>
                                                <option value="inactive"> غیرفعال</option>
                                                <option value="suspended"> معلق</option>
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaCog className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Agency Filter */}
                                    <div className={`space-y-2 transition-all duration-500 delay-500 ${
                                        showFilters
                                            ? 'opacity-100 transform translate-y-0'
                                            : 'opacity-0 transform translate-y-4'
                                    }`}>
                                        <div className="relative">
                                            <select
                                                value={agencyFilter}
                                                onChange={(e) => setAgencyFilter(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer custom-select"
                                            >
                                                <option value="all">همه آژانس‌ها</option>
                                                {agencies.map(agency => (
                                                    <option key={agency.id} value={agency.id}>
                                                        🏢 {agency.name}
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaBuilding className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Role Filter */}
                                    <div className={`space-y-2 transition-all duration-500 delay-600 ${
                                        showFilters
                                            ? 'opacity-100 transform translate-y-0'
                                            : 'opacity-0 transform translate-y-4'
                                    }`}>
                                        <div className="relative">
                                            <select
                                                value={roleFilter}
                                                onChange={(e) => setRoleFilter(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer custom-select"
                                            >
                                                <option value="all">همه نقش‌ها</option>
                                                {roles.map(role => (
                                                    <option key={role.id} value={role.id}>
                                                        👤 {role.display_name}
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaUser className="h-4 w-4 text-gray-400" />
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
                                setAgencyFilter('all');
                                setRoleFilter('all');
                                setSortBy('created_at');
                                setSortOrder('desc');
                            }}
                            className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200"
                        >
                            <FaCog className="w-4 h-4 ml-2 rotate-180" />
                            پاک کردن همه
                        </button>

                        {/* <button
                            onClick={applyFilters}
                            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors duration-200"
                        >
                            <FaFilter className="w-4 h-4 ml-2" />
                            اعمال فیلتر
                        </button> */}
                    </div>

                                    <div className="flex items-center space-x-4 space-x-reverse">
                                        <div className="flex items-center space-x-2 space-x-reverse">
                                            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                                            <span className="text-sm font-medium text-gray-700">
                                                {users.total || 0} نتیجه یافت شد
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Users Table */}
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
                                                    <FaUser className="w-4 h-4 text-gray-500" />
                                                    <span>کاربر</span>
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
                                                    <FaBuilding className="w-4 h-4 text-gray-500" />
                                                    <span>بخش</span>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <FaUsers className="w-4 h-4 text-gray-500" />
                                                    <span>نقش‌ها</span>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <FaClock className="w-4 h-4 text-gray-500" />
                                                    <span>تاریخ عضویت</span>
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
                                        {filteredUsers && filteredUsers.length > 0 ? (
                                            filteredUsers.map((user, index) => (
                                                <tr key={user.id} className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        <div className="flex items-center space-x-4 space-x-reverse">
                                                            <div className="flex-shrink-0">
                                                                <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
                                                                    <span className="text-white font-semibold text-lg">
                                                                        {(user.fullname || user.name)?.charAt(0).toUpperCase() || 'U'}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="text-base font-semibold text-gray-900 truncate">
                                                                    {user.fullname || user.name}
                                                                </div>
                                                                <div className="text-sm text-gray-600 mt-1">
                                                                    {user.email}
                                                                </div>
                                                                {user.phone_number && (
                                                                    <div className="text-xs text-gray-500 mt-1">
                                                                        {user.phone_number}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        {getStatusBadge(user.status)}
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        <div className="space-y-1">
                                                            <div className="text-sm font-medium text-gray-900">
                                                                {user.roles && user.roles.length > 0 ? (
                                                                    user.roles[0].scope === 'system' ? 'سیستم' :
                                                                    user.roles[0].scope === 'admin' ? 'پنل مدیریت' :
                                                                    user.roles[0].scope === 'transport' ? 'پنل شرکت ترانسپورتی' :
                                                                    'پنل آژانس'
                                                                ) : (
                                                                    user.role === 'admin' || user.role === 'super_admin' ? 'پنل مدیریت' :
                                                                    user.role === 'transport_admin' || user.role === 'transport_manager' ? 'پنل شرکت ترانسپورتی' :
                                                                    'پنل آژانس'
                                                                )}
                                                            </div>
                                                            {(user.agency || user.company) && (
                                                                <div className="text-sm text-gray-600">
                                                                    {user.agency?.name || user.company?.name}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        <div className="flex flex-wrap gap-1">
                                                            {user.roles && user.roles.length > 0 ? (
                                                                user.roles.map((role) => (
                                                                    <span key={role.id}>
                                                                        {getRoleBadge(role)}
                                                                    </span>
                                                                ))
                                                            ) : (
                                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                                    {user.role || 'بدون نقش'}
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        <div className="text-sm text-gray-600">
                                                            {new Date(user.created_at).toLocaleDateString('fa-IR')}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5">
                                                        <div className="flex items-center space-x-3 space-x-reverse">
                                                            <Link
                                                                href={`/admin/users/${user.id}`}
                                                                className="inline-flex items-center px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all duration-200 hover:scale-105"
                                                                title="مشاهده"
                                                            >
                                                                <FaEye className="w-4 h-4 ml-2" />
                                                                مشاهده
                                                            </Link>

                                                            <div className="relative">
                                                                <button
                                                                    ref={(el) => buttonRefs.current[user.id] = el}
                                                                    onClick={(e) => handleDropdownToggle(user.id, e)}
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
                                                            <FaUser className="w-8 h-8 text-gray-400" />
                                                        </div>
                                                        <div className="text-center">
                                                            <p className="text-lg font-semibold text-gray-900">هیچ کاربری یافت نشد</p>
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
                                                کاربر
                                            </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                وضعیت
                                            </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                بخش
                                            </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                عملیات
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-100">
                                        {filteredUsers && filteredUsers.length > 0 ? (
                                            filteredUsers.map((user, index) => (
                                                <tr key={user.id} className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 transition-all duration-200 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`}>
                                                    <td className="px-4 py-4">
                                                        <div className="flex items-center space-x-3 space-x-reverse">
                                                            <div className="flex-shrink-0">
                                                                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                                                                    <span className="text-white font-semibold text-sm">
                                                                        {(user.fullname || user.name)?.charAt(0).toUpperCase() || 'U'}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <div className="text-sm font-semibold text-gray-900 truncate">
                                                                    {user.fullname || user.name}
                                                                </div>
                                                                <div className="text-xs text-gray-600 mt-1">
                                                                    {user.email}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        {getStatusBadge(user.status)}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div className="text-sm font-medium text-gray-900">
                                                            {user.roles && user.roles.length > 0 ? (
                                                                user.roles[0].scope === 'system' ? 'سیستم' :
                                                                user.roles[0].scope === 'admin' ? 'پنل مدیریت' :
                                                                user.roles[0].scope === 'transport' ? 'پنل شرکت ترانسپورتی' :
                                                                'پنل آژانس'
                                                            ) : (
                                                                user.role === 'admin' || user.role === 'super_admin' ? 'پنل مدیریت' :
                                                                user.role === 'transport_admin' || user.role === 'transport_manager' ? 'پنل شرکت ترانسپورتی' :
                                                                'پنل آژانس'
                                                            )}
                                                        </div>
                                                        {(user.agency || user.company) && (
                                                            <div className="text-xs text-gray-500">
                                                                {user.agency?.name || user.company?.name}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <Link
                                                                href={`/admin/users/${user.id}`}
                                                                className="text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-all duration-200"
                                                                title="مشاهده"
                                                            >
                                                                <FaEye className="w-4 h-4" />
                                                            </Link>
                                                            <button
                                                                ref={(el) => buttonRefs.current[user.id] = el}
                                                                onClick={(e) => handleDropdownToggle(user.id, e)}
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
                                                            <FaUser className="w-6 h-6 text-gray-400" />
                                                        </div>
                                                        <div className="text-center">
                                                            <p className="text-base font-semibold text-gray-900">هیچ کاربری یافت نشد</p>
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
                                {filteredUsers && filteredUsers.length > 0 ? (
                                    filteredUsers.map((user) => (
                                        <div key={user.id} className="bg-gradient-to-r from-white to-gray-50 rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition-all duration-200">
                                            <div className="flex items-start justify-between mb-3">
                                                <div className="flex items-center space-x-3 space-x-reverse">
                                                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0">
                                                        <span className="text-white font-semibold text-lg">
                                                            {(user.fullname || user.name)?.charAt(0).toUpperCase() || 'U'}
                                                        </span>
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <h3 className="text-base font-semibold text-gray-900 truncate">
                                                            {user.fullname || user.name}
                                                        </h3>
                                                        <p className="text-sm text-gray-600 mt-1">
                                                            {user.email}
                                                        </p>
                                                        {user.phone_number && (
                                                            <p className="text-xs text-gray-500 mt-1">
                                                                {user.phone_number}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <Link
                                                        href={`/admin/users/${user.id}`}
                                                        className="text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-all duration-200"
                                                        title="مشاهده"
                                                    >
                                                        <FaEye className="w-4 h-4" />
                                                    </Link>
                                                    <button
                                                        ref={(el) => buttonRefs.current[user.id] = el}
                                                        onClick={(e) => handleDropdownToggle(user.id, e)}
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
                                                    {getStatusBadge(user.status)}
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">بخش:</span>
                                                    <span className="text-sm text-gray-600">
                                                        {user.roles && user.roles.length > 0 ? (
                                                            user.roles[0].scope === 'system' ? 'سیستم' :
                                                            user.roles[0].scope === 'admin' ? 'پنل مدیریت' :
                                                            user.roles[0].scope === 'transport' ? 'پنل شرکت ترانسپورتی' :
                                                            'پنل آژانس'
                                                        ) : (
                                                            user.role === 'admin' || user.role === 'super_admin' ? 'پنل مدیریت' :
                                                            user.role === 'transport_admin' || user.role === 'transport_manager' ? 'پنل شرکت ترانسپورتی' :
                                                            'پنل آژانس'
                                                        )}
                                                    </span>
                                                </div>
                                                {(user.agency || user.company) && (
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm font-medium text-gray-700">سازمان:</span>
                                                        <span className="text-sm text-gray-600">
                                                            {user.agency?.name || user.company?.name}
                                                        </span>
                                                    </div>
                                                )}
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">نقش‌ها:</span>
                                                    <div className="flex flex-wrap gap-1">
                                                        {user.roles && user.roles.length > 0 ? (
                                                            user.roles.map((role) => (
                                                                <span key={role.id}>
                                                                    {getRoleBadge(role)}
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                                {user.role || 'بدون نقش'}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">تاریخ عضویت:</span>
                                                    <span className="text-sm text-gray-600">
                                                        {new Date(user.created_at).toLocaleDateString('fa-IR')}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center py-12">
                                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <FaUser className="w-8 h-8 text-gray-400" />
                                        </div>
                                        <p className="text-lg font-semibold text-gray-900">هیچ کاربری یافت نشد</p>
                                        <p className="text-sm text-gray-600 mt-2">لطفاً فیلترهای جستجو را تغییر دهید</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Modern Pagination */}
                        <ModernPagination
                            links={users?.links}
                            meta={users}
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
                        <Link
                            href={`/admin/users/${openDropdown}/edit`}
                            className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                            onClick={() => setOpenDropdown(null)}
                        >
                            <FaEdit className="w-4 h-4 ml-3" />
                            ویرایش
                        </Link>
                        <button
                            onClick={() => {
                                const user = filteredUsers.find(u => u.id === openDropdown);
                                if (user) {
                                    handleDeleteClick(user);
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
                                    <h3 className="text-lg font-semibold text-gray-900">تأیید حذف کاربر</h3>
                                    <p className="text-sm text-gray-600 mt-1">
                                        آیا از حذف کاربر "{userToDelete?.fullname || userToDelete?.name}" اطمینان دارید؟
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

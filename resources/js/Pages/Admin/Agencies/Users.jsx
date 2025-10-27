import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
    FaFilter,
    FaSearch,
    FaCog,
    FaCheckCircle,
    FaClock,
    FaExclamationTriangle,
    FaBuilding,
    FaEye,
    FaEdit,
    FaTrash,
    FaEllipsisV,
    FaUser,
    FaUsers,
    FaSort,
    FaSortUp,
    FaSortDown,
    FaUserShield,
    FaUserTie,
    FaUserCog
} from 'react-icons/fa';
import ModernPagination from '@/Components/ModernPagination';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSearchInput from '@/Components/FilterSearchInput';
import FilterSelect from '@/Components/FilterSelect';
import { useAlert, AlertContainer } from '@/Components/Alert';

export default function AgencyUsers({ users, agencies, roles, filters, statusOptions }) {
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [agency, setAgency] = useState(filters.agency || '');
    const [role, setRole] = useState(filters.role || '');
    const [sortBy, setSortBy] = useState(filters.sort_by || 'created_at');
    const [sortOrder, setSortOrder] = useState(filters.sort_order || 'desc');
    const [isLoading, setIsLoading] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null);
    const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0, width: 0 });
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [userToDelete, setUserToDelete] = useState(null);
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
    }, [search, status, agency, role, sortBy, sortOrder]);

    const applyFilters = () => {
        setIsLoading(true);

        // Only include non-empty filters
        const params = {};
        if (search) params.search = search;
        if (status && status !== '') params.status = status;
        if (agency && agency !== '') params.agency = agency;
        if (role && role !== '') params.role = role;
        if (sortBy) params.sort_by = sortBy;
        if (sortOrder) params.sort_order = sortOrder;

        router.get(route('admin.agencies.users'), params, {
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
        const dropdownHeight = 100;
        const dropdownWidth = 192;

        let x = rect.right - dropdownWidth;
        let y = rect.bottom + 8;
        let direction = 'bottom';

        if (x < 8) {
            x = rect.left - dropdownWidth + 8;
        }

        if (x < 8) {
            x = 8;
        }

        const spaceBelow = viewportHeight - rect.bottom;
        const spaceAbove = rect.top;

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

        router.delete(route('admin.users.destroy', userToDelete.id), {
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
            'مدیر آژانس': 'bg-purple-100 text-purple-800',
            'کارمند آژانس': 'bg-blue-100 text-blue-800',
            'صندوق‌دار': 'bg-green-100 text-green-800',
        };

        return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                roleColors[role] || 'bg-gray-100 text-gray-800'
            }`}>
                {role}
            </span>
        );
    };

    const getRoleIcon = (roleName) => {
        if (roleName === 'مدیر آژانس') return <FaUserShield className="w-4 h-4" />;
        if (roleName === 'کارمند آژانس') return <FaUserTie className="w-4 h-4" />;
        if (roleName === 'صندوق‌دار') return <FaUserCog className="w-4 h-4" />;
        return <FaUser className="w-4 h-4" />;
    };

    const stats = {
        total: users?.total || 0,
        active: users?.data?.filter(u => u.status === 'active').length || 0,
        inactive: users?.data?.filter(u => u.status === 'inactive').length || 0,
        suspended: users?.data?.filter(u => u.status === 'suspended').length || 0,
    };

    const resetFilters = () => {
        setSearch('');
        setStatus('');
        setAgency('');
        setRole('');
        setSortBy('created_at');
        setSortOrder('desc');
    };

    return (
        <AdminLayout>
            <Head title="کاربران آژانس‌ها" />

            <div className="min-h-screen bg-gray-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                    {/* Header */}
                    <div className="mb-6 sm:mb-8">
                        <div className="flex items-center justify-between bg-white rounded-2xl shadow-lg border border-gray-200">
                            <div className="px-8 py-6">
                                <div>
                                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">کاربران آژانس‌ها</h1>
                                    <p className="mt-1 sm:mt-2 text-sm sm:text-base text-gray-600">مدیریت و نظارت بر کاربران آژانس‌های مسافربری</p>
                                </div>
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

                    {/* Advanced Filters */}
                    <AdvancedFilter
                        onReset={resetFilters}
                        resultCount={users?.total || 0}
                    >
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {/* Search Field */}
                            <FilterSearchInput
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="نام، ایمیل یا شماره تلفن..."
                                delay={300}
                            />

                            {/* Status Filter */}
                            <FilterSelect
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                options={statusOptions}
                                placeholder="همه وضعیت‌ها"
                                icon={FaCheckCircle}
                                delay={400}
                            />

                            {/* Agency Filter */}
                            <FilterSelect
                                value={agency}
                                onChange={(e) => setAgency(e.target.value)}
                                options={agencies.map(a => ({ value: a.id, label: a.name }))}
                                placeholder="همه آژانس‌ها"
                                icon={FaBuilding}
                                delay={500}
                            />

                            {/* Role Filter */}
                            <FilterSelect
                                value={role}
                                onChange={(e) => setRole(e.target.value)}
                                options={roles.map(r => ({ value: r.id, label: r.display_name }))}
                                placeholder="همه نقش‌ها"
                                icon={FaUser}
                                delay={600}
                            />
                        </div>
                    </AdvancedFilter>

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
                                                    <FaBuilding className="w-4 h-4 text-gray-500" />
                                                    <span>آژانس</span>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <FaUserShield className="w-4 h-4 text-gray-500" />
                                                    <span>نقش</span>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <button
                                                    onClick={() => handleSort('status')}
                                                    className="flex items-center space-x-2 space-x-reverse hover:text-blue-600 transition-colors"
                                                >
                                                    <FaCheckCircle className="w-4 h-4 text-gray-500" />
                                                    <span>وضعیت</span>
                                                    {getSortIcon('status')}
                                                </button>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <button
                                                    onClick={() => handleSort('created_at')}
                                                    className="flex items-center space-x-2 space-x-reverse hover:text-blue-600 transition-colors"
                                                >
                                                    <FaClock className="w-4 h-4 text-gray-500" />
                                                    <span>تاریخ عضویت</span>
                                                    {getSortIcon('created_at')}
                                                </button>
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
                                        {users?.data && users.data.length > 0 ? (
                                            users.data.map((user, index) => (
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
                                                        <div className="flex items-center space-x-3 space-x-reverse">
                                                            <div className="p-2 bg-blue-100 rounded-lg">
                                                                <FaBuilding className="w-4 h-4 text-blue-600" />
                                                            </div>
                                                            <div>
                                                                <div className="text-sm font-medium text-gray-900">
                                                                    {user.agency?.name || 'بدون آژانس'}
                                                                </div>
                                                                {user.agency?.license_number && (
                                                                    <div className="text-xs text-gray-500">
                                                                        مجوز: {user.agency.license_number}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        <div className="flex flex-wrap gap-1">
                                                            {user.roles && user.roles.length > 0 ? (
                                                                user.roles.map((role) => (
                                                                    <div key={role.id} className="flex items-center space-x-1 space-x-reverse">
                                                                        {getRoleIcon(role.display_name)}
                                                                        {getRoleBadge(role.display_name)}
                                                                    </div>
                                                                ))
                                                            ) : (
                                                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                                    <FaUser className="w-3 h-3 ml-1" />
                                                                    بدون نقش
                                                                </span>
                                                            )}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        {getStatusBadge(user.status)}
                                                    </td>
                                                    <td className="px-6 py-5 border-l border-gray-100">
                                                        <div className="text-sm text-gray-600">
                                                            {new Date(user.created_at).toLocaleDateString('fa-IR')}
                                                        </div>
                                                    </td>
                                                    <td className="px-6 py-5">
                                                        <div className="flex items-center space-x-3 space-x-reverse">
                                                            <Link
                                                                href={route('admin.users.show', user.id)}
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
                                                            <FaUsers className="w-8 h-8 text-gray-400" />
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
                                                آژانس
                                            </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                وضعیت
                                            </th>
                                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                عملیات
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-100">
                                        {users?.data && users.data.length > 0 ? (
                                            users.data.map((user, index) => (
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
                                                                {user.phone_number && (
                                                                    <div className="text-xs text-gray-500">
                                                                        {user.phone_number}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div className="text-sm font-medium text-gray-900">
                                                            {user.agency?.name || 'بدون آژانس'}
                                                        </div>
                                                        {user.roles && user.roles.length > 0 && (
                                                            <div className="text-xs text-gray-500 mt-1">
                                                                {user.roles[0].display_name}
                                                            </div>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        {getStatusBadge(user.status)}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <Link
                                                                href={route('admin.users.show', user.id)}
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
                                                            <FaUsers className="w-6 h-6 text-gray-400" />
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
                                {users?.data && users.data.length > 0 ? (
                                    users.data.map((user) => (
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
                                                        href={route('admin.users.show', user.id)}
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
                                                    <span className="text-sm font-medium text-gray-700">آژانس:</span>
                                                    <span className="text-sm text-gray-600">
                                                        {user.agency?.name || 'بدون آژانس'}
                                                    </span>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">نقش:</span>
                                                    <div className="flex flex-wrap gap-1">
                                                        {user.roles && user.roles.length > 0 ? (
                                                            user.roles.map((role) => (
                                                                <span key={role.id}>
                                                                    {getRoleBadge(role.display_name)}
                                                                </span>
                                                            ))
                                                        ) : (
                                                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                                بدون نقش
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center justify-between">
                                                    <span className="text-sm font-medium text-gray-700">وضعیت:</span>
                                                    {getStatusBadge(user.status)}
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
                                            <FaUsers className="w-8 h-8 text-gray-400" />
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
                            href={route('admin.users.edit', openDropdown)}
                            className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                            onClick={() => setOpenDropdown(null)}
                        >
                            <FaEdit className="w-4 h-4 ml-3" />
                            ویرایش
                        </Link>
                        <button
                            onClick={() => {
                                const user = users.data.find(u => u.id === openDropdown);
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

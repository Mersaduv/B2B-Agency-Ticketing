import { Head, Link, useForm, router } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { useState, useEffect } from 'react';
import { FaUserPlus, FaEdit, FaTrash, FaEye, FaSearch, FaFilter, FaUserCheck, FaUserTimes, FaCog, FaEllipsisV } from 'react-icons/fa';
import ReusableModal from '@/Components/ReusableModal';

export default function StaffIndex({ staff, company }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [roleFilter, setRoleFilter] = useState('all');
    const [showFilters, setShowFilters] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [staffToDelete, setStaffToDelete] = useState(null);
    const [showStaffModal, setShowStaffModal] = useState(false);
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [staffToUpdate, setStaffToUpdate] = useState(null);

    const { delete: destroy, put } = useForm();

    // Filter staff based on search and filters
    const filteredStaff = staff.filter(member => {
        const matchesSearch = member.fullname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            member.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            member.email?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = statusFilter === 'all' || member.status === statusFilter;
        const matchesRole = roleFilter === 'all' || member.role === roleFilter;

        return matchesSearch && matchesStatus && matchesRole;
    });

    const handleDeleteStaff = (member) => {
        setStaffToDelete(member);
        setShowDeleteModal(true);
    };

    const confirmDelete = () => {
        if (staffToDelete) {
            destroy(route('transport.staff.destroy', staffToDelete.id), {
                onSuccess: () => {
                    setShowDeleteModal(false);
                    setStaffToDelete(null);
                }
            });
        }
    };

    const handleViewStaff = (member) => {
        setSelectedStaff(member);
        setShowStaffModal(true);
    };

    const handleStatusChange = (member) => {
        setStaffToUpdate(member);
        setShowStatusModal(true);
    };

    const updateStatus = (newStatus) => {
        if (staffToUpdate) {
            put(route('transport.staff.update-status', staffToUpdate.id), {
                status: newStatus,
                onSuccess: () => {
                    setShowStatusModal(false);
                    setStaffToUpdate(null);
                }
            });
        }
    };

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (openDropdown && !event.target.closest('.relative')) {
                setOpenDropdown(null);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [openDropdown]);

    const getStatusBadge = (status) => {
        const statusClasses = {
            active: 'bg-green-100 text-green-800',
            inactive: 'bg-gray-100 text-gray-800',
            suspended: 'bg-red-100 text-red-800',
        };
        const statusLabels = {
            active: 'فعال',
            inactive: 'غیرفعال',
            suspended: 'معلق',
        };
        return (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusClasses[status]}`}>
                {statusLabels[status]}
            </span>
        );
    };

    const getRoleBadge = (role) => {
        const roleClasses = {
            transport_admin: 'bg-blue-100 text-blue-800',
            transport_manager: 'bg-purple-100 text-purple-800',
            transport_staff: 'bg-indigo-100 text-indigo-800',
        };
        const roleLabels = {
            transport_admin: 'مدیر حمل‌ونقل',
            transport_manager: 'مدیر عملیات',
            transport_staff: 'کارمند',
        };
        return (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${roleClasses[role]}`}>
                {roleLabels[role] || role}
            </span>
        );
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'active':
                return <FaUserCheck className="w-4 h-4 text-green-600" />;
            case 'inactive':
                return <FaUserTimes className="w-4 h-4 text-gray-600" />;
            case 'suspended':
                return <FaUserTimes className="w-4 h-4 text-red-600" />;
            default:
                return <FaUserTimes className="w-4 h-4 text-gray-600" />;
        }
    };

    return (
        <TransportOperatorLayout title="مدیریت کارکنان">
            <Head title="مدیریت کارکنان" />

            <div className="py-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex justify-between items-center">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">مدیریت کارکنان</h1>
                                <p className="mt-2 text-gray-600">مدیریت کارکنان و دسترسی‌های شرکت حمل‌ونقل</p>
                            </div>
                            <Link
                                href={route('transport.staff.create')}
                                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                            >
                                <FaUserPlus className="w-4 h-4 ml-2" />
                                افزودن کارمند جدید
                            </Link>
                        </div>
                    </div>

                    {/* Statistics Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                                    <FaUserCheck className="w-6 h-6 text-blue-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">کل کارکنان</p>
                                    <p className="text-2xl font-bold text-gray-900">{staff.length}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                                    <FaUserCheck className="w-6 h-6 text-green-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">کارکنان فعال</p>
                                    <p className="text-2xl font-bold text-gray-900">
                                        {staff.filter(s => s.status === 'active').length}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                                    <FaUserCheck className="w-6 h-6 text-purple-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">مدیران عملیات</p>
                                    <p className="text-2xl font-bold text-gray-900">
                                        {staff.filter(s => s.role === 'transport_manager').length}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
                                    <FaUserTimes className="w-6 h-6 text-yellow-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">کارکنان غیرفعال</p>
                                    <p className="text-2xl font-bold text-gray-900">
                                        {staff.filter(s => s.status !== 'active').length}
                                    </p>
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
                                                placeholder="جستجو در نام، نام کاربری یا ایمیل..."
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
                                                <option value="suspended">معلق</option>
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaCog className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Role Filter */}
                                    <div className={`space-y-2 transition-all duration-500 delay-500 ${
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
                                                <option value="transport_admin">مدیر حمل‌ونقل</option>
                                                <option value="transport_manager">مدیر عملیات</option>
                                                <option value="transport_staff">کارمند</option>
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaUserCheck className="h-4 w-4 text-gray-400" />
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
                                    <button
                                        onClick={() => {
                                            setSearchTerm('');
                                            setStatusFilter('all');
                                            setRoleFilter('all');
                                        }}
                                        className="inline-flex items-center px-6 py-2.5 border border-gray-300 rounded-xl text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors shadow-sm"
                                    >
                                        <FaTrash className="h-4 w-4 ml-2" />
                                        پاک کردن فیلترها
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Staff Table */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            کارمند
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            نقش
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            وضعیت
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            آخرین ورود
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            تاریخ ایجاد
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            عملیات
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {filteredStaff.map((member) => (
                                        <tr key={member.id} className="hover:bg-gray-50">
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center">
                                                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                                                        <span className="text-white text-sm font-bold">
                                                            {member.fullname?.charAt(0)?.toUpperCase() || member.name?.charAt(0)?.toUpperCase() || 'S'}
                                                        </span>
                                                    </div>
                                                    <div className="mr-4">
                                                        <div className="text-sm font-medium text-gray-900">
                                                            {member.fullname || member.name}
                                                        </div>
                                                        <div className="text-sm text-gray-500">
                                                            @{member.username} • {member.email}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                {getRoleBadge(member.role)}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    {getStatusIcon(member.status)}
                                                    {getStatusBadge(member.status)}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {member.last_login_at ? new Date(member.last_login_at).toLocaleDateString('fa-IR') : 'هرگز'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {new Date(member.created_at).toLocaleDateString('fa-IR')}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <button
                                                        onClick={() => handleViewStaff(member)}
                                                        className="text-blue-600 hover:text-blue-900 p-1 rounded"
                                                        title="مشاهده"
                                                    >
                                                        <FaEye className="w-4 h-4" />
                                                    </button>

                                                    {/* 3-dot menu */}
                                                    <div className="relative">
                                                        <button
                                                            onClick={() => setOpenDropdown(openDropdown === member.id ? null : member.id)}
                                                            className="text-gray-600 hover:text-gray-900 p-1 rounded"
                                                            title="عملیات بیشتر"
                                                        >
                                                            <FaEllipsisV className="w-4 h-4" />
                                                        </button>

                                                        {openDropdown === member.id && (
                                                            <div className="absolute left-0 mt-2 w-48 bg-white rounded-md shadow-lg z-10 border border-gray-200">
                                                                <div className="py-1">
                                                                    <Link
                                                                        href={route('transport.staff.edit', member.id)}
                                                                        className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                                                        onClick={() => setOpenDropdown(null)}
                                                                    >
                                                                        <FaEdit className="w-4 h-4 ml-3" />
                                                                        ویرایش
                                                                    </Link>
                                                                    <button
                                                                        onClick={() => {
                                                                            handleStatusChange(member);
                                                                            setOpenDropdown(null);
                                                                        }}
                                                                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                                                    >
                                                                        {getStatusIcon(member.status)}
                                                                        <span className="mr-3">تغییر وضعیت</span>
                                                                    </button>
                                                                    <button
                                                                        onClick={() => {
                                                                            handleDeleteStaff(member);
                                                                            setOpenDropdown(null);
                                                                        }}
                                                                        className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                                                    >
                                                                        <FaTrash className="w-4 h-4 ml-3" />
                                                                        حذف
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {filteredStaff.length === 0 && (
                            <div className="text-center py-12">
                                <div className="text-gray-400 mb-4">
                                    <FaUserPlus className="w-12 h-12 mx-auto" />
                                </div>
                                <h3 className="text-lg font-medium text-gray-900 mb-2">هیچ کارمندی یافت نشد</h3>
                                <p className="text-gray-500 mb-4">
                                    {searchTerm || statusFilter !== 'all' || roleFilter !== 'all'
                                        ? 'لطفاً فیلترهای جستجو را تغییر دهید'
                                        : 'هنوز هیچ کارمندی اضافه نشده است'}
                                </p>
                                {!searchTerm && statusFilter === 'all' && roleFilter === 'all' && (
                                    <Link
                                        href={route('transport.staff.create')}
                                        className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                                    >
                                        <FaUserPlus className="w-4 h-4 ml-2" />
                                        افزودن اولین کارمند
                                    </Link>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Delete Confirmation Modal */}
            <ReusableModal
                isOpen={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                title="تایید حذف کارمند"
                type="warning"
                size="md"
            >
                <div className="text-center">
                    <div className="mb-4">
                        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                            <FaTrash className="h-6 w-6 text-red-600" />
                        </div>
                        <p className="text-gray-700 text-lg mb-2">
                            آیا مطمئن هستید که می‌خواهید این کارمند را حذف کنید؟
                        </p>
                        <p className="text-gray-500 text-sm">
                            {staffToDelete?.fullname || staffToDelete?.name} (@{staffToDelete?.username})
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
                            onClick={confirmDelete}
                            className="px-6 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500"
                        >
                            حذف کارمند
                        </button>
                    </div>
                </div>
            </ReusableModal>

            {/* Staff Details Modal */}
            <ReusableModal
                isOpen={showStaffModal}
                onClose={() => setShowStaffModal(false)}
                title="جزئیات کارمند"
                type="info"
                size="lg"
            >
                {selectedStaff && (
                    <div className="space-y-6">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                                <span className="text-white text-xl font-bold">
                                    {selectedStaff.fullname?.charAt(0)?.toUpperCase() || selectedStaff.name?.charAt(0)?.toUpperCase() || 'S'}
                                </span>
                            </div>
                            <div>
                                <h3 className="text-xl font-semibold text-gray-900">
                                    {selectedStaff.fullname || selectedStaff.name}
                                </h3>
                                <p className="text-gray-600">@{selectedStaff.username}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">ایمیل</label>
                                <p className="text-gray-900">{selectedStaff.email}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">نقش</label>
                                <div className="mt-1">
                                    {getRoleBadge(selectedStaff.role)}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">وضعیت</label>
                                <div className="mt-1 flex items-center space-x-2 space-x-reverse">
                                    {getStatusIcon(selectedStaff.status)}
                                    {getStatusBadge(selectedStaff.status)}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">آخرین ورود</label>
                                <p className="text-gray-900">
                                    {selectedStaff.last_login_at ? new Date(selectedStaff.last_login_at).toLocaleDateString('fa-IR') : 'هرگز'}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ ایجاد</label>
                                <p className="text-gray-900">
                                    {new Date(selectedStaff.created_at).toLocaleDateString('fa-IR')}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ به‌روزرسانی</label>
                                <p className="text-gray-900">
                                    {new Date(selectedStaff.updated_at).toLocaleDateString('fa-IR')}
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </ReusableModal>

            {/* Status Update Modal */}
            <ReusableModal
                isOpen={showStatusModal}
                onClose={() => setShowStatusModal(false)}
                title="تغییر وضعیت کارمند"
                type="info"
                size="md"
            >
                {staffToUpdate && (
                    <div className="text-center">
                        <div className="mb-6">
                            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 mb-4">
                                {getStatusIcon(staffToUpdate.status)}
                            </div>
                            <p className="text-gray-700 text-lg mb-2">
                                تغییر وضعیت کارمند
                            </p>
                            <p className="text-gray-500 text-sm">
                                {staffToUpdate.fullname || staffToUpdate.name} (@{staffToUpdate.username})
                            </p>
                        </div>

                        <div className="space-y-3">
                            <button
                                onClick={() => updateStatus('active')}
                                className={`w-full px-4 py-3 rounded-lg border-2 transition-colors ${
                                    staffToUpdate.status === 'active'
                                        ? 'border-green-500 bg-green-50 text-green-700'
                                        : 'border-gray-200 hover:border-green-300 hover:bg-green-50'
                                }`}
                            >
                                <div className="flex items-center justify-center space-x-2 space-x-reverse">
                                    <FaUserCheck className="w-4 h-4" />
                                    <span>فعال</span>
                                </div>
                            </button>

                            <button
                                onClick={() => updateStatus('inactive')}
                                className={`w-full px-4 py-3 rounded-lg border-2 transition-colors ${
                                    staffToUpdate.status === 'inactive'
                                        ? 'border-gray-500 bg-gray-50 text-gray-700'
                                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                }`}
                            >
                                <div className="flex items-center justify-center space-x-2 space-x-reverse">
                                    <FaUserTimes className="w-4 h-4" />
                                    <span>غیرفعال</span>
                                </div>
                            </button>

                            <button
                                onClick={() => updateStatus('suspended')}
                                className={`w-full px-4 py-3 rounded-lg border-2 transition-colors ${
                                    staffToUpdate.status === 'suspended'
                                        ? 'border-red-500 bg-red-50 text-red-700'
                                        : 'border-gray-200 hover:border-red-300 hover:bg-red-50'
                                }`}
                            >
                                <div className="flex items-center justify-center space-x-2 space-x-reverse">
                                    <FaUserTimes className="w-4 h-4" />
                                    <span>معلق</span>
                                </div>
                            </button>
                        </div>

                        <div className="mt-6 flex justify-center space-x-3 space-x-reverse">
                            <button
                                onClick={() => setShowStatusModal(false)}
                                className="px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500"
                            >
                                انصراف
                            </button>
                        </div>
                    </div>
                )}
            </ReusableModal>
        </TransportOperatorLayout>
    );
}


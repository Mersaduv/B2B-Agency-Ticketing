import { Head, Link, useForm, router } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import { useState } from 'react';
import { FaUserPlus, FaEdit, FaTrash, FaEye, FaSearch, FaUserCheck, FaUserTimes, FaUsers, FaBuilding } from 'react-icons/fa';
import ReusableModal from '@/Components/ReusableModal';

export default function UserManagementIndex({ users, staff, agency }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [roleFilter, setRoleFilter] = useState('all');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [userToDelete, setUserToDelete] = useState(null);
    const [showUserModal, setShowUserModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [userToUpdate, setUserToUpdate] = useState(null);

    const { delete: destroy, put } = useForm();

    // Combine all staff (including users) into a single array
    const allStaff = [
        ...users,
        ...staff
    ];

    // Filter staff based on search and filters
    const filteredStaff = allStaff.filter(member => {
        const matchesSearch = member.fullname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            member.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            member.email?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = statusFilter === 'all' || member.status === statusFilter;
        const matchesRole = roleFilter === 'all' || member.role === roleFilter;

        return matchesSearch && matchesStatus && matchesRole;
    });

    const handleDeleteUser = (user) => {
        setUserToDelete(user);
        setShowDeleteModal(true);
    };

    const confirmDelete = () => {
        if (userToDelete) {
            const routeName = userToDelete.role === 'user' ? 'agency.users.destroy' : 'agency.staff.destroy';
            destroy(route(routeName, userToDelete.id), {
                onSuccess: () => {
                    setShowDeleteModal(false);
                    setUserToDelete(null);
                }
            });
        }
    };

    const handleViewUser = (user) => {
        setSelectedUser(user);
        setShowUserModal(true);
    };

    const handleStatusChange = (user) => {
        setUserToUpdate(user);
        setShowStatusModal(true);
    };

    const updateStatus = (newStatus) => {
        if (userToUpdate) {
            const routeName = userToUpdate.type === 'user' ? 'agency.users.update' : 'agency.staff.update-status';
            put(route(routeName, userToUpdate.id), {
                status: newStatus,
                onSuccess: () => {
                    setShowStatusModal(false);
                    setUserToUpdate(null);
                }
            });
        }
    };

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
            user: 'bg-gray-100 text-gray-800',
            agency_agent: 'bg-blue-100 text-blue-800',
            agency_counter: 'bg-purple-100 text-purple-800',
            agency_manager: 'bg-green-100 text-green-800',
        };
        const roleLabels = {
            user: 'کاربر عادی',
            agency_agent: 'کارمند آژانس',
            agency_counter: 'صندوق‌دار',
            agency_manager: 'مدیر آژانس',
        };
        return (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${roleClasses[role]}`}>
                {roleLabels[role]}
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

    const getEditRoute = (member) => {
        return member.role === 'user' ? route('agency.users.edit', member.id) : route('agency.staff.edit', member.id);
    };

    return (
        <AgencyLayout>
            <Head title="مدیریت کارکنان" />

            <div className="py-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex justify-between items-center">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">مدیریت کارکنان</h1>
                                <p className="mt-2 text-gray-600">مدیریت کامل کاربران و کارکنان آژانس</p>
                            </div>
                            <Link
                                href={route('agency.staff.create')}
                                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                            >
                                <FaUserPlus className="w-4 h-4 ml-2" />
                                افزودن کارمند
                            </Link>
                        </div>
                    </div>

                    {/* Statistics Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                                    <FaUsers className="w-6 h-6 text-blue-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">کل کارکنان</p>
                                    <p className="text-2xl font-bold text-gray-900">{allStaff.length}</p>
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
                                        {allStaff.filter(s => s.status === 'active').length}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                                    <FaBuilding className="w-6 h-6 text-purple-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">صندوق‌داران</p>
                                    <p className="text-2xl font-bold text-gray-900">
                                        {allStaff.filter(s => s.role === 'agency_counter').length}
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
                                    <p className="text-sm font-medium text-gray-600">غیرفعال/معلق</p>
                                    <p className="text-2xl font-bold text-gray-900">
                                        {allStaff.filter(s => s.status !== 'active').length}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Filters and Search */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            {/* Search */}
                            <div className="relative">
                                <FaSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                                <input
                                    type="text"
                                    placeholder="جستجو در نام، نام کاربری یا ایمیل..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full pr-10 pl-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                                />
                            </div>

                            {/* Status Filter */}
                            <select
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="all">همه وضعیت‌ها</option>
                                <option value="active">فعال</option>
                                <option value="inactive">غیرفعال</option>
                                <option value="suspended">معلق</option>
                            </select>

                            {/* Role Filter */}
                            <select
                                value={roleFilter}
                                onChange={(e) => setRoleFilter(e.target.value)}
                                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="all">همه نقش‌ها</option>
                                <option value="user">کاربر عادی</option>
                                <option value="agency_agent">کارمند آژانس</option>
                                <option value="agency_counter">صندوق‌دار</option>
                                <option value="agency_manager">مدیر آژانس</option>
                            </select>

                            {/* Clear Filters */}
                            <button
                                onClick={() => {
                                    setSearchTerm('');
                                    setStatusFilter('all');
                                    setRoleFilter('all');
                                }}
                                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
                            >
                                پاک کردن فیلترها
                            </button>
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
                                                        onClick={() => handleViewUser(member)}
                                                        className="text-blue-600 hover:text-blue-900 p-1 rounded"
                                                        title="مشاهده جزئیات"
                                                    >
                                                        <FaEye className="w-4 h-4" />
                                                    </button>
                                                    <Link
                                                        href={getEditRoute(member)}
                                                        className="text-green-600 hover:text-green-900 p-1 rounded"
                                                        title="ویرایش"
                                                    >
                                                        <FaEdit className="w-4 h-4" />
                                                    </Link>
                                                    {member.role !== 'user' && (
                                                        <button
                                                            onClick={() => handleStatusChange(member)}
                                                            className="text-yellow-600 hover:text-yellow-900 p-1 rounded"
                                                            title="تغییر وضعیت"
                                                        >
                                                            {getStatusIcon(member.status)}
                                                        </button>
                                                    )}
                                                    <button
                                                        onClick={() => handleDeleteUser(member)}
                                                        className="text-red-600 hover:text-red-900 p-1 rounded"
                                                        title="حذف"
                                                    >
                                                        <FaTrash className="w-4 h-4" />
                                                    </button>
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
                                        href={route('agency.staff.create')}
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
                title={`تایید حذف ${userToDelete?.role === 'user' ? 'کاربر' : 'کارمند'}`}
                type="warning"
                size="md"
            >
                <div className="text-center">
                    <div className="mb-4">
                        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                            <FaTrash className="h-6 w-6 text-red-600" />
                        </div>
                        <p className="text-gray-700 text-lg mb-2">
                            آیا مطمئن هستید که می‌خواهید این {userToDelete?.role === 'user' ? 'کاربر' : 'کارمند'} را حذف کنید؟
                        </p>
                        <p className="text-gray-500 text-sm">
                            {userToDelete?.fullname || userToDelete?.name} (@{userToDelete?.username})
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
                            حذف {userToDelete?.role === 'user' ? 'کاربر' : 'کارمند'}
                        </button>
                    </div>
                </div>
            </ReusableModal>

            {/* User Details Modal */}
            <ReusableModal
                isOpen={showUserModal}
                onClose={() => setShowUserModal(false)}
                title={`جزئیات ${selectedUser?.role === 'user' ? 'کاربر' : 'کارمند'}`}
                type="info"
                size="lg"
            >
                {selectedUser && (
                    <div className="space-y-6">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                                <span className="text-white text-xl font-bold">
                                    {selectedUser.fullname?.charAt(0)?.toUpperCase() || selectedUser.name?.charAt(0)?.toUpperCase() || 'S'}
                                </span>
                            </div>
                            <div>
                                <h3 className="text-xl font-semibold text-gray-900">
                                    {selectedUser.fullname || selectedUser.name}
                                </h3>
                                <p className="text-gray-600">@{selectedUser.username}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">ایمیل</label>
                                <p className="text-gray-900">{selectedUser.email}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">نقش</label>
                                <div className="mt-1">
                                    {getRoleBadge(selectedUser.role)}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">وضعیت</label>
                                <div className="mt-1 flex items-center space-x-2 space-x-reverse">
                                    {getStatusIcon(selectedUser.status)}
                                    {getStatusBadge(selectedUser.status)}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">آخرین ورود</label>
                                <p className="text-gray-900">
                                    {selectedUser.last_login_at ? new Date(selectedUser.last_login_at).toLocaleDateString('fa-IR') : 'هرگز'}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ ایجاد</label>
                                <p className="text-gray-900">
                                    {new Date(selectedUser.created_at).toLocaleDateString('fa-IR')}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ به‌روزرسانی</label>
                                <p className="text-gray-900">
                                    {new Date(selectedUser.updated_at).toLocaleDateString('fa-IR')}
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
                {userToUpdate && (
                    <div className="text-center">
                        <div className="mb-6">
                            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 mb-4">
                                {getStatusIcon(userToUpdate.status)}
                            </div>
                            <p className="text-gray-700 text-lg mb-2">
                                تغییر وضعیت کارمند
                            </p>
                            <p className="text-gray-500 text-sm">
                                {userToUpdate.fullname || userToUpdate.name} (@{userToUpdate.username})
                            </p>
                        </div>

                        <div className="space-y-3">
                            <button
                                onClick={() => updateStatus('active')}
                                className={`w-full px-4 py-3 rounded-lg border-2 transition-colors ${
                                    userToUpdate.status === 'active'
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
                                    userToUpdate.status === 'inactive'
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
                                    userToUpdate.status === 'suspended'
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
        </AgencyLayout>
    );
}

import { Head, Link, useForm, router } from '@inertiajs/react';
import { formatDate, formatTime, formatDateTime } from '@/Utils/formatters';
import AgencyLayout from '@/Layouts/AgencyLayout';
import { useState } from 'react';
import { FaUserPlus, FaEdit, FaTrash, FaEye, FaUserCheck, FaUserTimes, FaUsers, FaBuilding, FaCog, FaCheckCircle } from 'react-icons/fa';
import ReusableModal from '@/Components/ReusableModal';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSelect from '@/Components/FilterSelect';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import PageActionButton from '@/Components/PageActionButton';
import ModernPagination from '@/Components/ModernPagination';

export default function UserManagementIndex({ users = { data: [] }, staff = { data: [] }, agency, filters = {} }) {
    const userItems = Array.isArray(users) ? users : users?.data || [];
    const staffItems = Array.isArray(staff) ? staff : staff?.data || [];
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState('');
    const [roleFilter, setRoleFilter] = useState('');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [userToDelete, setUserToDelete] = useState(null);
    const [showUserModal, setShowUserModal] = useState(false);
    const [selectedUser, setSelectedUser] = useState(null);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [userToUpdate, setUserToUpdate] = useState(null);

    const { delete: destroy, put } = useForm();

    const statusOptions = [
        { value: 'active', label: 'فعال' },
        { value: 'inactive', label: 'غیرفعال' },
        { value: 'suspended', label: 'معلق' },
    ];

    const roleOptions = [
        { value: 'user', label: 'کاربر عادی' },
        { value: 'agency_agent', label: 'کارمند آژانس' },
        { value: 'agency_counter', label: 'صندوق‌دار' },
        { value: 'agency_manager', label: 'مدیر آژانس' },
    ];

    const activeFilterCount = [statusFilter, roleFilter].filter((v) => v && v !== 'all').length;

    // Combine current pages
    const allStaff = [
        ...userItems,
        ...staffItems,
    ];

    // Filter staff based on search and filters
    const filteredStaff = allStaff.filter(member => {
        const matchesSearch = member.fullname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            member.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            member.email?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = !statusFilter || statusFilter === 'all' || member.status === statusFilter;
        const matchesRole = !roleFilter || roleFilter === 'all' || member.role === roleFilter;

        return matchesSearch && matchesStatus && matchesRole;
    });

    const resetFilters = () => {
        setStatusFilter('');
        setRoleFilter('');
    };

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

            <ListPage>
                <ListPageHeader
                    title="مدیریت کارکنان"
                    description="مدیریت کامل کاربران و کارکنان آژانس"
                    actions={
                        <PageActionButton href={route('agency.staff.create')} icon={FaUserPlus}>
                            افزودن کارمند
                        </PageActionButton>
                    }
                />

                <StatsGrid>
                    <StatCard title="کل کارکنان" value={allStaff.length} icon={FaUsers} color="blue" />
                    <StatCard title="کارکنان فعال" value={allStaff.filter(s => s.status === 'active').length} icon={FaUserCheck} color="green" />
                    <StatCard title="صندوق‌داران" value={allStaff.filter(s => s.role === 'agency_counter').length} icon={FaBuilding} color="purple" />
                    <StatCard title="غیرفعال/معلق" value={allStaff.filter(s => s.status !== 'active').length} icon={FaUserTimes} color="yellow" />
                </StatsGrid>

                    {/* Advanced Filters */}
                    <AdvancedFilter
                        searchValue={searchTerm}
                        onSearchChange={setSearchTerm}
                        searchPlaceholder="جستجو در نام، نام کاربری یا ایمیل..."
                        onReset={resetFilters}
                        resultCount={filteredStaff.length}
                        activeCount={activeFilterCount}
                    >
                        <FilterSelect
                            label="وضعیت"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            options={statusOptions}
                            placeholder="همه وضعیت‌ها"
                            icon={FaCheckCircle}
                        />
                        <FilterSelect
                            label="نقش"
                            value={roleFilter}
                            onChange={(e) => setRoleFilter(e.target.value)}
                            options={roleOptions}
                            placeholder="همه نقش‌ها"
                            icon={FaCog}
                        />
                    </AdvancedFilter>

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
                                                {member.last_login_at ? formatDate(member.last_login_at) : 'هرگز'}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                {formatDate(member.created_at)}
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
                                    {searchTerm || statusFilter || roleFilter
                                        ? 'لطفاً فیلترهای جستجو را تغییر دهید'
                                        : 'هنوز هیچ کارمندی اضافه نشده است'}
                                </p>
                                {!searchTerm && !statusFilter && !roleFilter && (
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
                    <div className="flex flex-col gap-2">
                        <ModernPagination links={users?.links} meta={users?.meta || users} />
                        <ModernPagination links={staff?.links} meta={staff?.meta || staff} />
                    </div>
            </ListPage>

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
                                    {selectedUser.last_login_at ? formatDate(selectedUser.last_login_at) : 'هرگز'}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ ایجاد</label>
                                <p className="text-gray-900">
                                    {formatDate(selectedUser.created_at)}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ به‌روزرسانی</label>
                                <p className="text-gray-900">
                                    {formatDate(selectedUser.updated_at)}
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

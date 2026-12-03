import { Head, Link, useForm } from '@inertiajs/react';
import { formatDate, formatTime, formatDateTime } from '@/Utils/formatters';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FaUserPlus, FaEdit, FaTrash, FaEye, FaUserCheck, FaUserTimes, FaEllipsisV } from 'react-icons/fa';
import ReusableModal from '@/Components/ReusableModal';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSelect from '@/Components/FilterSelect';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import PageActionButton from '@/Components/PageActionButton';
import ModernPagination from '@/Components/ModernPagination';
import { asList, paginationLinks, paginationMeta } from '@/Utils/pageList';

export default function StaffIndex({ staff = { data: [] }, company, filters = {}, stats = {} }) {
    const staffItems = asList(staff);
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [roleFilter, setRoleFilter] = useState(filters.role || 'all');
    const [openDropdown, setOpenDropdown] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [staffToDelete, setStaffToDelete] = useState(null);
    const [showStaffModal, setShowStaffModal] = useState(false);
    const [selectedStaff, setSelectedStaff] = useState(null);
    const [showStatusModal, setShowStatusModal] = useState(false);
    const [staffToUpdate, setStaffToUpdate] = useState(null);
    const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0, width: 0 });
    const [dropdownDirection, setDropdownDirection] = useState('bottom');
    const buttonRefs = useRef({});

    const { delete: destroy, put } = useForm();

    // Filter current page (server paginated)
    const filteredStaff = staffItems.filter(member => {
        const matchesSearch = member.fullname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            member.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            member.email?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = statusFilter === 'all' || member.status === statusFilter;
        const matchesRole = roleFilter === 'all' || member.role === roleFilter;

        return matchesSearch && matchesStatus && matchesRole;
    });

    const statusOptions = [
        { value: 'active', label: 'فعال' },
        { value: 'inactive', label: 'غیرفعال' },
    ];

    const roleOptions = [
        { value: 'transport_admin', label: 'مدیر حمل‌ونقل' },
        { value: 'transport_manager', label: 'مدیر عملیات' },
        { value: 'transport_staff', label: 'کارمند' },
    ];

    const activeFilterCount = [
        statusFilter !== 'all' ? statusFilter : '',
        roleFilter !== 'all' ? roleFilter : '',
    ].filter(Boolean).length;

    const resetFilters = () => {
        setSearchTerm('');
        setStatusFilter('all');
        setRoleFilter('all');
    };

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

    const calculateDropdownPosition = (buttonElement) => {
        if (!buttonElement) return { x: 0, y: 0, width: 0, direction: 'bottom' };

        const rect = buttonElement.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const dropdownHeight = 120; // Approximate dropdown height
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

    const handleDropdownToggle = (staffId, event) => {
        const newDropdownState = openDropdown === staffId ? null : staffId;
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

    const getStatusBadge = (status) => {
        const statusClasses = {
            active: 'bg-green-100 text-green-800',
            inactive: 'bg-gray-100 text-gray-800',
        };
        const statusLabels = {
            active: 'فعال',
            inactive: 'غیرفعال',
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
            default:
                return <FaUserTimes className="w-4 h-4 text-gray-600" />;
        }
    };

    return (
        <TransportOperatorLayout title="مدیریت کارکنان">
            <Head title="مدیریت کارکنان" />

            <ListPage>
                <ListPageHeader
                    title="مدیریت کارکنان"
                    description="مدیریت کارکنان و دسترسی‌های شرکت حمل‌ونقل"
                    actions={
                        <PageActionButton href={route('transport.staff.create')} icon={FaUserPlus}>
                            افزودن کارمند جدید
                        </PageActionButton>
                    }
                />

                <StatsGrid>
                    <StatCard title="کل کارکنان" value={stats.total ?? staff?.total ?? staffItems.length} icon={FaUserCheck} color="blue" />
                    <StatCard title="کارکنان فعال" value={stats.active ?? 0} icon={FaUserCheck} color="green" />
                    <StatCard title="مدیران عملیات" value={stats.managers ?? 0} icon={FaUserCheck} color="purple" />
                    <StatCard title="کارکنان غیرفعال" value={stats.inactive ?? 0} icon={FaUserTimes} color="yellow" />
                </StatsGrid>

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
                            value={statusFilter === 'all' ? '' : statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value || 'all')}
                            options={statusOptions}
                            placeholder="همه وضعیت‌ها"
                            icon={FaUserCheck}
                        />
                        <FilterSelect
                            label="نقش"
                            value={roleFilter === 'all' ? '' : roleFilter}
                            onChange={(e) => setRoleFilter(e.target.value || 'all')}
                            options={roleOptions}
                            placeholder="همه نقش‌ها"
                            icon={FaUserTimes}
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
                                                        onClick={() => handleViewStaff(member)}
                                                        className="text-blue-600 hover:text-blue-900 p-1 rounded"
                                                        title="مشاهده"
                                                    >
                                                        <FaEye className="w-4 h-4" />
                                                    </button>

                                                    <button
                                                        ref={(el) => buttonRefs.current[member.id] = el}
                                                        onClick={(e) => handleDropdownToggle(member.id, e)}
                                                        className="text-gray-600 hover:text-gray-900 p-1 rounded"
                                                        title="عملیات بیشتر"
                                                    >
                                                        <FaEllipsisV className="w-4 h-4" />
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
                    <ModernPagination links={paginationLinks(staff)} meta={paginationMeta(staff)} />
            </ListPage>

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
                            href={route('transport.staff.edit', openDropdown)}
                            className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                            onClick={() => setOpenDropdown(null)}
                        >
                            <FaEdit className="w-4 h-4 ml-3" />
                            ویرایش
                        </Link>
                        <button
                            onClick={() => {
                                const member = filteredStaff.find(s => s.id === openDropdown);
                                if (member) {
                                    handleDeleteStaff(member);
                                    setOpenDropdown(null);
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
                                    {selectedStaff.last_login_at ? formatDate(selectedStaff.last_login_at) : 'هرگز'}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ ایجاد</label>
                                <p className="text-gray-900">
                                    {formatDate(selectedStaff.created_at)}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ به‌روزرسانی</label>
                                <p className="text-gray-900">
                                    {formatDate(selectedStaff.updated_at)}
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


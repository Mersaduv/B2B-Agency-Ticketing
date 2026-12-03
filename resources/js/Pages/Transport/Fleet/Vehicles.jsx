import { Head, Link, useForm } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FaTruck, FaPlus, FaEdit, FaTrash, FaEye, FaEllipsisV, FaCheckCircle, FaExclamationTriangle, FaClock, FaUser } from 'react-icons/fa';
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

export default function FleetVehicles({ vehicles = { data: [] }, flash, filters = {}, stats = {} }) {
    const vehicleItems = asList(vehicles);
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [typeFilter, setTypeFilter] = useState(filters.bus_type || 'all');
    const [openDropdown, setOpenDropdown] = useState(null);
    const [dropdownDirection, setDropdownDirection] = useState('down');
    const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0 });
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [vehicleToDelete, setVehicleToDelete] = useState(null);
    const [showVehicleModal, setShowVehicleModal] = useState(false);
    const [selectedVehicle, setSelectedVehicle] = useState(null);

    const { delete: destroy } = useForm();

    // Filter current page (server already paginated; keep local refine for UX)
    const filteredVehicles = vehicleItems.filter(vehicle => {
        const matchesSearch = vehicle.bus_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            vehicle.model?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            vehicle.bus_type?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = statusFilter === 'all' || vehicle.status === statusFilter;
        const matchesType = typeFilter === 'all' || vehicle.bus_type === typeFilter;

        return matchesSearch && matchesStatus && matchesType;
    });

    const statusOptions = [
        { value: 'active', label: 'فعال' },
        { value: 'maintenance', label: 'در حال تعمیر' },
        { value: 'inactive', label: 'غیرفعال' },
    ];

    const typeOptions = Array.from(new Set(vehicleItems.map(v => v.bus_type).filter(Boolean))).map(type => ({
        value: type,
        label: type,
    }));

    const activeFilterCount = [
        statusFilter !== 'all' ? statusFilter : '',
        typeFilter !== 'all' ? typeFilter : '',
    ].filter(Boolean).length;

    const resetFilters = () => {
        setSearchTerm('');
        setStatusFilter('all');
        setTypeFilter('all');
    };

    const handleDeleteVehicle = (vehicle) => {
        setVehicleToDelete(vehicle);
        setShowDeleteModal(true);
    };

    const confirmDelete = () => {
        if (vehicleToDelete) {
            destroy(route('transport.fleet.vehicles.destroy', vehicleToDelete.id), {
                onSuccess: () => {
                    setShowDeleteModal(false);
                    setVehicleToDelete(null);
                }
            });
        }
    };

    const handleViewVehicle = (vehicle) => {
        setSelectedVehicle(vehicle);
        setShowVehicleModal(true);
    };

    const calculateDropdownDirection = (buttonElement) => {
        if (!buttonElement) return 'down';

        const rect = buttonElement.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const dropdownHeight = 128;
        const spaceBelow = viewportHeight - rect.bottom;
        const spaceAbove = rect.top;

        if (spaceBelow < dropdownHeight && spaceAbove > dropdownHeight) {
            return 'up';
        }

        return 'down';
    };

    const handleDropdownOpen = (e, vehicle) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const direction = calculateDropdownDirection(e.currentTarget);

        setDropdownPosition({
            x: rect.left,
            y: direction === 'up' ? rect.top - 8 : rect.bottom + 8
        });
        setDropdownDirection(direction);
        setOpenDropdown(vehicle.id);
    };

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (openDropdown && !event.target.closest('.dropdown-trigger') && !event.target.closest('.dropdown-menu')) {
                setOpenDropdown(null);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [openDropdown]);

    const vehicleStats = [
        { title: 'کل اتوبوس‌ها', value: stats.total ?? vehicles?.total ?? vehicleItems.length, color: 'blue' },
        { title: 'اتوبوس‌های فعال', value: stats.active ?? 0, color: 'green' },
        { title: 'در حال تعمیر', value: stats.maintenance ?? 0, color: 'yellow' },
        { title: 'غیرفعال', value: Math.max(0, (stats.total ?? 0) - (stats.active ?? 0) - (stats.maintenance ?? 0)), color: 'red' },
    ];

    const getStatusBadge = (status) => {
        const statusClasses = {
            active: 'bg-green-100 text-green-800',
            maintenance: 'bg-yellow-100 text-yellow-800',
            inactive: 'bg-gray-100 text-gray-800',
        };
        const statusLabels = {
            active: 'فعال',
            maintenance: 'در حال تعمیر',
            inactive: 'غیرفعال',
        };
        return (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusClasses[status]}`}>
                {statusLabels[status]}
            </span>
        );
    };

    const getStatusIcon = (status) => {
        switch (status) {
            case 'active':
                return <FaCheckCircle className="w-4 h-4 text-green-600" />;
            case 'maintenance':
                return <FaClock className="w-4 h-4 text-yellow-600" />;
            case 'inactive':
                return <FaExclamationTriangle className="w-4 h-4 text-gray-600" />;
            default:
                return <FaExclamationTriangle className="w-4 h-4 text-gray-600" />;
        }
    };

    return (
        <TransportOperatorLayout title="مدیریت وسایط - اتوبوس‌ها">
            <Head title="لیست اتوبوس‌ها" />

            <ListPage>
                <ListPageHeader
                    title="مدیریت اتوبوس‌ها"
                    description="مدیریت اتوبوس‌ها و وسایط شرکت"
                    actions={
                        <PageActionButton href="/transport/fleet/vehicles/create" icon={FaPlus}>
                            افزودن اتوبوس جدید
                        </PageActionButton>
                    }
                />

                <StatsGrid>
                    {vehicleStats.map((stat) => (
                        <StatCard key={stat.title} title={stat.title} value={stat.value} icon={FaTruck} color={stat.color} />
                    ))}
                </StatsGrid>

                    <AdvancedFilter
                        searchValue={searchTerm}
                        onSearchChange={setSearchTerm}
                        searchPlaceholder="جستجو در شماره، مدل یا نوع اتوبوس..."
                        onReset={resetFilters}
                        resultCount={filteredVehicles.length}
                        activeCount={activeFilterCount}
                    >
                        <FilterSelect
                            label="وضعیت"
                            value={statusFilter === 'all' ? '' : statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value || 'all')}
                            options={statusOptions}
                            placeholder="همه وضعیت‌ها"
                            icon={FaCheckCircle}
                        />
                        <FilterSelect
                            label="نوع اتوبوس"
                            value={typeFilter === 'all' ? '' : typeFilter}
                            onChange={(e) => setTypeFilter(e.target.value || 'all')}
                            options={typeOptions}
                            placeholder="همه انواع"
                            icon={FaTruck}
                        />
                    </AdvancedFilter>

                    {/* Vehicles Table */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto overflow-y-hidden">
                        <div className="">
                            <table className="w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        اتوبوس
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        نوع
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        ظرفیت
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        راننده
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        وضعیت
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        آخرین سرویس
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        عملیات
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {filteredVehicles.map((vehicle) => (
                                    <tr key={vehicle.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-lg flex items-center justify-center text-white font-semibold">
                                                    {vehicle.bus_number?.slice(-2)}
                                                </div>
                                                <div className="mr-4">
                                                    <div className="text-sm font-medium text-gray-900">
                                                        {vehicle.bus_number}
                                                    </div>
                                                    <div className="text-sm text-gray-500">
                                                        {vehicle.model}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            {vehicle.bus_type}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                            {vehicle.seat_capacity} صندلی
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <FaUser className="w-4 h-4 text-gray-400 ml-2" />
                                                <span className="text-sm text-gray-900">
                                                    {vehicle.driver_name || 'تخصیص داده نشده'}
                                                </span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                {getStatusIcon(vehicle.status)}
                                                {getStatusBadge(vehicle.status)}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {vehicle.last_service_date || 'نامشخص'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <button
                                                    onClick={() => handleViewVehicle(vehicle)}
                                                    className="text-blue-600 hover:text-blue-900 p-1 rounded"
                                                    title="مشاهده"
                                                >
                                                    <FaEye className="w-4 h-4" />
                                                </button>

                                                {/* 3-dot menu */}
                                                <div className="relative">
                                                    <button
                                                        onClick={(e) => {
                                                            if (openDropdown === vehicle.id) {
                                                                setOpenDropdown(null);
                                                            } else {
                                                                handleDropdownOpen(e, vehicle);
                                                            }
                                                        }}
                                                        className="dropdown-trigger text-gray-600 hover:text-gray-900 p-1 rounded"
                                                        title="عملیات بیشتر"
                                                    >
                                                        <FaEllipsisV className="w-4 h-4" />
                                                    </button>

                                                    {openDropdown === vehicle.id && createPortal(
                                                        <div
                                                            className="dropdown-menu fixed w-48 bg-white rounded-md shadow-lg z-[9999] border border-gray-200 overflow-hidden"
                                                            style={{
                                                                left: dropdownPosition.x,
                                                                top: dropdownPosition.y,
                                                            }}
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            <div className="py-1 max-h-32 overflow-y-auto">
                                                                <Link
                                                                    href={route('transport.fleet.vehicles.edit', vehicle.id)}
                                                                    className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setOpenDropdown(null);
                                                                    }}
                                                                >
                                                                    <FaEdit className="w-4 h-4 ml-3" />
                                                                    ویرایش
                                                                </Link>
                                                                <button
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleDeleteVehicle(vehicle);
                                                                        setOpenDropdown(null);
                                                                    }}
                                                                    className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                                                                >
                                                                    <FaTrash className="w-4 h-4 ml-3" />
                                                                    حذف
                                                                </button>
                                                            </div>
                                                        </div>,
                                                        document.body
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        </div>
                    </div>
                    <ModernPagination links={paginationLinks(vehicles)} meta={paginationMeta(vehicles)} />
            </ListPage>

            {/* Delete Confirmation Modal */}
            <ReusableModal
                isOpen={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                title="تایید حذف اتوبوس"
                type="warning"
                size="md"
            >
                <div className="text-center">
                    <div className="mb-4">
                        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                            <FaTrash className="h-6 w-6 text-red-600" />
                        </div>
                        <p className="text-gray-700 text-lg mb-2">
                            آیا مطمئن هستید که می‌خواهید این اتوبوس را حذف کنید؟
                        </p>
                        <p className="text-gray-500 text-sm">
                            {vehicleToDelete?.bus_number}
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
                            حذف اتوبوس
                        </button>
                    </div>
                </div>
            </ReusableModal>

            {/* Vehicle Details Modal */}
            <ReusableModal
                isOpen={showVehicleModal}
                onClose={() => setShowVehicleModal(false)}
                title="جزئیات اتوبوس"
                type="info"
                size="lg"
            >
                {selectedVehicle && (
                    <div className="space-y-6">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                                <span className="text-white text-xl font-bold">
                                    {selectedVehicle.bus_number?.slice(-2) || 'V'}
                                </span>
                            </div>
                            <div>
                                <h3 className="text-xl font-semibold text-gray-900">
                                    {selectedVehicle.bus_number}
                                </h3>
                                <p className="text-gray-600">{selectedVehicle.model}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">نوع اتوبوس</label>
                                <p className="text-gray-900">{selectedVehicle.bus_type}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">ظرفیت</label>
                                <p className="text-gray-900">{selectedVehicle.seat_capacity} صندلی</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">مدل</label>
                                <p className="text-gray-900">{selectedVehicle.model}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">وضعیت</label>
                                <div className="mt-1 flex items-center space-x-2 space-x-reverse">
                                    {getStatusIcon(selectedVehicle.status)}
                                    {getStatusBadge(selectedVehicle.status)}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">راننده</label>
                                <p className="text-gray-900">{selectedVehicle.driver_name || 'تخصیص داده نشده'}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">آخرین سرویس</label>
                                <p className="text-gray-900">{selectedVehicle.last_service_date || 'نامشخص'}</p>
                            </div>
                        </div>
                    </div>
                )}
            </ReusableModal>
        </TransportOperatorLayout>
    );
}

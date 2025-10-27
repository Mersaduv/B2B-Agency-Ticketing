import { Head, Link, useForm } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FaTruck, FaPlus, FaEdit, FaTrash, FaEye, FaWrench, FaSearch, FaFilter, FaCog, FaEllipsisV, FaCheckCircle, FaExclamationTriangle, FaClock, FaUser } from 'react-icons/fa';
import ReusableModal from '@/Components/ReusableModal';

export default function FleetVehicles({ vehicles, flash }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [typeFilter, setTypeFilter] = useState('all');
    const [showFilters, setShowFilters] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null);
    const [dropdownDirection, setDropdownDirection] = useState('down');
    const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0 });
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [vehicleToDelete, setVehicleToDelete] = useState(null);
    const [showVehicleModal, setShowVehicleModal] = useState(false);
    const [selectedVehicle, setSelectedVehicle] = useState(null);

    const { delete: destroy } = useForm();

    // Filter vehicles based on search and filters
    const filteredVehicles = vehicles.filter(vehicle => {
        const matchesSearch = vehicle.bus_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            vehicle.model?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            vehicle.bus_type?.toLowerCase().includes(searchTerm.toLowerCase());

        const matchesStatus = statusFilter === 'all' || vehicle.status === statusFilter;
        const matchesType = typeFilter === 'all' || vehicle.bus_type === typeFilter;

        return matchesSearch && matchesStatus && matchesType;
    });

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
        {
            title: 'کل اتوبوس‌ها',
            value: vehicles?.length || 0,
            color: 'from-blue-500 to-blue-600',
            bgColor: 'bg-blue-50',
            textColor: 'text-blue-600',
        },
        {
            title: 'اتوبوس‌های فعال',
            value: vehicles?.filter(v => v.status === 'active').length || 0,
            color: 'from-green-500 to-green-600',
            bgColor: 'bg-green-50',
            textColor: 'text-green-600',
        },
        {
            title: 'در حال تعمیر',
            value: vehicles?.filter(v => v.status === 'maintenance').length || 0,
            color: 'from-yellow-500 to-yellow-600',
            bgColor: 'bg-yellow-50',
            textColor: 'text-yellow-600',
        },
        {
            title: 'غیرفعال',
            value: vehicles?.filter(v => v.status === 'inactive').length || 0,
            color: 'from-red-500 to-red-600',
            bgColor: 'bg-red-50',
            textColor: 'text-red-600',
        },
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
        <TransportOperatorLayout title="مدیریت ناوگان - اتوبوس‌ها">
            <Head title="لیست اتوبوس‌ها" />

            <div className="py-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex justify-between items-center">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">مدیریت اتوبوس‌ها</h1>
                                <p className="mt-2 text-gray-600">مدیریت اتوبوس‌ها و ناوگان شرکت</p>
                            </div>
                            <Link
                                href="/transport/fleet/vehicles/create"
                                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                            >
                                <FaPlus className="w-4 h-4 ml-2" />
                                افزودن اتوبوس جدید
                            </Link>
                        </div>
                    </div>

                    {/* Statistics Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                        {vehicleStats.map((stat, index) => (
                            <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                                <div className="flex items-center">
                                    <div className={`w-12 h-12 ${stat.bgColor} rounded-lg flex items-center justify-center`}>
                                        <FaTruck className={`h-6 w-6 ${stat.textColor}`} />
                                    </div>
                                    <div className="mr-4">
                                        <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                                        <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                                    {/* Filter Toggle Button */}
                    {!showFilters && (
                        <div className="mb-6 w-full">
                            <button
                                onClick={() => setShowFilters(true)}
                                className="inline-flex w-full items-center px-6 py-3 bg-gradient-to-r from-blue-50 to-blue-50 border border-blue-200 rounded-xl hover:from-blue-100 hover:to-blue-100 hover:border-blue-300 transition-all duration-300 shadow-sm hover:shadow-md"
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
                                    >
                                        <FaCog className={`h-4 w-4 transition-transform duration-300 ${showFilters ? 'rotate-45' : 'rotate-0'}`} />
                                    </button>
                                </div>
                            </div>

                            {/* Filter Content */}
                            <div className="p-6">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    {/* Search Field */}
                                    <div className="space-y-2">
                                        <div className="relative group">
                                            <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                                                <FaSearch className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                                            </div>
                                            <input
                                                type="text"
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                placeholder="جستجو در شماره، مدل یا نوع اتوبوس..."
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400"
                                            />
                                        </div>
                                    </div>

                                    {/* Status Filter */}
                                    <div className="space-y-2">
                                        <div className="relative">
                                            <select
                                                value={statusFilter}
                                                onChange={(e) => setStatusFilter(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer"
                                            >
                                                <option value="all">همه وضعیت‌ها</option>
                                                <option value="active">فعال</option>
                                                <option value="maintenance">در حال تعمیر</option>
                                                <option value="inactive">غیرفعال</option>
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaCheckCircle className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Type Filter */}
                                    <div className="space-y-2">
                                        <div className="relative">
                                            <select
                                                value={typeFilter}
                                                onChange={(e) => setTypeFilter(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer"
                                            >
                                                <option value="all">همه انواع</option>
                                                {Array.from(new Set(vehicles.map(v => v.bus_type))).map(type => (
                                                    <option key={type} value={type}>{type}</option>
                                                ))}
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaTruck className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Filter Actions */}
                                <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-200">
                                    <button
                                        onClick={() => {
                                            setSearchTerm('');
                                            setStatusFilter('all');
                                            setTypeFilter('all');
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
                                {vehicles?.map((vehicle) => (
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
                                                                <Link
                                                                    href={`/transport/fleet/maintenance?vehicle=${vehicle.id}`}
                                                                    className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setOpenDropdown(null);
                                                                    }}
                                                                >
                                                                    <FaWrench className="w-4 h-4 ml-3" />
                                                                    تعمیرات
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
                </div>
            </div>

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

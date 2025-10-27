import { Head, Link, useForm, router } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FaUser, FaPlus, FaEdit, FaTrash, FaEye, FaSearch, FaFilter, FaCog, FaEllipsisV, FaCheckCircle, FaExclamationTriangle, FaClock, FaIdCard, FaPhone, FaEnvelope, FaGraduationCap } from 'react-icons/fa';
import ReusableModal from '@/Components/ReusableModal';
import { formatDate } from '@/Utils/formatters';

export default function FleetDrivers({ drivers, flash }) {
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [experienceFilter, setExperienceFilter] = useState('all');
    const [showFilters, setShowFilters] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null);
    const [dropdownDirection, setDropdownDirection] = useState('down');
    const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0 });
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [driverToDelete, setDriverToDelete] = useState(null);
    const [showDriverModal, setShowDriverModal] = useState(false);
    const [selectedDriver, setSelectedDriver] = useState(null);

    const { delete: destroy } = useForm();

    // Filter drivers based on search and filters
    const filteredDrivers = drivers.filter(driver => {
        const matchesSearch = driver.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            driver.phone?.includes(searchTerm) ||
                            driver.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            driver.license_number?.includes(searchTerm) ||
                            driver.national_id?.includes(searchTerm);

        const matchesStatus = statusFilter === 'all' || driver.status === statusFilter;

        let matchesExperience = true;
        if (experienceFilter !== 'all') {
            switch (experienceFilter) {
                case 'expert':
                    matchesExperience = driver.experience_years >= 10;
                    break;
                case 'experienced':
                    matchesExperience = driver.experience_years >= 5 && driver.experience_years < 10;
                    break;
                case 'intermediate':
                    matchesExperience = driver.experience_years >= 2 && driver.experience_years < 5;
                    break;
                case 'beginner':
                    matchesExperience = driver.experience_years < 2;
                    break;
            }
        }

        return matchesSearch && matchesStatus && matchesExperience;
    });

    const handleDeleteDriver = (driver) => {
        setDriverToDelete(driver);
        setShowDeleteModal(true);
    };

    const confirmDelete = () => {
        if (driverToDelete) {
            destroy(route('transport.fleet.drivers.destroy', driverToDelete.id), {
                onSuccess: () => {
                    setShowDeleteModal(false);
                    setDriverToDelete(null);
                }
            });
        }
    };

    const handleViewDriver = (driver) => {
        setSelectedDriver(driver);
        setShowDriverModal(true);
    };

    const calculateDropdownDirection = (buttonElement) => {
        if (!buttonElement) return 'down';

        const rect = buttonElement.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const dropdownHeight = 128; // Approximate height of dropdown (max-h-32 = 8rem = 128px)
        const spaceBelow = viewportHeight - rect.bottom;
        const spaceAbove = rect.top;

        // If there's not enough space below but enough space above, open upward
        if (spaceBelow < dropdownHeight && spaceAbove > dropdownHeight) {
            return 'up';
        }

        return 'down';
    };

    const handleDropdownOpen = (e, driver) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const direction = calculateDropdownDirection(e.currentTarget);

        setDropdownPosition({
            x: rect.left,
            y: direction === 'up' ? rect.top - 8 : rect.bottom + 8
        });
        setDropdownDirection(direction);
        setOpenDropdown(driver.id);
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

    const getStatusIcon = (status) => {
        switch (status) {
            case 'active':
                return <FaCheckCircle className="w-4 h-4 text-green-600" />;
            case 'inactive':
                return <FaExclamationTriangle className="w-4 h-4 text-gray-600" />;
            default:
                return <FaExclamationTriangle className="w-4 h-4 text-gray-600" />;
        }
    };

    const getExperienceLevel = (years) => {
        if (years >= 5) return { level: 'با تجربه', color: 'text-blue-600 bg-blue-50' };
        if (years >= 2) return { level: 'متوسط', color: 'text-green-600 bg-green-50' };
        return { level: 'تازه کار', color: 'text-yellow-600 bg-yellow-50' };
    };

    const isLicenseExpiring = (expiryDate) => {
        const expiry = new Date(expiryDate);
        const now = new Date();
        const diffTime = expiry - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays <= 30 && diffDays >= 0;
    };

    const isLicenseExpired = (expiryDate) => {
        const expiry = new Date(expiryDate);
        const now = new Date();
        return expiry < now;
    };

    const driverStats = [
        {
            title: 'کل رانندگان',
            value: drivers?.length || 0,
            bgColor: 'bg-blue-50',
            textColor: 'text-blue-600',
            icon: <FaUser className="w-6 h-6" />
        },
        {
            title: 'رانندگان فعال',
            value: drivers?.filter(d => d.status === 'active').length || 0,
            bgColor: 'bg-blue-50',
            textColor: 'text-blue-600',
            icon: <FaCheckCircle className="w-6 h-6" />
        },
        {
            title: 'رانندگان غیرفعال',
            value: drivers?.filter(d => d.status === 'inactive').length || 0,
            bgColor: 'bg-red-50',
            textColor: 'text-red-600',
            icon: <FaExclamationTriangle className="w-6 h-6" />
        },
        {
            title: 'رانندگان با تجربه بالا',
            value: drivers?.filter(d => d.experience_years >= 5).length || 0,
            bgColor: 'bg-purple-50',
            textColor: 'text-purple-600',
            icon: <FaGraduationCap className="w-6 h-6" />
        },
    ];

    return (
        <TransportOperatorLayout title="مدیریت ناوگان - رانندگان">
            <Head title="لیست رانندگان" />

            <div className="py-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex justify-between items-center">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">مدیریت رانندگان</h1>
                                <p className="mt-2 text-gray-600">مدیریت رانندگان و اطلاعات ناوگان شرکت</p>
                            </div>
                            <Link
                                href="/transport/fleet/drivers/create"
                                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
                            >
                                <FaPlus className="w-4 h-4 ml-2" />
                                افزودن راننده جدید
                            </Link>
                        </div>
                    </div>

                    {/* Statistics Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                        {driverStats.map((stat, index) => (
                            <div key={index} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                                <div className="flex items-center">
                                    <div className={`w-12 h-12 ${stat.bgColor} rounded-lg flex items-center justify-center`}>
                                        <div className={stat.textColor}>
                                            {stat.icon}
                                        </div>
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
                                                placeholder="جستجو در نام، شماره تماس، ایمیل یا لایسنس..."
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
                                                <option value="inactive">غیرفعال</option>
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaCheckCircle className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Experience Filter */}
                                    <div className="space-y-2">
                                        <div className="relative">
                                            <select
                                                value={experienceFilter}
                                                onChange={(e) => setExperienceFilter(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer"
                                            >
                                                <option value="all">همه سطوح تجربه</option>
                                                <option value="experienced">با تجربه (5-10 سال)</option>
                                                <option value="intermediate">متوسط (2-5 سال)</option>
                                                <option value="beginner">تازه کار (کمتر از 2 سال)</option>
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaGraduationCap className="h-4 w-4 text-gray-400" />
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
                                            setExperienceFilter('all');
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

                    {/* Drivers Table */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-x-auto overflow-y-hidden">
                        <div className="">
                            <table className="w-full divide-y divide-gray-200 ">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            راننده
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            شماره لایسنس
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            تجربه
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            تماس
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            وضعیت
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            انقضای لایسنس
                                        </th>
                                        <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                            عملیات
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200 ">
                                    {filteredDrivers.map((driver) => {
                                        const experience = getExperienceLevel(driver.experience_years);
                                        const licenseExpiring = isLicenseExpiring(driver.license_expiry);
                                        const licenseExpired = isLicenseExpired(driver.license_expiry);

                                        return (
                                            <tr key={driver.id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                                                            <span className="text-white text-sm font-bold">
                                                                {driver.name?.charAt(0)?.toUpperCase() || 'D'}
                                                            </span>
                                                        </div>
                                                        <div className="mr-4">
                                                            <div className="text-sm font-medium text-gray-900">
                                                                {driver.name}
                                                            </div>
                                                            <div className="text-sm text-gray-500">
                                                                {driver.email || 'ایمیل ثبت نشده'}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <FaIdCard className="w-4 h-4 text-gray-400 ml-2" />
                                                        <span className="text-sm text-gray-900">
                                                            {driver.license_number}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${experience.color}`}>
                                                            {experience.level}
                                                        </span>
                                                        <span className="text-sm text-gray-500 mr-2">
                                                            ({driver.experience_years} سال)
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="space-y-1">
                                                        <div className="flex items-center text-sm text-gray-900">
                                                            <FaPhone className="w-3 h-3 text-gray-400 ml-1" />
                                                            {driver.phone}
                                                        </div>
                                                        {driver.email && (
                                                            <div className="flex items-center text-sm text-gray-500">
                                                                <FaEnvelope className="w-3 h-3 text-gray-400 ml-1" />
                                                                {driver.email}
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center space-x-2 space-x-reverse">
                                                        {getStatusIcon(driver.status)}
                                                        {getStatusBadge(driver.status)}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center">
                                                        {licenseExpired ? (
                                                            <div className="flex items-center text-red-600">
                                                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                                                <span className="text-sm font-medium">منقضی شده</span>
                                                            </div>
                                                        ) : licenseExpiring ? (
                                                            <div className="flex items-center text-yellow-600">
                                                                <FaClock className="w-4 h-4 ml-1" />
                                                                <span className="text-sm font-medium">در حال انقضا</span>
                                                            </div>
                                                        ) : (
                                                            <div className="flex items-center text-green-600">
                                                                <FaCheckCircle className="w-4 h-4 ml-1" />
                                                                <span className="text-sm font-medium">معتبر</span>
                                                            </div>
                                                        )}
                                                        <div className="text-sm text-gray-500 mr-2">
                                                            {formatDate(new Date(driver.license_expiry))}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                                    <div className="flex items-center space-x-2 space-x-reverse">
                                                        <button
                                                            onClick={() => handleViewDriver(driver)}
                                                            className="text-blue-600 hover:text-blue-900 p-1 rounded"
                                                            title="مشاهده"
                                                        >
                                                            <FaEye className="w-4 h-4" />
                                                        </button>

                                                        {/* 3-dot menu */}
                                                        <div className="relative">
                                                            <button
                                                                onClick={(e) => {
                                                                    if (openDropdown === driver.id) {
                                                                        setOpenDropdown(null);
                                                                    } else {
                                                                        handleDropdownOpen(e, driver);
                                                                    }
                                                                }}
                                                                className="dropdown-trigger text-gray-600 hover:text-gray-900 p-1 rounded"
                                                                title="عملیات بیشتر"
                                                            >
                                                                <FaEllipsisV className="w-4 h-4" />
                                                            </button>

                                                            {openDropdown === driver.id && createPortal(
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
                                                                            href={route('transport.fleet.drivers.edit', driver.id)}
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
                                                                                handleDeleteDriver(driver);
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
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {filteredDrivers.length === 0 && (
                            <div className="text-center py-12">
                                <div className="text-gray-400 mb-4">
                                    <FaUser className="w-12 h-12 mx-auto" />
                                </div>
                                <h3 className="text-lg font-medium text-gray-900 mb-2">هیچ راننده‌ای یافت نشد</h3>
                                <p className="text-gray-500 mb-4">
                                    {searchTerm || statusFilter !== 'all' || experienceFilter !== 'all'
                                        ? 'لطفاً فیلترهای جستجو را تغییر دهید'
                                        : 'هنوز هیچ راننده‌ای اضافه نشده است'}
                                </p>
                                {!searchTerm && statusFilter === 'all' && experienceFilter === 'all' && (
                                    <Link
                                        href="/transport/fleet/drivers/create"
                                        className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                                    >
                                        <FaPlus className="w-4 h-4 ml-2" />
                                        افزودن اولین راننده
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
                title="تایید حذف راننده"
                type="warning"
                size="md"
            >
                <div className="text-center">
                    <div className="mb-4">
                        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                            <FaTrash className="h-6 w-6 text-red-600" />
                        </div>
                        <p className="text-gray-700 text-lg mb-2">
                            آیا مطمئن هستید که می‌خواهید این راننده را حذف کنید؟
                        </p>
                        <p className="text-gray-500 text-sm">
                            {driverToDelete?.name}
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
                            حذف راننده
                        </button>
                    </div>
                </div>
            </ReusableModal>

            {/* Driver Details Modal */}
            <ReusableModal
                isOpen={showDriverModal}
                onClose={() => setShowDriverModal(false)}
                title="جزئیات راننده"
                type="info"
                size="lg"
            >
                {selectedDriver && (
                    <div className="space-y-6">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                                <span className="text-white text-xl font-bold">
                                    {selectedDriver.name?.charAt(0)?.toUpperCase() || 'D'}
                                </span>
                            </div>
                            <div>
                                <h3 className="text-xl font-semibold text-gray-900">
                                    {selectedDriver.name}
                                </h3>
                                <p className="text-gray-600">{selectedDriver.email || 'ایمیل ثبت نشده'}</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">شماره تذکره</label>
                                <p className="text-gray-900">{selectedDriver.national_id || 'ثبت نشده'}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">شماره لایسنس</label>
                                <p className="text-gray-900">{selectedDriver.license_number}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">شماره تماس</label>
                                <p className="text-gray-900">{selectedDriver.phone}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">ایمیل</label>
                                <p className="text-gray-900">{selectedDriver.email || 'ثبت نشده'}</p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">انقضای لایسنس</label>
                                <p className="text-gray-900">
                                    {formatDate(new Date(selectedDriver.license_expiry))}
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">سطح تجربه</label>
                                <div className="mt-1">
                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getExperienceLevel(selectedDriver.experience_years).color}`}>
                                        {getExperienceLevel(selectedDriver.experience_years).level}
                                    </span>
                                    <span className="text-sm text-gray-500 mr-2">
                                        ({selectedDriver.experience_years} سال)
                                    </span>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">وضعیت</label>
                                <div className="mt-1 flex items-center space-x-2 space-x-reverse">
                                    {getStatusIcon(selectedDriver.status)}
                                    {getStatusBadge(selectedDriver.status)}
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">تاریخ عضویت</label>
                                <p className="text-gray-900">
                                    {new Date(selectedDriver.created_at).toLocaleDateString('fa-IR')}
                                </p>
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">آدرس</label>
                            <p className="text-gray-900">{selectedDriver.address}</p>
                        </div>

                        {selectedDriver.notes && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">توضیحات اضافی</label>
                                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                                    <p className="text-gray-900 whitespace-pre-wrap">{selectedDriver.notes}</p>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </ReusableModal>
        </TransportOperatorLayout>
    );
}

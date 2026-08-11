import { Head, Link, useForm, router } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FaBus, FaPlus, FaEdit, FaTrash, FaEye, FaCalendarAlt, FaClock, FaUsers, FaMapMarkerAlt, FaTicketAlt, FaSearch, FaFilter, FaSort, FaSortUp, FaSortDown, FaCog, FaEllipsisV, FaCheckCircle, FaExclamationTriangle, FaTimesCircle, FaRedo, FaExclamationCircle } from 'react-icons/fa';
import ModernPagination from '@/Components/ModernPagination';
import { useAlert, AlertContainer } from '@/Components/Alert';
import ReusableModal from '@/Components/ReusableModal';
import DatePicker from 'react-multi-date-picker';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';

// Afghan Persian locale with Afghan month names
const afghanPersianLocale = {
    name: "afghan_persian",
    months: [
        ["حمل", "حمل"],
        ["ثور", "ثور"],
        ["جوزا", "جوزا"],
        ["سرطان", "سرطان"],
        ["اسد", "اسد"],
        ["سنبله", "سنبله"],
        ["میزان", "میزان"],
        ["عقرب", "عقرب"],
        ["قوس", "قوس"],
        ["جدی", "جدی"],
        ["دلو", "دلو"],
        ["حوت", "حوت"]
    ],
    weekDays: [
        ["شنبه", "ش"],
        ["یکشنبه", "ی"],
        ["دوشنبه", "د"],
        ["سه‌شنبه", "س"],
        ["چهارشنبه", "چ"],
        ["پنج‌شنبه", "پ"],
        ["جمعه", "ج"]
    ],
    digits: ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"],
    meridiems: [
        ["قبل از ظهر", "ق.ظ"],
        ["بعد از ظهر", "ب.ظ"]
    ]
};

export default function UpcomingTrips({ trips, routes, stats, filters }) {
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [statusFilter, setStatusFilter] = useState(filters?.status || 'all');
    const [routeFilter, setRouteFilter] = useState(filters?.route || 'all');
    const [dateFromFilter, setDateFromFilter] = useState(filters?.date_from ? new Date(filters.date_from) : null);
    const [dateToFilter, setDateToFilter] = useState(filters?.date_to ? new Date(filters.date_to) : null);
    const [sortBy, setSortBy] = useState(filters?.sort_by || 'departure_date');
    const [sortOrder, setSortOrder] = useState(filters?.sort_order || 'asc');
    const [showFilters, setShowFilters] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null);
    const [dropdownPosition, setDropdownPosition] = useState({ x: 0, y: 0, width: 0 });
    const [dropdownDirection, setDropdownDirection] = useState('bottom');
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [tripToDelete, setTripToDelete] = useState(null);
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
        if (routeFilter !== 'all') params.set('route', routeFilter);

        // Handle dateFromFilter - convert to Date object if it's a DateObject from DatePicker
        if (dateFromFilter) {
            let dateFrom = dateFromFilter;
            if (dateFromFilter && typeof dateFromFilter === 'object' && 'toDate' in dateFromFilter) {
                dateFrom = dateFromFilter.toDate();
            } else if (dateFromFilter instanceof Date) {
                dateFrom = dateFromFilter;
            }
            if (dateFrom instanceof Date) {
                params.set('date_from', dateFrom.toISOString().split('T')[0]);
            }
        }

        // Handle dateToFilter - convert to Date object if it's a DateObject from DatePicker
        if (dateToFilter) {
            let dateTo = dateToFilter;
            if (dateToFilter && typeof dateToFilter === 'object' && 'toDate' in dateToFilter) {
                dateTo = dateToFilter.toDate();
            } else if (dateToFilter instanceof Date) {
                dateTo = dateToFilter;
            }
            if (dateTo instanceof Date) {
                params.set('date_to', dateTo.toISOString().split('T')[0]);
            }
        }

        if (sortBy) params.set('sort_by', sortBy);
        if (sortOrder) params.set('sort_order', sortOrder);

        // Reset to first page when applying filters
        if (params.toString()) {
            params.set('page', '1');
        }

        router.get('/transport/trips/upcoming', Object.fromEntries(params), {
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
    }, [searchTerm, statusFilter, routeFilter, dateFromFilter, dateToFilter, sortBy, sortOrder]);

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

    const handleDropdownToggle = (tripId, event) => {
        const newDropdownState = openDropdown === tripId ? null : tripId;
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
        if (!trips || !trips.data) {
            setIsLoading(true);
        } else {
            setIsLoading(false);
        }
    }, [trips]);

    // Use server-side filtered trips and remove duplicates (same route/date/time/bus)
    const tripsData = trips?.data || [];
    const filteredTrips = useMemo(() => {
        const seenComposite = new Set();
        const seenSchedules = new Set();

        const sortedTrips = [...tripsData].sort((a, b) => {
            const dateA = a.departure_date ? new Date(a.departure_date) : new Date(0);
            const dateB = b.departure_date ? new Date(b.departure_date) : new Date(0);

            if (dateA.getTime() !== dateB.getTime()) {
                return dateA.getTime() - dateB.getTime();
            }

            const timeA = a.departure_time || '';
            const timeB = b.departure_time || '';
            return timeA.localeCompare(timeB);
        });

        return sortedTrips.filter((trip) => {
            if (trip.schedule_id) {
                if (seenSchedules.has(trip.schedule_id)) {
                    return false;
                }

                seenSchedules.add(trip.schedule_id);
                return true;
            }

            const key = [
                trip.route_id ?? trip.route?.id ?? 'unknown-route',
                trip.departure_date ?? '',
                trip.departure_time ?? '',
                trip.bus_number ?? ''
            ].join('|');

            if (seenComposite.has(key)) {
                return false;
            }

            seenComposite.add(key);
            return true;
        });
    }, [tripsData]);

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

    const handleDeleteClick = (trip) => {
        setTripToDelete(trip);
        setShowDeleteModal(true);
        setOpenDropdown(null);
    };

    const handleDeleteConfirm = () => {
        if (!tripToDelete) return;

        setIsDeleting(true);

        destroy(`/transport/trips/${tripToDelete.id}`, {
            onSuccess: () => {
                setShowDeleteModal(false);
                setTripToDelete(null);
                setIsDeleting(false);
                showSuccessModal(
                    'سفر حذف شد',
                    ``,
                    { duration: 0 }
                );
            },
            onError: (errors) => {
                console.error('Delete error:', errors);
                setIsDeleting(false);
                setShowDeleteModal(false);
                setTripToDelete(null);

                const errorMessage = errors.message || 'خطایی در حذف سفر رخ داد.';
                showErrorModal(
                    'خطا در حذف سفر',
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
        setTripToDelete(null);
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            scheduled: { color: 'bg-green-100 text-green-800', icon: FaCheckCircle, label: 'برنامه‌ریزی شده' },
            active: { color: 'bg-blue-100 text-blue-800', icon: FaClock, label: 'فعال' },
            completed: { color: 'bg-gray-100 text-gray-800', icon: FaCheckCircle, label: 'تکمیل شده' },
            cancelled: { color: 'bg-red-100 text-red-800', icon: FaTimesCircle, label: 'لغو شده' },
        };

        const config = statusConfig[status] || statusConfig.scheduled;
        return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.color}`}>
                <config.icon className="w-3 h-3 ml-1" />
                {config.label}
            </span>
        );
    };

    const formatPercentage = (value, decimals = 2) => {
        const number = parseFloat(value);
        if (Number.isNaN(number)) {
            return (0).toFixed(decimals);
        }
        return number.toFixed(decimals);
    };

    const getOccupancyColor = (occupancy) => {
        if (occupancy >= 90) return 'text-red-600 bg-red-50';
        if (occupancy >= 70) return 'text-yellow-600 bg-yellow-50';
        return 'text-green-600 bg-green-50';
    };

    const getOccupancyText = (occupancy) => {
        if (occupancy >= 90) return 'پر';
        if (occupancy >= 70) return 'نزدیک به پر';
        return 'خالی';
    };

    return (
        <TransportOperatorLayout title="سفرهای آینده">
            <Head title="سفرهای آینده" />

            {/* Portal-based CSS for Persian Date Picker */}
            <style dangerouslySetInnerHTML={{
                __html: `
                    .rmdp-container {
                        z-index: 99999 !important;
                    }
                    .rmdp-calendar {
                        z-index: 99999 !important;
                    }
                `
            }} />

            <div className="">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between bg-white px-8 py-6 rounded-2xl shadow-lg border border-gray-200">
                            <div className="">
                                <div>
                                    <h1 className="text-3xl font-bold text-gray-900">سفرهای آینده</h1>
                                    <p className="mt-2 text-gray-600">مدیریت و نظارت بر سفرهای برنامه‌ریزی شده</p>
                                </div>
                            </div>
                            <div className="flex items-center space-x-3 space-x-reverse">
                                <Link
                                    href="/transport/trips/create"
                                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                                >
                                    <FaPlus className="w-4 h-4 ml-2" />
                                    ایجاد سفر جدید
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="p-3 bg-blue-100 rounded-lg">
                                    <FaBus className="h-6 w-6 text-blue-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">کل سفرها</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats?.total || 0}</p>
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
                                    <p className="text-2xl font-bold text-gray-900">{stats?.active || 0}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="p-3 bg-yellow-100 rounded-lg">
                                    <FaClock className="h-6 w-6 text-yellow-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">امروز</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats?.today || 0}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="p-3 bg-purple-100 rounded-lg">
                                    <FaUsers className="h-6 w-6 text-purple-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">میانگین اشغال</p>
                                    <p className="text-2xl font-bold text-gray-900">{formatPercentage(stats?.avg_occupancy)}%</p>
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
                        <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-2xl border border-gray-200 shadow-lg overflow-visible transform transition-all duration-500">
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
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
                                    {/* Search Field */}
                                    <div className={`space-y-2 transition-all duration-500 delay-300 ${
                                        showFilters
                                            ? 'opacity-100 transform translate-y-0'
                                            : 'opacity-0 transform translate-y-4'
                                    }`}>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            جستجو
                                        </label>
                                        <div className="relative group">
                                            <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                                                <FaSearch className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                                            </div>
                                            <input
                                                type="text"
                                                value={searchTerm}
                                                onChange={(e) => setSearchTerm(e.target.value)}
                                                onKeyPress={(e) => e.key === 'Enter' && applyFilters()}
                                                placeholder="جستجو در مسیر، شماره اتوبوس..."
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
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            وضعیت
                                        </label>
                                        <div className="relative">
                                            <select
                                                value={statusFilter}
                                                onChange={(e) => setStatusFilter(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer custom-select"
                                            >
                                                <option value="all">همه وضعیت‌ها</option>
                                                <option value="scheduled">برنامه‌ریزی شده</option>
                                                <option value="active">فعال</option>
                                                <option value="completed">تکمیل شده</option>
                                                <option value="cancelled">لغو شده</option>
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaCog className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Route Filter */}
                                    <div className={`space-y-2 transition-all duration-500 delay-500 ${
                                        showFilters
                                            ? 'opacity-100 transform translate-y-0'
                                            : 'opacity-0 transform translate-y-4'
                                    }`}>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            مسیر
                                        </label>
                                        <div className="relative">
                                            <select
                                                value={routeFilter}
                                                onChange={(e) => setRouteFilter(e.target.value)}
                                                className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer custom-select"
                                            >
                                                <option value="all">همه مسیرها</option>
                                                {routes?.map(route => (
                                                    <option key={route.id} value={route.id}>
                                                        🚌 {route.origin_city?.name} ← {route.destination_city?.name}
                                                    </option>
                                                ))}
                                            </select>
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                                <FaMapMarkerAlt className="h-4 w-4 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Date From Filter */}
                                    <div className={`space-y-2 transition-all duration-500 delay-600 ${
                                        showFilters
                                            ? 'opacity-100 transform translate-y-0'
                                            : 'opacity-0 transform translate-y-4'
                                    }`}>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            از تاریخ
                                        </label>
                                        <div className="relative group">
                                            <DatePicker
                                                portal
                                                value={dateFromFilter}
                                                onChange={setDateFromFilter}
                                                calendar={persian}
                                                locale={afghanPersianLocale}
                                                calendarPosition="bottom-center"
                                                className="w-full"
                                                inputClass="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 cursor-pointer text-right"
                                                placeholder="انتخاب"
                                                title="تاریخ شروع جستجو را انتخاب کنید"
                                                format="YYYY/MM/DD"
                                                editable={false}
                                                showOtherDays={true}
                                                highlightToday={true}
                                                style={{ zIndex: 99999 }}
                                            />
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                                                <FaCalendarAlt className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                                            </div>
                                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none z-10">
                                                <div className="w-2 h-2 bg-sky-500 rounded-full "></div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Date To Filter */}
                                    <div className={`space-y-2 transition-all duration-500 delay-700 ${
                                        showFilters
                                            ? 'opacity-100 transform translate-y-0'
                                            : 'opacity-0 transform translate-y-4'
                                    }`}>
                                        <label className="flex items-center text-sm font-medium text-gray-700 mb-2">
                                            تا تاریخ
                                        </label>
                                        <div className="relative group">
                                            <DatePicker
                                                portal
                                                value={dateToFilter}
                                                onChange={setDateToFilter}
                                                calendar={persian}
                                                locale={afghanPersianLocale}
                                                calendarPosition="bottom-center"
                                                className="w-full"
                                                inputClass="w-full pr-12 pl-4 py-3 border border-indigo-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-300 transition-all duration-200 from-white to-indigo-50 hover:border-indigo-400 cursor-pointer shadow-sm hover:shadow-md text-right"
                                                placeholder="انتخاب"
                                                title="تاریخ پایان جستجو را انتخاب کنید"
                                                format="YYYY/MM/DD"
                                                editable={false}
                                                showOtherDays={true}
                                                highlightToday={true}
                                                minDate={dateFromFilter}
                                                style={{ zIndex: 99999 }}
                                            />
                                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                                                <FaCalendarAlt className="h-4 w-4 text-gray-400 group-focus-within:text-indigo-600 transition-colors" />
                                            </div>
                                            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none z-10">
                                                <div className="w-2 h-2 bg-sky-500 rounded-full"></div>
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
                                                setRouteFilter('all');
                                                setDateFromFilter(null);
                                                setDateToFilter(null);
                                                setSortBy('departure_date');
                                                setSortOrder('asc');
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
                                                {filteredTrips.length} نتیجه یافت شد
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Trips Table */}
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
                                                    <FaBus className="w-4 h-4 text-gray-500" />
                                                    <span>سفر</span>
                                                </div>
                                            </th>
                                            <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <FaCalendarAlt className="w-4 h-4 text-gray-500" />
                                                    <span>تاریخ و زمان</span>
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
                                                    <FaUsers className="w-4 h-4 text-gray-500" />
                                                    <span>اشغال</span>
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
                                        {filteredTrips && filteredTrips.length > 0 ? (
                                            filteredTrips.map((trip, index) => {
                                                const occupancy = Math.round(((trip.total_seats - trip.available_seats) / trip.total_seats) * 100);
                                                const isCancelled = trip.status === 'cancelled';
                                                return (
                                                    <tr
                                                        key={trip.id}
                                                        className={`transition-all duration-200 ${
                                                            isCancelled
                                                                ? 'bg-red-50/50 hover:bg-red-100/50 border-l-4 border-red-400'
                                                                : `hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'}`
                                                        }`}
                                                    >
                                                        <td className="px-6 py-5 border-l border-gray-100">
                                                            <div className="flex items-center space-x-4 space-x-reverse">
                                                                <div className="flex-shrink-0">
                                                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                                                                        isCancelled
                                                                            ? 'bg-gradient-to-br from-red-500 to-red-600'
                                                                            : 'bg-gradient-to-br from-blue-500 to-indigo-600'
                                                                    }`}>
                                                                        <FaBus className="w-6 h-6 text-white" />
                                                                    </div>
                                                                </div>
                                                                <div className="flex-1 min-w-0">
                                                                    <div className="flex items-center space-x-2 space-x-reverse">
                                                                        <div className="text-base font-semibold text-gray-900 truncate">
                                                                            {trip.route?.origin_city?.name} ← {trip.route?.destination_city?.name}
                                                                        </div>
                                                                    </div>
                                                                    <div className="text-sm text-gray-600 mt-1">
                                                                        {trip.bus_number}
                                                                    </div>
                                                                    <div className="text-xs text-gray-500 mt-1">
                                                                        {trip.bus_type}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-5 border-l border-gray-100">
                                                            <div className="space-y-1">
                                                                {trip.schedule_id ? (
                                                                    <div className="text-sm font-bold text-purple-700 italic">
                                                                        هر روز
                                                                    </div>
                                                                ) : (
                                                                    <div className="text-sm font-medium text-gray-900">
                                                                        {new Date(trip.departure_date).toLocaleDateString('fa-IR')}
                                                                    </div>
                                                                )}
                                                                <div className="text-sm text-gray-600">
                                                                    {trip.departure_time} - {trip.arrival_time}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-5 border-l border-gray-100">
                                                            {getStatusBadge(trip.status || 'scheduled')}
                                                        </td>
                                                        <td className="px-6 py-5 border-l border-gray-100">
                                                            <div className="space-y-2">
                                                                <div className="flex items-center">
                                                                    <div className="w-full bg-gray-200 rounded-full h-2 ml-2">
                                                                        <div
                                                                            className="bg-blue-600 h-2 rounded-full"
                                                                            style={{ width: `${occupancy}%` }}
                                                                        ></div>
                                                                    </div>
                                                                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${getOccupancyColor(occupancy)}`}>
                                                                        {occupancy}%
                                                                    </span>
                                                                </div>
                                                                <div className="text-xs text-gray-500">
                                                                    {trip.available_seats} صندلی خالی از {trip.total_seats}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-6 py-5">
                                                            <div className="flex items-center space-x-3 space-x-reverse">
                                                                <Link
                                                                    href={`/transport/trips/${trip.id}/manifest`}
                                                                    className="inline-flex items-center px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all duration-200 hover:scale-105"
                                                                    title="مانیفست"
                                                                >
                                                                    <FaTicketAlt className="w-4 h-4 ml-2" />
                                                                    مانیفست
                                                                </Link>

                                                                <div className="relative">
                                                                    <button
                                                                        ref={(el) => buttonRefs.current[trip.id] = el}
                                                                        onClick={(e) => handleDropdownToggle(trip.id, e)}
                                                                        className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-600 bg-gray-50 hover:bg-gray-100 rounded-lg transition-all duration-200 hover:scale-105"
                                                                        title="عملیات بیشتر"
                                                                    >
                                                                        <FaEllipsisV className="w-4 h-4" />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        ) : (
                                            <tr>
                                                <td colSpan="6" className="px-6 py-16 text-center">
                                                    <div className="flex flex-col items-center space-y-4">
                                                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                                                            <FaBus className="w-8 h-8 text-gray-400" />
                                                        </div>
                                                        <div className="text-center">
                                                            <p className="text-lg font-semibold text-gray-900">هیچ سفری یافت نشد</p>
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

                        {/* Mobile Card View */}
                        <div className="block lg:hidden">
                            <div className="p-4 space-y-4">
                                {filteredTrips && filteredTrips.length > 0 ? (
                                    filteredTrips.map((trip) => {
                                        const occupancy = Math.round(((trip.total_seats - trip.available_seats) / trip.total_seats) * 100);
                                        const isCancelled = trip.status === 'cancelled';
                                        return (
                                            <div
                                                key={trip.id}
                                                className={`rounded-xl border-l-4 p-4 shadow-sm hover:shadow-md transition-all duration-200 ${
                                                    isCancelled
                                                        ? 'bg-red-50/50 border-red-400 border-gray-200'
                                                        : 'bg-gradient-to-r from-white to-gray-50 border-gray-200'
                                                }`}
                                            >
                                                <div className="flex items-start justify-between mb-3">
                                                    <div className="flex items-center space-x-3 space-x-reverse">
                                                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                                                            isCancelled
                                                                ? 'bg-gradient-to-br from-red-500 to-red-600'
                                                                : 'bg-gradient-to-br from-blue-500 to-indigo-600'
                                                        }`}>
                                                            <FaBus className="w-6 h-6 text-white" />
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <h3 className="text-base font-semibold text-gray-900 truncate">
                                                                    {trip.route?.origin_city?.name} ← {trip.route?.destination_city?.name}
                                                                </h3>
                                                            </div>
                                                            <p className="text-sm text-gray-600 mt-1">
                                                                {trip.bus_number} - {trip.bus_type}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center space-x-2 space-x-reverse">
                                                        <Link
                                                            href={`/transport/trips/${trip.id}`}
                                                            className="text-blue-600 hover:text-blue-900 p-2 rounded-lg hover:bg-blue-50 transition-all duration-200"
                                                            title="مشاهده"
                                                        >
                                                            <FaEye className="w-4 h-4" />
                                                        </Link>
                                                        <button
                                                            ref={(el) => buttonRefs.current[trip.id] = el}
                                                            onClick={(e) => handleDropdownToggle(trip.id, e)}
                                                            className="text-gray-600 hover:text-gray-900 p-2 rounded-lg hover:bg-gray-50 transition-all duration-200"
                                                            title="عملیات بیشتر"
                                                        >
                                                            <FaEllipsisV className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>

                                                <div className="space-y-3">
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm font-medium text-gray-700">تاریخ:</span>
                                                        <span className={`text-sm ${trip.schedule_id ? 'text-purple-700 font-semibold' : 'text-gray-600'}`}>
                                                            {trip.schedule_id ? 'هر روز' : new Date(trip.departure_date).toLocaleDateString('fa-IR')}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm font-medium text-gray-700">زمان:</span>
                                                        <span className="text-sm text-gray-600">
                                                            {trip.departure_time} - {trip.arrival_time}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm font-medium text-gray-700">وضعیت:</span>
                                                        {getStatusBadge(trip.status || 'scheduled')}
                                                    </div>
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-sm font-medium text-gray-700">اشغال:</span>
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <div className="w-16 bg-gray-200 rounded-full h-2">
                                                                <div
                                                                    className="bg-blue-600 h-2 rounded-full"
                                                                    style={{ width: `${occupancy}%` }}
                                                                ></div>
                                                            </div>
                                                            <span className={`text-xs font-medium px-2 py-1 rounded-full ${getOccupancyColor(occupancy)}`}>
                                                                {occupancy}%
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="text-center py-12">
                                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                            <FaBus className="w-8 h-8 text-gray-400" />
                                        </div>
                                        <p className="text-lg font-semibold text-gray-900">هیچ سفری یافت نشد</p>
                                        <p className="text-sm text-gray-600 mt-2">لطفاً فیلترهای جستجو را تغییر دهید</p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Modern Pagination */}
                        <ModernPagination
                            links={trips?.links}
                            meta={trips}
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
                            href={`/transport/trips/${openDropdown}/edit`}
                            className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                            onClick={() => setOpenDropdown(null)}
                        >
                            <FaEdit className="w-4 h-4 ml-3" />
                            ویرایش
                        </Link>
                        <button
                            onClick={() => {
                                const trip = filteredTrips.find(t => t.id === openDropdown);
                                if (trip) {
                                    handleDeleteClick(trip);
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
                onClose={handleDeleteCancel}
                title="تأیید حذف سفر"
                type="warning"
                size="md"
                closeOnBackdrop={!isDeleting}
                showCloseButton={!isDeleting}
            >
                <div dir="rtl" className="space-y-4">
                    {/* Warning Message */}
                    <div className="flex items-start space-x-3 space-x-reverse p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <FaExclamationCircle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1">
                            <p className="text-sm font-medium text-yellow-800">
                                آیا از حذف این سفر اطمینان دارید؟
                            </p>
                            <p className="text-sm text-yellow-700 mt-1">
                                این عملیات غیرقابل بازگشت است و تمام اطلاعات مرتبط با این سفر نیز حذف خواهند شد.
                            </p>
                        </div>
                    </div>

                    {/* Trip Information */}
                    {tripToDelete && (
                        <div className="bg-gray-50 rounded-lg p-4 space-y-3">


                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-600">مسیر:</span>
                                <span className="text-sm font-semibold text-gray-900">
                                    {tripToDelete.route?.origin_city?.name} ← {tripToDelete.route?.destination_city?.name}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-600">تاریخ حرکت:</span>
                                <span className="text-sm text-gray-900">
                                    {tripToDelete.schedule_id ? (
                                        <span className="text-purple-700 font-semibold italic">هر روز</span>
                                    ) : (
                                        new Date(tripToDelete.departure_date).toLocaleDateString('fa-IR')
                                    )}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-600">زمان حرکت:</span>
                                <span className="text-sm text-gray-900">
                                    {tripToDelete.departure_time} - {tripToDelete.arrival_time}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-600">شماره اتوبوس:</span>
                                <span className="text-sm text-gray-900">{tripToDelete.bus_number}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-gray-600">نوع اتوبوس:</span>
                                <span className="text-sm text-gray-900">{tripToDelete.bus_type}</span>
                            </div>
                        </div>
                    )}

                    {/* Warning about dependencies */}
                    <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                        <div className="flex items-start space-x-2 space-x-reverse">
                            <FaExclamationTriangle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                            <div className="flex-1">
                                <p className="text-sm font-medium text-red-800 mb-2">
                                    با حذف این سفر، موارد زیر نیز حذف خواهند شد:
                                </p>
                                <ul className="text-sm text-red-700 space-y-1 list-disc list-inside">
                                    <li>همه رزروها (bookings)</li>
                                    <li>همه صندلی‌ها (seats)</li>
                                    <li>همه رزروها (booking_holds)</li>
                                    <li>همه مانیفست‌ها (manifests)</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end space-x-3 space-x-reverse pt-4 border-t border-gray-200">
                        <button
                            onClick={handleDeleteCancel}
                            disabled={isDeleting}
                            className="px-6 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            انصراف
                        </button>
                        <button
                            onClick={handleDeleteConfirm}
                            disabled={isDeleting}
                            className="px-6 py-2.5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2 space-x-reverse shadow-sm hover:shadow-md"
                        >
                            {isDeleting ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                                    <span>در حال حذف...</span>
                                </>
                            ) : (
                                <>
                                    <FaTrash className="w-4 h-4" />
                                    <span>حذف سفر</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </ReusableModal>

            {/* Alert Container */}
            <AlertContainer
                alerts={alerts}
                onClose={hideAlert}
            />
        </TransportOperatorLayout>
    );
}

import React, { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { FaArrowLeft, FaArrowRight, FaCalendarAlt, FaClock, FaMapMarkerAlt, FaBus, FaDollarSign, FaUsers, FaWifi, FaPlug, FaWheelchair, FaSave, FaPlus, FaExclamationTriangle, FaCheckCircle, FaCog, FaFileAlt, FaEye, FaCheck, FaTimes, FaUser, FaCar, FaRoute, FaCreditCard, FaShieldAlt, FaGlobe } from 'react-icons/fa';
import { useAlert, AlertContainer } from '@/Components/Alert';
import BackButton from '@/Components/BackButton';
import { Bus, Settings, X } from 'lucide-react';
import BusFront from "../../../../../public/images/BusFront.c6fc7cc5.svg";
import SeatMap from '@/Components/SeatMap';

const cloneSeatConfig = (seatConfig) => {
    if (!seatConfig || typeof seatConfig !== 'object') {
        return {};
    }

    return Object.entries(seatConfig).reduce((acc, [seatNumber, config]) => {
        if (config && typeof config === 'object') {
            acc[seatNumber] = { ...config };
        } else {
            acc[seatNumber] = {};
        }
        return acc;
    }, {});
};

const buildInitialFormState = (trip) => {
    const defaults = {
        route_id: '',
        trip_title: '',
        trip_type: 'one_way',
        notes_internal: '',
        vehicle_id: '',
        bus_number: '',
        bus_type: '',
        total_seats: '',
        available_seats: '',
        seatConfig: {},
        selectedSeats: [],
        departure_date: '',
        departure_time: '',
        arrival_time: '',
        departure_terminal_id: '',
        arrival_terminal_id: '',
        is_recurring: false,
        recurrence_days: [],
        price: '',
        base_price: '',
        child_price: '',
        senior_price: '',
        student_price: '',
        tax_percentage: '',
        agent_commission_percent: '',
        is_active: true,
        is_online_booking: true,
        is_agency_booking: true,
        allow_cancellation: true,
        cancellation_hours: 24,
        notes_public: '',
        refund_rules: '',
        status: 'draft',
    };

    if (!trip) {
        return defaults;
    }

    const isRecurring = Boolean(trip.is_recurring);
    const basePrice = trip.base_price ?? trip.price ?? '';

    return {
        ...defaults,
        route_id: trip.route_id ? String(trip.route_id) : defaults.route_id,
        trip_title: trip.trip_title ?? defaults.trip_title,
        trip_type: trip.trip_type ?? defaults.trip_type,
        notes_internal: trip.notes_internal ?? defaults.notes_internal,
        vehicle_id: trip.vehicle_id ? String(trip.vehicle_id) : defaults.vehicle_id,
        bus_number: trip.bus_number ?? defaults.bus_number,
        bus_type: trip.bus_type ?? defaults.bus_type,
        total_seats: trip.total_seats ?? defaults.total_seats,
        available_seats: trip.available_seats ?? trip.total_seats ?? defaults.available_seats,
        seatConfig: cloneSeatConfig(trip.seat_config ?? {}),
        departure_date: isRecurring ? '' : (trip.departure_date ?? defaults.departure_date),
        departure_time: trip.departure_time ?? defaults.departure_time,
        arrival_time: trip.arrival_time ?? defaults.arrival_time,
        departure_terminal_id: trip.departure_terminal_id ? String(trip.departure_terminal_id) : defaults.departure_terminal_id,
        arrival_terminal_id: trip.arrival_terminal_id ? String(trip.arrival_terminal_id) : defaults.arrival_terminal_id,
        is_recurring: isRecurring,
        recurrence_days: trip.recurrence_days ?? defaults.recurrence_days,
        price: trip.price ?? defaults.price,
        base_price: trip.base_price ?? trip.price ?? defaults.base_price,
        child_price: trip.child_price ?? defaults.child_price,
        senior_price: trip.senior_price ?? defaults.senior_price,
        student_price: trip.student_price ?? defaults.student_price,
        tax_percentage: trip.tax_percentage ?? defaults.tax_percentage,
        agent_commission_percent: trip.agent_commission_percent ?? defaults.agent_commission_percent,
        is_active: trip.is_active ?? (trip.status === 'draft' ? false : defaults.is_active),
        is_online_booking: trip.is_online_booking ?? defaults.is_online_booking,
        is_agency_booking: trip.is_agency_booking ?? defaults.is_agency_booking,
        allow_cancellation: trip.allow_cancellation ?? defaults.allow_cancellation,
        cancellation_hours: trip.cancellation_hours ?? defaults.cancellation_hours,
        notes_public: trip.notes_public ?? defaults.notes_public,
        refund_rules: trip.refund_rules ?? defaults.refund_rules,
        status: trip.status === 'draft' ? 'draft' : 'published',
    };
};

const normalizeSeatConfigForSubmit = (seatConfig) => {
    if (!seatConfig || typeof seatConfig !== 'object') {
        return {};
    }

    return Object.entries(seatConfig).reduce((acc, [seatNumber, config]) => {
        if (!config || typeof config !== 'object') {
            return acc;
        }

        const normalized = {};

        if (config.price !== undefined && config.price !== null && config.price !== '') {
            const parsedPrice = parseFloat(config.price);
            if (!Number.isNaN(parsedPrice)) {
                normalized.price = parsedPrice;
            }
        }

        if (config.type && config.type !== 'standard') {
            normalized.type = config.type;
        }

        if (config.status === 'blocked') {
            normalized.status = 'blocked';
        }

        if (Object.keys(normalized).length > 0) {
            acc[seatNumber] = normalized;
        }

        return acc;
    }, {});
};

export default function EditTrip({ trip, routes, vehicles, drivers = [], terminals = [] }) {
    const [currentStep, setCurrentStep] = useState(1);
    const [isDraft, setIsDraft] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [stepValidation, setStepValidation] = useState({});
    const [isProcessing, setIsProcessing] = useState(false);
    const [showSeatSettings, setShowSeatSettings] = useState(false);
    const [editingSeat, setEditingSeat] = useState(null);
    const [loadedTripId, setLoadedTripId] = useState(trip?.id ?? null);

    // Alert system
    const { alerts, showErrorModal, showSuccessModal, hideAlert } = useAlert();

    const totalSteps = 6;
    const stepTitles = [
        'اطلاعات پایه',
        'وسیله و نقشه صندلی',
        'برنامه زمانی',
        'قیمت‌گذاری',
        'سیاست‌ها و اعلانات',
        'بررسی و انتشار'
    ];

    // Local state management (like Agency Registration)
    const [formData, setFormData] = useState(() => buildInitialFormState(trip));

    useEffect(() => {
        if (trip?.id && trip.id !== loadedTripId) {
            setFormData(buildInitialFormState(trip));
            setLoadedTripId(trip.id);
        }
    }, [trip, loadedTripId]);

    // Removed useForm - using router.post directly


    // Handle input changes to prevent focus loss (like Agency Registration)
    const handleInputChange = (field, value) => {
        const newData = { ...formData, [field]: value };
        setFormData(newData);
        // setData را حذف کردیم تا re-render نشود
    };

    // Comprehensive validation function
    const validateStep = (step) => {
        const errors = {};
        const now = new Date();
        const today = now.toISOString().split('T')[0];

        switch (step) {
            case 1:
                if (!formData.route_id) {
                    errors.route_id = 'انتخاب مسیر الزامی است';
                }
                if (!formData.trip_type) {
                    errors.trip_type = 'نوع سفر الزامی است';
                }
                if (formData.trip_title && formData.trip_title.length > 255) {
                    errors.trip_title = 'عنوان سفر نمی‌تواند بیش از 255 کاراکتر باشد';
                }
                break;

            case 2:
                if (!formData.vehicle_id) {
                    errors.vehicle_id = 'انتخاب اتوبوس الزامی است';
                }
                break;

            case 3:
                // For recurring trips, departure_date is optional
                if (!formData.is_recurring) {
                    if (!formData.departure_date) {
                        errors.departure_date = 'تاریخ حرکت الزامی است';
                    } else if (formData.departure_date < today) {
                        errors.departure_date = 'تاریخ حرکت نمی‌تواند در گذشته باشد';
                    }
                }
                if (!formData.departure_time) {
                    errors.departure_time = 'ساعت حرکت الزامی است';
                }
                if (!formData.arrival_time) {
                    errors.arrival_time = 'ساعت رسیدن الزامی است';
                }
                if (formData.departure_time && formData.arrival_time && formData.departure_time >= formData.arrival_time) {
                    errors.arrival_time = 'ساعت رسیدن باید بعد از ساعت حرکت باشد';
                }
                if (!formData.departure_terminal_id) {
                    errors.departure_terminal_id = 'ترمینال مبدا الزامی است';
                }
                if (!formData.arrival_terminal_id) {
                    errors.arrival_terminal_id = 'ترمینال مقصد الزامی است';
                }
                if (formData.departure_terminal_id === formData.arrival_terminal_id) {
                    errors.arrival_terminal_id = 'ترمینال مقصد باید متفاوت از ترمینال مبدا باشد';
                }
                break;

            case 4:
                if (!formData.price || formData.price <= 0) {
                    errors.price = 'قیمت پایه الزامی است و باید بیشتر از صفر باشد';
                } else if (formData.price > 1000000) {
                    errors.price = 'قیمت نمی‌تواند بیش از 1,000,000 افغانی باشد';
                }
                if (formData.child_price && (formData.child_price < 0 || formData.child_price > formData.price)) {
                    errors.child_price = 'قیمت کودک نمی‌تواند منفی یا بیشتر از قیمت پایه باشد';
                }
                if (formData.senior_price && (formData.senior_price < 0 || formData.senior_price > formData.price)) {
                    errors.senior_price = 'قیمت سالمند نمی‌تواند منفی یا بیشتر از قیمت پایه باشد';
                }
                if (formData.student_price && (formData.student_price < 0 || formData.student_price > formData.price)) {
                    errors.student_price = 'قیمت دانشجو نمی‌تواند منفی یا بیشتر از قیمت پایه باشد';
                }
                if (formData.tax_percentage && (formData.tax_percentage < 0 || formData.tax_percentage > 100)) {
                    errors.tax_percentage = 'درصد مالیات باید بین 0 تا 100 باشد';
                }
                if (formData.agent_commission_percent && (formData.agent_commission_percent < 0 || formData.agent_commission_percent > 50)) {
                    errors.agent_commission_percent = 'کمیسیون آژانس باید بین 0 تا 50 درصد باشد';
                }
                break;

            case 5:
                if (formData.cancellation_hours && (formData.cancellation_hours < 1 || formData.cancellation_hours > 168)) {
                    errors.cancellation_hours = 'ساعات لغو باید بین 1 تا 168 ساعت باشد';
                }
                if (formData.notes_public && formData.notes_public.length > 1000) {
                    errors.notes_public = 'توضیحات عمومی نمی‌تواند بیش از 1000 کاراکتر باشد';
                }
                if (formData.refund_rules && formData.refund_rules.length > 1000) {
                    errors.refund_rules = 'قوانین بازپرداخت نمی‌تواند بیش از 1000 کاراکتر باشد';
                }
                break;
        }

        return errors;
    };

    // Wizard Navigation
    const nextStep = () => {
        if (currentStep < totalSteps) {
            const errors = validateStep(currentStep);
            setValidationErrors(errors);
            setStepValidation(prev => ({ ...prev, [currentStep]: Object.keys(errors).length === 0 }));

            if (Object.keys(errors).length === 0) {
                setCurrentStep(currentStep + 1);
            } else {
                showErrorModal(
                    'خطا در اعتبارسنجی',
                    'لطفاً فیلدهای الزامی را تکمیل کنید و خطاها را برطرف کنید.',
                    { duration: 3000 }
                );
            }
        }
    };

    const prevStep = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
            setValidationErrors({});
        }
    };


    // Form Submission
    const handleSubmit = (e) => {
        e.preventDefault();

        // Only allow submission on the final step
        if (currentStep !== totalSteps) {
            return;
        }

        // Validate all steps before submission
        let allValid = true;
        const allErrors = {};

        for (let i = 1; i <= 5; i++) {
            const stepErrors = validateStep(i);
            if (Object.keys(stepErrors).length > 0) {
                allValid = false;
                Object.assign(allErrors, stepErrors);
            }
        }

        if (!allValid) {
            setValidationErrors(allErrors);
            showErrorModal(
                'فرم ناقص',
                'لطفاً تمام فیلدهای الزامی را تکمیل کنید.',
                { duration: 3000 }
            );
            return;
        }

        // Prepare submit data
        const submitData = {
            ...formData,
            status: 'published',
            seat_config: normalizeSeatConfigForSubmit(formData.seatConfig)
        };

        console.log('Updating trip data:', submitData);

        setIsProcessing(true);

        router.put(`/transport/trips/${trip.id}`, submitData, {
            onSuccess: () => {
                setIsProcessing(false);
                showSuccessModal(
                    'سفر با موفقیت به‌روزرسانی شد',
                    'تغییرات با موفقیت ذخیره شد.',
                    { duration: 3000 }
                );
            },
            onError: (errors) => {
                setIsProcessing(false);
                console.error('Submission errors:', errors);
                showErrorModal(
                    'خطا در به‌روزرسانی سفر',
                    'خطایی در به‌روزرسانی سفر رخ داد. لطفاً دوباره تلاش کنید.',
                    { duration: 5000 }
                );
            }
        });
    };

    const handleSaveDraft = () => {
        setIsDraft(true);
        const draftData = {
            ...formData,
            status: 'draft',
            seat_config: normalizeSeatConfigForSubmit(formData.seatConfig)
        };

        setIsProcessing(true);

        router.put(`/transport/trips/${trip.id}`, draftData, {
            onSuccess: () => {
                setIsProcessing(false);
                showSuccessModal(
                    'پیش‌نویس ذخیره شد',
                    'پیش‌نویس سفر به‌روزرسانی شد.',
                    { duration: 3000 }
                );
            },
            onError: (errors) => {
                setIsProcessing(false);
                console.error('Draft save errors:', errors);
                showErrorModal(
                    'خطا در ذخیره پیش‌نویس',
                    'خطایی در ذخیره پیش‌نویس رخ داد.',
                    { duration: 5000 }
                );
            }
        });
    };

    const canProceedToNext = () => {
        const stepErrors = validateStep(currentStep);
        return Object.keys(stepErrors).length === 0;
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'AFN',
            minimumFractionDigits: 0,
        }).format(amount);
    };

    // Step Components
    const Step1BasicInfo = () => (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg ml-3">
                        <FaRoute className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">اطلاعات پایه</h3>
                        <p className="text-sm text-gray-600">اطلاعات اولیه سفر را وارد کنید</p>
                    </div>
                </div>
            </div>
            <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label htmlFor="route_id" className="block text-sm font-medium text-gray-700">
                            مسیر <span className="text-red-500">*</span>
                        </label>
                        <select
                            id="route_id"
                            value={formData.route_id}
                            onChange={(e) => handleInputChange('route_id', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="">انتخاب مسیر</option>
                            {routes.map((route) => (
                                <option key={route.id} value={route.id}>
                                    {route.origin_city?.name} ← {route.destination_city?.name}
                                </option>
                            ))}
                        </select>
                        {validationErrors.route_id && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.route_id}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="trip_type" className="block text-sm font-medium text-gray-700">
                            نوع سفر <span className="text-red-500">*</span>
                        </label>
                        <select
                            id="trip_type"
                            value={formData.trip_type}
                            onChange={(e) => handleInputChange('trip_type', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        >
                            <option value="one_way">یک طرفه</option>
                            <option value="round_trip">رفت و برگشت</option>
                            <option value="charter">چارتر</option>
                        </select>
                        {validationErrors.trip_type && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.trip_type}
                            </p>
                        )}
                    </div>
                </div>

                <div className="space-y-2">
                    <label htmlFor="trip_title" className="block text-sm font-medium text-gray-700">
                        عنوان سفر
                    </label>
                    <input
                        id="trip_title"
                        type="text"
                        value={formData.trip_title}
                        onChange={(e) => handleInputChange('trip_title', e.target.value)}
                        placeholder="مثال: کابل ← هرات - VIP"
                        maxLength={255}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {validationErrors.trip_title && (
                        <p className="text-sm text-red-600 flex items-center">
                            <FaExclamationTriangle className="w-4 h-4 ml-1" />
                            {validationErrors.trip_title}
                        </p>
                    )}
                </div>

                <div className="space-y-2">
                    <label htmlFor="notes_internal" className="block text-sm font-medium text-gray-700">
                        توضیحات داخلی
                    </label>
                    <textarea
                        id="notes_internal"
                        value={formData.notes_internal}
                        onChange={(e) => handleInputChange('notes_internal', e.target.value)}
                        placeholder="توضیحات برای تیم عملیات..."
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                </div>
            </div>
        </div>
    );

    const Step2VehicleSeatmap = () => (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                    <div className="p-2 bg-green-100 rounded-lg ml-3">
                        <Bus className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">وسیله و نقشه صندلی</h3>
                        <p className="text-sm text-gray-600">اطلاعات وسیله نقلیه و ظرفیت را وارد کنید</p>
                    </div>
                </div>
            </div>
            <div className="p-6 space-y-6">
                <div className="space-y-2">
                    <label htmlFor="vehicle_id" className="block text-sm font-medium text-gray-700">
                        اتوبوس <span className="text-red-500">*</span>
                    </label>
                    <select
                        id="vehicle_id"
                        value={formData.vehicle_id}
                        onChange={(e) => {
                            console.log('Selected vehicle ID:', e.target.value);
                            console.log('Available vehicles:', vehicles);
                            const selectedVehicle = vehicles.find(v => v.id.toString() === e.target.value);
                            console.log('Selected vehicle:', selectedVehicle);

                            if (selectedVehicle) {
                                setFormData(prevData => ({
                                    ...prevData,
                                    vehicle_id: e.target.value,
                                    bus_number: selectedVehicle.bus_number || '',
                                    bus_type: selectedVehicle.bus_type || '',
                                    total_seats: selectedVehicle.seat_capacity || '',
                                    available_seats: selectedVehicle.seat_capacity || ''
                                }));
                            } else {
                                setFormData(prevData => ({
                                    ...prevData,
                                    vehicle_id: e.target.value,
                                    bus_number: '',
                                    bus_type: '',
                                    total_seats: '',
                                    available_seats: ''
                                }));
                            }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    >
                        <option value="">انتخاب اتوبوس</option>
                        {vehicles.map((vehicle) => (
                            <option key={vehicle.id} value={vehicle.id}>
                                {vehicle.bus_number} - {vehicle.bus_type} ({vehicle.seat_capacity} صندلی)
                            </option>
                        ))}
                    </select>
                    {validationErrors.vehicle_id && (
                        <p className="text-sm text-red-600 flex items-center">
                            <FaExclamationTriangle className="w-4 h-4 ml-1" />
                            {validationErrors.vehicle_id}
                        </p>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label htmlFor="bus_number" className="block text-sm font-medium text-gray-700">
                            شماره اتوبوس
                        </label>
                        <input
                            id="bus_number"
                            type="text"
                            value={formData.bus_number}
                            readOnly
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                        />
                        <p className="text-xs text-gray-500">این فیلد به صورت خودکار از اتوبوس انتخاب شده پر می‌شود</p>
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="bus_type" className="block text-sm font-medium text-gray-700">
                            نوع اتوبوس
                        </label>
                        <input
                            id="bus_type"
                            type="text"
                            value={formData.bus_type}
                            readOnly
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                        />
                        <p className="text-xs text-gray-500">این فیلد به صورت خودکار از اتوبوس انتخاب شده پر می‌شود</p>
                    </div>
                </div>

                <div className="space-y-2">
                    <label htmlFor="total_seats" className="block text-sm font-medium text-gray-700">
                        تعداد کل صندلی‌ها
                    </label>
                    <input
                        id="total_seats"
                        type="number"
                        min="1"
                        max="100"
                        value={formData.total_seats}
                        readOnly
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                    />
                    <p className="text-xs text-gray-500">این فیلد به صورت خودکار از اتوبوس انتخاب شده پر می‌شود</p>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                    <label className="block text-sm font-medium text-gray-700">نقشه صندلی‌ها</label>
                        {formData.total_seats && (
                            <button
                                onClick={() => setShowSeatSettings(true)}
                                className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                            >
                                <Settings className="w-4 h-4 ml-2" />
                                مدیریت صندلی‌ها
                            </button>
                        )}
                    </div>
                    <div className="border border-gray-200 rounded-lg p-4 bg-white">
                        <div className="flex flex-row-reverse">
                            <div>
                                <img src={BusFront} alt="Bus Front" className="w-full h-full object-cover" />
                            </div>
                        {formData.total_seats ? (
                            (() => {
                                const total = parseInt(formData.total_seats);
                                const seatList = Array.from({ length: total }, (_, idx) => {
                                    const num = idx + 1;
                                    const config = formData.seatConfig?.[num] || {};
                                    return {
                                        id: num,
                                        seat_number: String(num),
                                        status: config.status || 'free',
                                        seat_type: config.type || 'standard',
                                        price: config.price || formData.base_price || 0
                                    };
                                });
                                const selectedNumbers = formData.selectedSeats || [];
                                const selectedSeatObjs = seatList.filter(s => selectedNumbers.includes(parseInt(s.seat_number)));

                                return (
                                    <>
                                        <SeatMap
                                            seatList={seatList}
                                            selectedSeats={selectedSeatObjs}
                                            onSelectSeat={(seat) => {
                                                const num = parseInt(seat.seat_number);
                                                const current = formData.selectedSeats || [];
                                                const exists = current.includes(num);
                                                const updated = exists ? current.filter(n => n !== num) : [...current, num];
                                                setFormData(prev => ({ ...prev, selectedSeats: updated }));
                                            }}
                                            busType={Array.isArray(seatList) && seatList.length >= 40 ? 'standard' : 'vip'}
                                            readOnly={true}
                                        />
                                    </>
                                );
                            })()
                        ) : (
                            <div className="text-center py-8 text-gray-500">
                                <FaBus className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                                <p>ابتدا اتوبوس را انتخاب کنید تا نقشه صندلی‌ها نمایش داده شود</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
                {showSeatSettings && formData.total_seats && (
                    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                        <div className="bg-white rounded-2xl shadow-xl w-full max-w-6xl max-h-[90vh] overflow-hidden">
                            {/* Header */}
                            <div className="flex items-center justify-between p-6 border-b border-gray-200">
                                <div className="flex items-center">
                                    <Settings className="w-6 h-6 ml-3 text-blue-600" />
                                    <h3 className="text-xl font-bold text-gray-900">مدیریت صندلی‌ها</h3>
        </div>
                                <button
                                    onClick={() => setShowSeatSettings(false)}
                                    className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                                >
                                    <X className="w-5 h-5 text-gray-500" />
                                </button>
                            </div>

                            {/* Content */}
                            <div className="p-6 overflow-y-auto max-h-[70vh]">
                                <div className="grid grid-cols-12 gap-4">
                                    {/* لیست صندلی‌ها */}
                                    <div className="col-span-12 lg:col-span-8">
                                        <div className="bg-gray-50 rounded-lg p-4">
                                            <h4 className="text-sm font-semibold text-gray-700 mb-3">لیست صندلی‌ها</h4>
                                            <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-2">
                                                {Array.from({ length: parseInt(formData.total_seats) }, (_, idx) => {
                                                    const num = idx + 1;
                                                    const config = formData.seatConfig?.[num] || {};
                                                    const isBlocked = config.status === 'blocked';
                                                    const isVip = config.type === 'vip';

                                                    return (
                                                        <button
                                                            key={num}
                                                            onClick={() => setEditingSeat(num)}
                                                            className={`p-2 rounded-lg border-2 transition-all ${
                                                                editingSeat === num
                                                                    ? 'border-blue-500 bg-blue-50'
                                                                    : isBlocked
                                                                    ? 'border-red-300 bg-red-100'
                                                                    : isVip
                                                                    ? 'border-purple-300 bg-purple-100'
                                                                    : 'border-gray-300 bg-white'
                                                            }`}
                                                        >
                                                            <div className="flex flex-col items-center">
                                                                <span className={`text-sm font-medium ${isBlocked ? 'line-through' : ''}`}>{num}</span>
                                                                {isVip && <span className="text-xs text-purple-600">VIP</span>}
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>

                                    {/* تنظیمات صندلی انتخاب شده */}
                                    <div className="col-span-12 lg:col-span-4">
                                        {editingSeat ? (
                                            <div className="bg-blue-50 rounded-lg p-4 border-2 border-blue-200">
                                                <h4 className="text-sm font-semibold text-gray-700 mb-4">تنظیمات صندلی {editingSeat}</h4>

                                                <div className="space-y-4">
                                                    {/* قیمت */}
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                                            قیمت (افغانی)
                                                        </label>
                                                        <input
                                                            type="number"
                                                            value={formData.seatConfig?.[editingSeat]?.price || ''}
                                                            onChange={(e) => {
                                                                const price = e.target.value ? parseFloat(e.target.value) : '';
                                                                setFormData(prev => ({
                                                                    ...prev,
                                                                    seatConfig: {
                                                                        ...prev.seatConfig,
                                                                        [editingSeat]: {
                                                                            ...prev.seatConfig?.[editingSeat],
                                                                            price
                                                                        }
                                                                    }
                                                                }));
                                                            }}
                                                            placeholder={formData.base_price || 'قیمت پایه'}
                                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                                        />
                                                    </div>

                                                    {/* نوع صندلی */}
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                                            نوع صندلی
                                                        </label>
                                                        <select
                                                            value={formData.seatConfig?.[editingSeat]?.type || 'standard'}
                                                            onChange={(e) => {
                                                                setFormData(prev => ({
                                                                    ...prev,
                                                                    seatConfig: {
                                                                        ...prev.seatConfig,
                                                                        [editingSeat]: {
                                                                            ...prev.seatConfig?.[editingSeat],
                                                                            type: e.target.value
                                                                        }
                                                                    }
                                                                }));
                                                            }}
                                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                                        >
                                                            <option value="standard">استاندارد</option>
                                                            <option value="vip">VIP</option>
                                                            <option value="accessible">معلولین</option>
                                                        </select>
                                                    </div>

                                                    {/* وضعیت صندلی */}
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                                            وضعیت صندلی
                                                        </label>
                                                        <select
                                                            value={formData.seatConfig?.[editingSeat]?.status || 'free'}
                                                            onChange={(e) => {
                                                                setFormData(prev => ({
                                                                    ...prev,
                                                                    seatConfig: {
                                                                        ...prev.seatConfig,
                                                                        [editingSeat]: {
                                                                            ...prev.seatConfig?.[editingSeat],
                                                                            status: e.target.value
                                                                        }
                                                                    }
                                                                }));
                                                            }}
                                                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                                        >
                                                            <option value="free">آزاد</option>
                                                            <option value="blocked">مسدود</option>
                                                        </select>
                                                    </div>

                                                    {/* دکمه ذخیره */}
                                                    <button
                                                        onClick={() => {
                                                            showSuccessModal('تنظیمات صندلی ذخیره شد');
                                                            setEditingSeat(null);
                                                        }}
                                                        className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                                                    >
                                                        ذخیره
                                                    </button>

                                                    {/* دکمه ریست */}
                                                    <button
                                                        onClick={() => {
                                                            setFormData(prev => {
                                                                const newConfig = { ...prev.seatConfig };
                                                                delete newConfig[editingSeat];
                                                                return { ...prev, seatConfig: newConfig };
                                                            });
                                                            showSuccessModal('تنظیمات صندلی ریست شد');
                                                            setEditingSeat(null);
                                                        }}
                                                        className="w-full bg-gray-600 text-white py-2 rounded-lg hover:bg-gray-700 transition-colors font-medium"
                                                    >
                                                        ریست به حالت پیش‌فرض
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="bg-gray-100 rounded-lg p-6 text-center text-gray-500">
                                                <Settings className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                                <p>یک صندلی انتخاب کنید برای تنظیمات</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="flex items-center justify-between p-6 border-t border-gray-200">
                                <div className="text-sm text-gray-600">
                                    <span className="font-medium">تعداد کل: </span>{formData.total_seats} صندلی
                                </div>
                                <button
                                    onClick={() => setShowSeatSettings(false)}
                                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                                >
                                    بستن
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );


    const Step3Schedule = () => {
        // Filter terminals based on selected route
        const getFilteredTerminals = (type) => {
            if (!formData.route_id) return [];

            const selectedRoute = routes.find(r => r.id.toString() === formData.route_id);
            if (!selectedRoute) return [];

            const targetCityId = type === 'departure'
                ? selectedRoute.origin_city_id
                : selectedRoute.destination_city_id;

            return terminals.filter(terminal =>
                terminal.city_id === targetCityId
            );
        };

        const departureTerminals = getFilteredTerminals('departure');
        const arrivalTerminals = getFilteredTerminals('arrival');

        return (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                <div className="p-6 border-b border-gray-200">
                    <div className="flex items-center">
                        <div className="p-2 bg-purple-100 rounded-lg ml-3">
                            <FaCalendarAlt className="h-5 w-5 text-purple-600" />
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold text-gray-900">برنامه زمانی</h3>
                            <p className="text-sm text-gray-600">تاریخ و زمان حرکت و رسیدن را مشخص کنید</p>
                        </div>
                    </div>
                </div>
                <div className="p-6 space-y-6">
                    {/* Recurring Trip Option - Moved to top */}
                    <div className="bg-gradient-to-r from-purple-50 to-blue-50 border-2 border-purple-300 rounded-xl p-5 shadow-sm">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <input
                                id="is_recurring"
                                type="checkbox"
                                checked={formData.is_recurring}
                                onChange={(e) => {
                                    handleInputChange('is_recurring', e.target.checked);
                                    // If enabling recurring, clear departure_date
                                    if (e.target.checked && formData.departure_date) {
                                        handleInputChange('departure_date', '');
                                    }
                                }}
                                className="w-6 h-6 text-purple-600 border-gray-300 rounded focus:ring-purple-500 cursor-pointer"
                            />
                            <div className="flex-1">
                                <label htmlFor="is_recurring" className="text-base font-semibold text-gray-900 cursor-pointer flex items-center">
                                    <FaCalendarAlt className="ml-2 text-purple-600" />
                                    سفر همیشگی (هر روز در این ساعت)
                                </label>
                                <p className="text-xs text-gray-600 mr-9 mt-1">
                                    با فعال کردن این گزینه، سفر به صورت روزانه در ساعت مشخص ایجاد می‌شود
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label htmlFor="departure_date" className="block text-sm font-medium text-gray-700">
                                {formData.is_recurring ? (
                                    <>
                                        تاریخ شروع <span className="text-gray-500"></span>
                                    </>
                                ) : (
                                    <>
                                        تاریخ حرکت <span className="text-red-500">*</span>
                                    </>
                                )}
                            </label>
                            <input
                                id="departure_date"
                                type="date"
                                value={formData.departure_date}
                                onChange={(e) => handleInputChange('departure_date', e.target.value)}
                                min={new Date().toISOString().split('T')[0]}
                                disabled={formData.is_recurring}
                                className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                                    formData.is_recurring ? 'bg-gray-100 text-gray-500 cursor-not-allowed' : ''
                                }`}
                            />
                            {formData.is_recurring && (
                                <p className="text-xs text-blue-600">
                                    برای سفر همیشگی نیازی به انتخاب تاریخ نیست
                                </p>
                            )}
                            {validationErrors.departure_date && (
                                <p className="text-sm text-red-600 flex items-center">
                                    <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                    {validationErrors.departure_date}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <label htmlFor="departure_time" className="block text-sm font-medium text-gray-700">
                                ساعت حرکت <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="departure_time"
                                type="time"
                                value={formData.departure_time}
                                onChange={(e) => handleInputChange('departure_time', e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            />
                            {validationErrors.departure_time && (
                                <p className="text-sm text-red-600 flex items-center">
                                    <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                    {validationErrors.departure_time}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="arrival_time" className="block text-sm font-medium text-gray-700">
                            ساعت رسیدن <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="arrival_time"
                            type="time"
                            value={formData.arrival_time}
                            onChange={(e) => handleInputChange('arrival_time', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        />
                        {validationErrors.arrival_time && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.arrival_time}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label htmlFor="departure_terminal_id" className="block text-sm font-medium text-gray-700">
                                ترمینال مبدا <span className="text-red-500">*</span>
                            </label>
                            <select
                                id="departure_terminal_id"
                                value={formData.departure_terminal_id}
                                onChange={(e) => {
                                    handleInputChange('departure_terminal_id', e.target.value);
                                    // Clear arrival terminal when departure changes
                                    if (formData.arrival_terminal_id) {
                                        handleInputChange('arrival_terminal_id', '');
                                    }
                                }}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            >
                                <option value="">انتخاب ترمینال مبدا</option>
                                {departureTerminals.map((terminal) => (
                                    <option key={terminal.id} value={terminal.id}>
                                        {terminal.name} - {terminal.city?.name}
                                    </option>
                                ))}
                            </select>
                            {validationErrors.departure_terminal_id && (
                                <p className="text-sm text-red-600 flex items-center">
                                    <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                    {validationErrors.departure_terminal_id}
                                </p>
                            )}
                            {departureTerminals.length === 0 && formData.route_id && (
                                <p className="text-sm text-yellow-600 flex items-center">
                                    <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                    هیچ ترمینالی برای شهر مبدا یافت نشد
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <label htmlFor="arrival_terminal_id" className="block text-sm font-medium text-gray-700">
                                ترمینال مقصد <span className="text-red-500">*</span>
                            </label>
                            <select
                                id="arrival_terminal_id"
                                value={formData.arrival_terminal_id}
                                onChange={(e) => handleInputChange('arrival_terminal_id', e.target.value)}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            >
                                <option value="">انتخاب ترمینال مقصد</option>
                                {arrivalTerminals.map((terminal) => (
                                    <option key={terminal.id} value={terminal.id}>
                                        {terminal.name} - {terminal.city?.name}
                                    </option>
                                ))}
                            </select>
                            {validationErrors.arrival_terminal_id && (
                                <p className="text-sm text-red-600 flex items-center">
                                    <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                    {validationErrors.arrival_terminal_id}
                                </p>
                            )}
                            {arrivalTerminals.length === 0 && formData.route_id && (
                                <p className="text-sm text-yellow-600 flex items-center">
                                    <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                    هیچ ترمینالی برای شهر مقصد یافت نشد
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const Step4Pricing = () => (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                    <div className="p-2 bg-yellow-100 rounded-lg ml-3">
                        <FaDollarSign className="h-5 w-5 text-yellow-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">قیمت‌گذاری</h3>
                        <p className="text-sm text-gray-600">قیمت‌ها و کمیسیون‌ها را تنظیم کنید</p>
                    </div>
                </div>
            </div>
            <div className="p-6 space-y-6">
                <div className="space-y-2">
                    <label htmlFor="price" className="block text-sm font-medium text-gray-700">
                        قیمت پایه (افغانی) <span className="text-red-500">*</span>
                    </label>
                    <input
                        id="price"
                        type="number"
                        min="0"
                        step="1"
                        value={formData.price}
                        onChange={(e) => handleInputChange('price', e.target.value)}
                        placeholder="0"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                    />
                    {validationErrors.price && (
                        <p className="text-sm text-red-600 flex items-center">
                            <FaExclamationTriangle className="w-4 h-4 ml-1" />
                            {validationErrors.price}
                        </p>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-2">
                        <label htmlFor="child_price" className="block text-sm font-medium text-gray-700">
                            قیمت کودک
                        </label>
                        <input
                            id="child_price"
                            type="number"
                            min="0"
                            step="1"
                            value={formData.child_price}
                            onChange={(e) => handleInputChange('child_price', e.target.value)}
                            placeholder="0"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                        />
                        {validationErrors.child_price && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.child_price}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="senior_price" className="block text-sm font-medium text-gray-700">
                            قیمت سالمند
                        </label>
                        <input
                            id="senior_price"
                            type="number"
                            min="0"
                            step="1"
                            value={formData.senior_price}
                            onChange={(e) => handleInputChange('senior_price', e.target.value)}
                            placeholder="0"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                        />
                        {validationErrors.senior_price && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.senior_price}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="student_price" className="block text-sm font-medium text-gray-700">
                            قیمت دانشجو
                        </label>
                        <input
                            id="student_price"
                            type="number"
                            min="0"
                            step="1"
                            value={formData.student_price}
                            onChange={(e) => handleInputChange('student_price', e.target.value)}
                            placeholder="0"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                        />
                        {validationErrors.student_price && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.student_price}
                            </p>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label htmlFor="tax_percentage" className="block text-sm font-medium text-gray-700">
                            درصد مالیات
                        </label>
                        <input
                            id="tax_percentage"
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                            value={formData.tax_percentage}
                            onChange={(e) => handleInputChange('tax_percentage', e.target.value)}
                            placeholder="0"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                        />
                        {validationErrors.tax_percentage && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.tax_percentage}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="agent_commission_percent" className="block text-sm font-medium text-gray-700">
                            کمیسیون آژانس (%)
                        </label>
                        <input
                            id="agent_commission_percent"
                            type="number"
                            min="0"
                            max="50"
                            step="0.1"
                            value={formData.agent_commission_percent}
                            onChange={(e) => handleInputChange('agent_commission_percent', e.target.value)}
                            placeholder="0"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-transparent"
                        />
                        {validationErrors.agent_commission_percent && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.agent_commission_percent}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );

    const Step5Policies = () => (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                    <div className="p-2 bg-indigo-100 rounded-lg ml-3">
                        <FaShieldAlt className="h-5 w-5 text-indigo-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">سیاست‌ها و اعلانات</h3>
                        <p className="text-sm text-gray-600">تنظیمات سیاست‌ها و قوانین</p>
                    </div>
                </div>
            </div>
            <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label htmlFor="cancellation_hours" className="block text-sm font-medium text-gray-700">
                            ساعات لغو (ساعت)
                        </label>
                        <input
                            id="cancellation_hours"
                            type="number"
                            min="1"
                            max="168"
                            value={formData.cancellation_hours}
                            onChange={(e) => handleInputChange('cancellation_hours', e.target.value)}
                            placeholder="24"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        />
                        {validationErrors.cancellation_hours && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.cancellation_hours}
                            </p>
                        )}
                    </div>
                </div>

                <div className="space-y-2">
                    <label htmlFor="notes_public" className="block text-sm font-medium text-gray-700">
                        اطلاعات عمومی
                    </label>
                    <textarea
                        id="notes_public"
                        value={formData.notes_public}
                        onChange={(e) => handleInputChange('notes_public', e.target.value)}
                        placeholder="اطلاعاتی که مشتریان و آژانس‌ها می‌بینند..."
                        rows={3}
                        maxLength={1000}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                    {validationErrors.notes_public && (
                        <p className="text-sm text-red-600 flex items-center">
                            <FaExclamationTriangle className="w-4 h-4 ml-1" />
                            {validationErrors.notes_public}
                        </p>
                    )}
                </div>

                <div className="space-y-2">
                    <label htmlFor="refund_rules" className="block text-sm font-medium text-gray-700">
                        قوانین بازپرداخت
                    </label>
                    <textarea
                        id="refund_rules"
                        value={formData.refund_rules}
                        onChange={(e) => handleInputChange('refund_rules', e.target.value)}
                        placeholder="قوانین بازپرداخت و لغو..."
                        rows={3}
                        maxLength={1000}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                    {validationErrors.refund_rules && (
                        <p className="text-sm text-red-600 flex items-center">
                            <FaExclamationTriangle className="w-4 h-4 ml-1" />
                            {validationErrors.refund_rules}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );

    const Step6Review = () => (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                    <div className="p-2 bg-green-100 rounded-lg ml-3">
                        <FaEye className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">بررسی و انتشار</h3>
                        <p className="text-sm text-gray-600">اطلاعات را بررسی کنید و سفر را منتشر کنید</p>
                    </div>
                </div>
            </div>
            <div className="p-6 space-y-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h3 className="font-semibold text-blue-900 mb-2">خلاصه سفر</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="font-medium">مسیر:</span>
                            <span className="mr-2">
                                {routes.find(r => r.id.toString() === formData.route_id)?.origin_city?.name} ←
                                {routes.find(r => r.id.toString() === formData.route_id)?.destination_city?.name}
                            </span>
                        </div>
                        <div>
                            <span className="font-medium">نوع سفر:</span>
                            <span className="mr-2">
                                {formData.trip_type === 'one_way' ? 'یک طرفه' :
                                 formData.trip_type === 'round_trip' ? 'رفت و برگشت' : 'چارتر'}
                            </span>
                        </div>
                        <div>
                            <span className="font-medium">وسیله نقلیه:</span>
                            <span className="mr-2">
                                {formData.bus_number} - {formData.bus_type} ({formData.total_seats} صندلی)
                            </span>
                        </div>
                        <div>
                            <span className="font-medium">قیمت پایه:</span>
                            <span className="mr-2">{formatCurrency(formData.price || 0)}</span>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">هشدارها و بررسی‌ها</h3>
                    <div className="space-y-2">
                        <div className="flex items-center space-x-2 text-green-600">
                            <FaCheck className="w-4 h-4" />
                            <span className="text-sm">تمام فیلدهای الزامی تکمیل شده</span>
                        </div>
                        <div className="flex items-center space-x-2 text-yellow-600">
                            <FaExclamationTriangle className="w-4 h-4" />
                            <span className="text-sm">بررسی تداخل وسیله نقلیه</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    return (
        <TransportOperatorLayout>
            <Head title="ویرایش سفر" />

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="space-y-6">
                    {/* Header */}
                    <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <BackButton href={route('transport.trips.upcoming')} />
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">ویرایش سفر</h1>
                                <p className="text-gray-600 mt-1">مرحله {currentStep} از {totalSteps}: {stepTitles[currentStep - 1]}</p>
                            </div>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-gray-200 rounded-full h-3">
                        <div
                            className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-500"
                            style={{ width: `${((currentStep - 1) / totalSteps) * 100}%` }}
                        ></div>
                    </div>

                    {/* Step Navigation */}
                    <div className="flex justify-center">
                        <div className="flex space-x-2 space-x-reverse">
                            {Array.from({ length: totalSteps }, (_, i) => i + 1).map((step) => {
                                const isCompleted = stepValidation[step] === true;
                                const isCurrent = step === currentStep;
                                const isPast = step < currentStep;

                                return (
                                    <div
                                        key={step}
                                        className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all duration-200 cursor-default ${
                                            isCurrent
                                                ? 'bg-blue-600 text-white shadow-lg'
                                                : isCompleted || isPast
                                                ? 'bg-green-500 text-white shadow-md'
                                                : 'bg-gray-200 text-gray-600'
                                        }`}
                                    >
                                        {isCompleted || isPast ? <FaCheck className="w-4 h-4" /> : step}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Step Content */}
                        {currentStep === 1 && Step1BasicInfo()}
                        {currentStep === 2 && Step2VehicleSeatmap()}
                        {currentStep === 3 && Step3Schedule()}
                        {currentStep === 4 && Step4Pricing()}
                        {currentStep === 5 && Step5Policies()}
                        {currentStep === 6 && Step6Review()}

                        {/* Navigation Buttons */}
                        <div className="flex justify-between mt-10">
                            <button
                                type="button"
                                onClick={prevStep}
                                disabled={currentStep === 1}
                                className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-200 ${
                                    currentStep === 1
                                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300 hover:scale-105'
                                }`}
                            >
                                → مرحله قبل
                            </button>

                            <div className="flex space-x-2 space-x-reverse">

                                {currentStep < totalSteps ? (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            nextStep();
                                        }}
                                        disabled={!canProceedToNext()}
                                        className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse ${
                                            !canProceedToNext()
                                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 hover:scale-105 shadow-lg'
                                        }`}
                                    >
                                        <span>مرحله بعد</span>
                                        <span className="text-xl">←</span>
                                    </button>
                                ) : (
                                    <button
                                        type="submit"
                                        disabled={isProcessing || !canProceedToNext()}
                                        className={`px-10 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse ${
                                            isProcessing || !canProceedToNext()
                                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                : 'bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700 hover:scale-105 shadow-lg'
                                        }`}
                                    >
                                        {isProcessing ? (
                                            <>
                                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                <span>در حال به‌روزرسانی...</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>به‌روزرسانی سفر</span>
                                                <span className="text-xl">✓</span>
                                            </>
                                        )}
                                    </button>
                                )}
                            </div>
                        </div>
                    </form>
                </div>
            </div>

            {/* Alert Container */}
            <AlertContainer
                alerts={alerts}
                onClose={hideAlert}
            />

            {/* Modal برای مدیریت صندلی‌ها */}
            {showSeatSettings && formData.total_seats && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-6xl max-h-[90vh] overflow-hidden">
                        {/* Header */}
                        <div className="flex items-center justify-between p-6 border-b border-gray-200">
                            <div className="flex items-center">
                                <Settings className="w-6 h-6 ml-3 text-blue-600" />
                                <h3 className="text-xl font-bold text-gray-900">مدیریت صندلی‌ها</h3>
                            </div>
                            <button
                                onClick={() => setShowSeatSettings(false)}
                                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                            >
                                <X className="w-5 h-5 text-gray-500" />
                            </button>
                        </div>

                        {/* Content */}
                        <div className="p-6 overflow-y-auto max-h-[70vh]">
                            <div className="grid grid-cols-12 gap-4">
                                {/* نقشه صندلی‌ها با SeatMap */}
                                <div className="col-span-12 lg:col-span-8">
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <div className="flex items-center justify-between mb-3">
                                            <h4 className="text-sm font-semibold text-gray-700">نقشه صندلی‌ها</h4>
                                            <p className="text-xs text-gray-500">روی صندلی کلیک کنید تا تنظیمات نمایش داده شود</p>
                                        </div>

                                        <div className="flex flex-row-reverse w-full">
                                        <div>
                                            <img
                                                src={BusFront}
                                                alt="Bus Front"
                                                className="w-full h-full object-cover"
                                            />
                                        </div>


                                        {(() => {
                                            const total = parseInt(formData.total_seats);
                                            const seatList = Array.from({ length: total }, (_, idx) => {
                                                const num = idx + 1;
                                                const config = formData.seatConfig?.[num] || {};
                                                return {
                                                    id: num,
                                                    seat_number: String(num),
                                                    status: config.status || 'free',
                                                    seat_type: config.type || 'standard',
                                                    price: config.price || formData.base_price || 0
                                                };
                                            });

                                            return (
                                                <div className="bg-white rounded-lg p-4 border-2 border-gray-200 w-full">
                                                    <SeatMap
                                                        seatList={seatList}
                                                        selectedSeats={editingSeat ? seatList.filter(s => parseInt(s.seat_number) === editingSeat) : []}
                                                        onSelectSeat={(seat) => {
                                                            setEditingSeat(parseInt(seat.seat_number));
                                                        }}
                                                        ignoreAvailability={true}
                                                        className="max-h-96"
                                                        busType={Array.isArray(seatList) && seatList.length >= 40 ? 'standard' : 'vip'}
                                                        readOnly={false}
                                                    />
                                                </div>
                                            );
                                        })()}
                                        </div>
                                    </div>
                                </div>

                                {/* تنظیمات صندلی انتخاب شده */}
                                <div className="col-span-12 lg:col-span-4">
                                    {editingSeat ? (
                                        <div className="bg-blue-50 rounded-lg p-4 border-2 border-blue-200">
                                            <h4 className="text-sm font-semibold text-gray-700 mb-4">تنظیمات صندلی {editingSeat}</h4>

                                            <div className="space-y-4">
                                                {/* قیمت */}
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                                        قیمت (افغانی)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        value={formData.seatConfig?.[editingSeat]?.price || ''}
                                                        onChange={(e) => {
                                                            const price = e.target.value ? parseFloat(e.target.value) : '';
                                                            setFormData(prev => ({
                                                                ...prev,
                                                                seatConfig: {
                                                                    ...prev.seatConfig,
                                                                    [editingSeat]: {
                                                                        ...prev.seatConfig?.[editingSeat],
                                                                        price
                                                                    }
                                                                }
                                                            }));
                                                        }}
                                                        placeholder={formData.base_price || 'قیمت پایه'}
                                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                                    />
                                                </div>

                                                {/* نوع صندلی */}
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                                        نوع صندلی
                                                    </label>
                                                    <select
                                                        value={formData.seatConfig?.[editingSeat]?.type || 'standard'}
                                                        onChange={(e) => {
                                                            setFormData(prev => ({
                                                                ...prev,
                                                                seatConfig: {
                                                                    ...prev.seatConfig,
                                                                    [editingSeat]: {
                                                                        ...prev.seatConfig?.[editingSeat],
                                                                        type: e.target.value
                                                                    }
                                                                }
                                                            }));
                                                        }}
                                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                                    >
                                                        <option value="standard">استاندارد</option>    
                                                        <option value="vip">VIP</option>
                                                        <option value="accessible">معلولین</option>
                                                    </select>
                                                </div>

                                                {/* وضعیت صندلی */}
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                                        وضعیت صندلی
                                                    </label>
                                                    <select
                                                        value={formData.seatConfig?.[editingSeat]?.status || 'free'}
                                                        onChange={(e) => {
                                                            setFormData(prev => ({
                                                                ...prev,
                                                                seatConfig: {
                                                                    ...prev.seatConfig,
                                                                    [editingSeat]: {
                                                                        ...prev.seatConfig?.[editingSeat],
                                                                        status: e.target.value
                                                                    }
                                                                }
                                                            }));
                                                        }}
                                                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                                                    >
                                                        <option value="free">آزاد</option>
                                                        <option value="blocked">مسدود</option>
                                                    </select>
                                                </div>

                                                {/* دکمه ذخیره */}
                                                <button
                                                    onClick={() => {
                                                        showSuccessModal('تنظیمات صندلی ذخیره شد');
                                                        setEditingSeat(null);
                                                    }}
                                                    className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                                                >
                                                    ذخیره
                                                </button>

                                                {/* دکمه ریست */}
                                                <button
                                                    onClick={() => {
                                                        setFormData(prev => {
                                                            const newConfig = { ...prev.seatConfig };
                                                            delete newConfig[editingSeat];
                                                            return { ...prev, seatConfig: newConfig };
                                                        });
                                                        showSuccessModal('تنظیمات صندلی ریست شد');
                                                        setEditingSeat(null);
                                                    }}
                                                    className="w-full bg-gray-600 text-white py-2 rounded-lg hover:bg-gray-700 transition-colors font-medium"
                                                >
                                                    ریست به حالت پیش‌فرض
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="bg-gray-100 rounded-lg p-6 text-center text-gray-500">
                                            <Settings className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                            <p>یک صندلی انتخاب کنید برای تنظیمات</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="flex items-center justify-between p-6 border-t border-gray-200">
                            <div className="text-sm text-gray-600">
                                <span className="font-medium">تعداد کل: </span>{formData.total_seats} صندلی
                            </div>
                            <button
                                onClick={() => setShowSeatSettings(false)}
                                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                            >
                                بستن
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </TransportOperatorLayout>
    );
}

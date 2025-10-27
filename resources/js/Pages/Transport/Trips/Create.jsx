import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { FaArrowLeft, FaArrowRight, FaCalendarAlt, FaClock, FaMapMarkerAlt, FaBus, FaDollarSign, FaUsers, FaWifi, FaPlug, FaWheelchair, FaSave, FaPlus, FaExclamationTriangle, FaCheckCircle, FaCog, FaFileAlt, FaEye, FaCheck, FaTimes, FaUser, FaCar, FaRoute, FaCreditCard, FaShieldAlt, FaGlobe } from 'react-icons/fa';
import { useAlert, AlertContainer } from '@/Components/Alert';
import BackButton from '@/Components/BackButton';
import { Bus } from 'lucide-react';

// Bus Seat Map Component
const BusSeatMap = ({ totalSeats, selectedSeats = [], onSeatSelect }) => {
    // Create realistic bus layout with proper seat arrangement
    const createBusLayout = (seats) => {
        if (seats <= 20) {
            // Small bus: 2+1 configuration (2 seats + aisle + 1 seat)
            return {
                rows: Math.ceil(seats / 3),
                leftSeats: 2,
                rightSeats: 1,
                aislePosition: 1,
                layout: 'small'
            };
        } else if (seats <= 40) {
            // Medium bus: 2+2 configuration (2 seats + aisle + 2 seats)
            return {
                rows: Math.ceil(seats / 4),
                leftSeats: 2,
                rightSeats: 2,
                aislePosition: 1,
                layout: 'medium'
            };
        } else {
            // Large bus: 2+2 configuration
            return {
                rows: Math.ceil(seats / 4),
                leftSeats: 2,
                rightSeats: 2,
                aislePosition: 1,
                layout: 'large'
            };
        }
    };

    const busLayout = createBusLayout(totalSeats);
    const { rows, leftSeats, rightSeats, aislePosition, layout } = busLayout;

    const renderSeat = (seatNumber, isSelected) => {
        return (
            <div
                key={seatNumber}
                className={`w-10 h-10 rounded-lg border-2 flex items-center justify-center text-xs font-bold cursor-pointer transition-all duration-200 ${
                    isSelected
                        ? 'bg-blue-500 border-blue-600 text-white shadow-lg transform scale-105'
                        : 'bg-white border-gray-400 text-gray-700 hover:border-blue-500 hover:bg-blue-50 hover:shadow-md'
                }`}
                onClick={() => onSeatSelect(seatNumber)}
                title={`صندلی ${seatNumber}`}
            >
                {seatNumber}
            </div>
        );
    };

    const renderBusRow = (rowIndex) => {
        const leftSeatsArray = [];
        const rightSeatsArray = [];
        const aisle = <div className="w-6"></div>; // Aisle space

        // Calculate seat numbers for this row
        const leftStart = rowIndex * (leftSeats + rightSeats) + 1;
        const rightStart = leftStart + leftSeats;

        // Left side seats
        for (let i = 0; i < leftSeats; i++) {
            const seatNumber = leftStart + i;
            if (seatNumber <= totalSeats) {
                leftSeatsArray.push(renderSeat(seatNumber, selectedSeats.includes(seatNumber)));
            } else {
                leftSeatsArray.push(<div key={`empty-left-${rowIndex}-${i}`} className="w-10 h-10"></div>);
            }
        }

        // Right side seats
        for (let i = 0; i < rightSeats; i++) {
            const seatNumber = rightStart + i;
            if (seatNumber <= totalSeats) {
                rightSeatsArray.push(renderSeat(seatNumber, selectedSeats.includes(seatNumber)));
            } else {
                rightSeatsArray.push(<div key={`empty-right-${rowIndex}-${i}`} className="w-10 h-10"></div>);
            }
        }

        return (
            <div key={rowIndex} className="flex items-center justify-center space-x-3 space-x-reverse">
                {/* Left side seats */}
                <div className="flex space-x-1 space-x-reverse">
                    {leftSeatsArray}
                </div>

                {/* Aisle */}
                {aisle}

                {/* Right side seats */}
                <div className="flex space-x-1 space-x-reverse">
                    {rightSeatsArray}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            {/* Bus Header */}
            <div className="text-center">
                <div className="inline-flex items-center space-x-3 space-x-reverse bg-gradient-to-r from-blue-100 to-blue-200 px-6 py-3 rounded-xl shadow-sm">
                    <FaBus className="w-6 h-6 text-blue-600" />
                    <span className="text-lg font-bold text-blue-800">
                        نقشه اتوبوس ({totalSeats} صندلی)
                    </span>
                </div>
            </div>

            {/* Bus Structure */}
            <div className="bg-gradient-to-b from-gray-50 to-gray-100 rounded-2xl p-8 border-4 border-gray-300 shadow-xl">
                {/* Front of Bus - Driver Area */}
                <div className="text-center mb-8">
                    <div className="inline-block bg-gradient-to-r from-yellow-200 to-yellow-300 px-6 py-3 rounded-xl shadow-md border-2 border-yellow-400">
                        <div className="flex items-center space-x-2 space-x-reverse">
                            <FaUser className="w-5 h-5 text-yellow-800" />
                            <span className="text-lg font-bold text-yellow-900">راننده</span>
                        </div>
                    </div>
                </div>

                {/* Bus Body */}
                <div className="bg-white rounded-xl p-6 border-2 border-gray-400 shadow-inner">
                    {/* Seats Grid */}
                    <div className="space-y-3">
                        {Array.from({ length: rows }, (_, rowIndex) => renderBusRow(rowIndex))}
                    </div>
                </div>

                {/* Bus Back */}
                <div className="text-center mt-6">
                    <div className="inline-block bg-gray-300 px-4 py-2 rounded-lg">
                        <span className="text-sm font-medium text-gray-700">عقب اتوبوس</span>
                    </div>
                </div>
            </div>

            {/* Legend and Controls */}
            <div className="bg-white rounded-xl p-6 border-2 border-gray-200 shadow-lg">
                {/* Legend */}
                <div className="flex items-center justify-center space-x-8 space-x-reverse text-sm mb-6">
                    <div className="flex items-center space-x-2 space-x-reverse">
                        <div className="w-6 h-6 bg-white border-2 border-gray-400 rounded-lg shadow-sm"></div>
                        <span className="font-medium text-gray-700">صندلی خالی</span>
                    </div>
                    <div className="flex items-center space-x-2 space-x-reverse">
                        <div className="w-6 h-6 bg-blue-500 border-2 border-blue-600 rounded-lg shadow-md"></div>
                        <span className="font-medium text-gray-700">صندلی انتخاب شده</span>
                    </div>
                </div>

                {/* Selection Summary */}
                {selectedSeats.length > 0 && (
                    <div className="text-center">
                        <div className="inline-block bg-gradient-to-r from-blue-100 to-blue-200 px-6 py-3 rounded-xl shadow-md border-2 border-blue-300">
                            <span className="text-lg font-bold text-blue-800">
                                {selectedSeats.length} صندلی انتخاب شده: {selectedSeats.sort((a, b) => a - b).join(', ')}
                            </span>
                        </div>
                    </div>
                )}

                {/* Instructions */}
                <div className="text-center mt-4">
                    <p className="text-sm text-gray-600 font-medium">
                        برای انتخاب یا لغو انتخاب صندلی، روی شماره صندلی کلیک کنید
                    </p>
                </div>
            </div>
        </div>
    );
};

export default function CreateTrip({ routes, vehicles, drivers = [], terminals = [] }) {
    const [currentStep, setCurrentStep] = useState(1);
    const [isDraft, setIsDraft] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [stepValidation, setStepValidation] = useState({});
    const [isProcessing, setIsProcessing] = useState(false);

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
    const [formData, setFormData] = useState({
        // Step 1: Basic Info
        route_id: '',
        trip_title: '',
        trip_type: 'one_way',
        notes_internal: '',

        // Step 2: Vehicle & Seatmap
        vehicle_id: '',
        bus_number: '',
        bus_type: '',
        total_seats: '',
        available_seats: '',
        selectedSeats: [],

        // Step 3: Schedule & Recurrence
        departure_date: '',
        departure_time: '',
        arrival_time: '',
        departure_terminal_id: '',
        arrival_terminal_id: '',

        // Step 4: Pricing & Inventory
        price: '',
        base_price: '',
        child_price: '',
        senior_price: '',
        student_price: '',
        tax_percentage: '',
        agent_commission_percent: '',

        // Step 5: Policies & Notices
        is_active: true,
        is_online_booking: true,
        is_agency_booking: true,
        allow_cancellation: true,
        cancellation_hours: 24,
        notes_public: '',
        refund_rules: '',

        // Step 6: Review & Publish
        status: 'draft'
    });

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
                if (!formData.departure_date) {
                    errors.departure_date = 'تاریخ حرکت الزامی است';
                } else if (formData.departure_date < today) {
                    errors.departure_date = 'تاریخ حرکت نمی‌تواند در گذشته باشد';
                }
                if (!formData.departure_time) {
                    errors.departure_time = 'ساعت حرکت الزامی است';
                }
                if (!formData.arrival_time) {
                    errors.arrival_time = 'ساعت رسیدن الزامی است';
                } else if (formData.departure_time && formData.arrival_time && formData.departure_time >= formData.arrival_time) {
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
            available_seats: formData.total_seats
        };

        console.log('Submitting trip data:', submitData);

        setIsProcessing(true);

        router.post('/transport/trips', submitData, {
            onSuccess: () => {
                setIsProcessing(false);
                showSuccessModal(
                    'سفر با موفقیت ایجاد شد',
                    'سفر جدید با موفقیت منتشر شد.',
                    { duration: 3000 }
                );
            },
            onError: (errors) => {
                setIsProcessing(false);
                console.error('Submission errors:', errors);
                showErrorModal(
                    'خطا در ایجاد سفر',
                    'خطایی در ایجاد سفر رخ داد. لطفاً دوباره تلاش کنید.',
                    { duration: 5000 }
                );
            }
        });
    };

    const handleSaveDraft = () => {
        const draftData = {
            ...formData,
            status: 'draft',
            available_seats: formData.total_seats
        };

        setIsProcessing(true);

        router.post('/transport/trips', draftData, {
            onSuccess: () => {
                setIsProcessing(false);
                showSuccessModal(
                    'پیش‌نویس ذخیره شد',
                    'سفر به عنوان پیش‌نویس ذخیره شد.',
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
                        placeholder="مثال: کابل → هرات - VIP"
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
                    <label className="block text-sm font-medium text-gray-700">نقشه صندلی‌ها</label>
                    <div className="border border-gray-200 rounded-lg p-4 bg-white">
                        {formData.total_seats ? (
                            <BusSeatMap
                                totalSeats={parseInt(formData.total_seats)}
                                selectedSeats={formData.selectedSeats || []}
                                onSeatSelect={(seatNumber) => {
                                    const currentSeats = formData.selectedSeats || [];
                                    const isSelected = currentSeats.includes(seatNumber);
                                    const newSeats = isSelected
                                        ? currentSeats.filter(s => s !== seatNumber)
                                        : [...currentSeats, seatNumber];
                                    setFormData(prev => ({ ...prev, selectedSeats: newSeats }));
                                }}
                            />
                        ) : (
                            <div className="text-center py-8 text-gray-500">
                                <FaBus className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                                <p>ابتدا اتوبوس را انتخاب کنید تا نقشه صندلی‌ها نمایش داده شود</p>
                            </div>
                        )}
                    </div>
                </div>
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
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label htmlFor="departure_date" className="block text-sm font-medium text-gray-700">
                                تاریخ حرکت <span className="text-red-500">*</span>
                            </label>
                            <input
                                id="departure_date"
                                type="date"
                                value={formData.departure_date}
                                onChange={(e) => handleInputChange('departure_date', e.target.value)}
                                min={new Date().toISOString().split('T')[0]}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            />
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
                                {routes.find(r => r.id.toString() === formData.route_id)?.origin_city?.name} →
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
            <Head title="ایجاد سفر جدید" />

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="space-y-6">
                    {/* Header */}
                    <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <BackButton href={route('transport.trips.upcoming')} />
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">ایجاد سفر جدید</h1>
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
                                                <span>در حال انتشار...</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>انتشار سفر</span>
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
        </TransportOperatorLayout>
    );
}

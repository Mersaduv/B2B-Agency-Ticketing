import React, { useState, useEffect } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { FaArrowLeft, FaBus, FaUser, FaCog, FaWifi, FaPlug, FaWheelchair, FaSave, FaCheck, FaExclamationTriangle, FaCalendarAlt, FaPhone, FaEnvelope, FaMapMarkerAlt, FaIdCard, FaShieldAlt, FaCar, FaRoute, FaCreditCard, FaGlobe } from 'react-icons/fa';
import { useAlert, AlertContainer } from '@/Components/Alert';
import BackButton from '@/Components/BackButton';
import MultiSelect from '@/Components/ui/multi-select';

import { asList } from '@/Utils/pageList';

export default function EditVehicle({ vehicle, vehicleTypes = [], drivers: driversProp = [] }) {
    const drivers = asList(driversProp);
    const [currentStep, setCurrentStep] = useState(1);
    const [isProcessing, setIsProcessing] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [stepValidation, setStepValidation] = useState({});

    // Alert system
    const { alerts, showErrorModal, showSuccessModal, hideAlert } = useAlert();

    const totalSteps = 4;
    const stepTitles = [
        'اطلاعات پایه اتوبوس',
        'ویژگی‌ها و امکانات',
        'راننده و وضعیت',
        'بررسی و ثبت'
    ];

    // Initialize form data with vehicle data
    const [formData, setFormData] = useState({
        // Step 1: Basic Info
        bus_number: vehicle?.bus_number || '',
        bus_type: vehicle?.bus_type || '',
        model: vehicle?.model || '',
        year: vehicle?.year || '',
        seat_capacity: vehicle?.seat_capacity || '',

        // Step 2: Features
        features: {
            wifi: vehicle?.features?.wifi || false,
            charging_ports: vehicle?.features?.charging_ports || false,
            wheelchair_accessible: vehicle?.features?.wheelchair_accessible || false,
            air_conditioning: vehicle?.features?.air_conditioning || false,
            entertainment_system: vehicle?.features?.entertainment_system || false,
            refreshments: vehicle?.features?.refreshments || false,
            toilet: vehicle?.features?.toilet || false,
            reclining_seats: vehicle?.features?.reclining_seats || false
        },

        // Step 3: Driver & Status
        driver_ids: vehicle?.driver_ids || [],
        status: vehicle?.status || 'active',

        // Step 4: Review & Submit
        notes: ''
    });

    // Removed useForm as we're managing state manually

    // Handle input changes to prevent focus loss (like Agency Registration)
    const handleInputChange = (field, value) => {
        const newData = { ...formData, [field]: value };
        setFormData(newData);

        // Clear validation error for this field when user starts typing
        if (validationErrors[field]) {
            setValidationErrors(prev => {
                const newErrors = { ...prev };
                delete newErrors[field];
                return newErrors;
            });
        }
    };

    // Handle nested object changes (features)
    const handleFeatureChange = (feature, value) => {
        const newFeatures = { ...formData.features, [feature]: value };
        const newData = { ...formData, features: newFeatures };
        setFormData(newData);
    };

    // Comprehensive validation function
    const validateStep = (step) => {
        const errors = {};
        const currentYear = new Date().getFullYear();

        switch (step) {
            case 1:
                if (!formData.bus_number || formData.bus_number.trim() === '') {
                    errors.bus_number = 'شماره اتوبوس الزامی است';
                } else if (formData.bus_number.length > 50) {
                    errors.bus_number = 'شماره اتوبوس نمی‌تواند بیش از 50 کاراکتر باشد';
                }
                if (!formData.bus_type || formData.bus_type.trim() === '') {
                    errors.bus_type = 'نوع اتوبوس الزامی است';
                } else if (formData.bus_type.length > 100) {
                    errors.bus_type = 'نوع اتوبوس نمی‌تواند بیش از 100 کاراکتر باشد';
                }
                if (!formData.model || formData.model.trim() === '') {
                    errors.model = 'مدل اتوبوس الزامی است';
                } else if (formData.model.length > 100) {
                    errors.model = 'مدل اتوبوس نمی‌تواند بیش از 100 کاراکتر باشد';
                }
                if (!formData.year || formData.year === '') {
                    errors.year = 'سال ساخت الزامی است';
                } else if (isNaN(formData.year) || Number(formData.year) < 1990 || Number(formData.year) > currentYear + 1) {
                    errors.year = `سال ساخت باید بین 1990 تا ${currentYear + 1} باشد`;
                }
                if (!formData.seat_capacity || formData.seat_capacity === '') {
                    errors.seat_capacity = 'ظرفیت صندلی الزامی است';
                } else if (isNaN(formData.seat_capacity) || Number(formData.seat_capacity) < 1 || Number(formData.seat_capacity) > 100) {
                    errors.seat_capacity = 'ظرفیت صندلی باید بین 1 تا 100 باشد';
                }
                break;

            case 2:
                // Features validation is optional, no errors needed
                break;

            case 3:
                // Validate drivers if any selected
                if (formData.driver_ids && formData.driver_ids.length > 0 && drivers.length > 0) {
                    formData.driver_ids.forEach(driverId => {
                        const driverExists = drivers.find(d => d.id.toString() === driverId.toString());
                        if (!driverExists) {
                            errors.driver_ids = 'یک یا چند راننده انتخاب شده معتبر نیست';
                        }
                    });
                }
                if (!formData.status) {
                    errors.status = 'وضعیت اتوبوس الزامی است';
                }
                break;

            case 4:
                if (formData.notes && formData.notes.length > 1000) {
                    errors.notes = 'توضیحات نمی‌تواند بیش از 1000 کاراکتر باشد';
                }
                break;
        }

        return errors;
    };

    // Wizard Navigation
    const nextStep = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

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

        // Validate all steps before submission
        let allValid = true;
        const allErrors = {};

        for (let i = 1; i <= 4; i++) {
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

        // Prepare data for submission
        const submitData = {
            bus_number: formData.bus_number,
            bus_type: formData.bus_type,
            model: formData.model,
            year: formData.year,
            seat_capacity: formData.seat_capacity,
            features: formData.features,
            driver_ids: formData.driver_ids,
            status: formData.status
        };

        console.log('Submitting data:', submitData);

        setIsProcessing(true);

        router.put(route('transport.fleet.vehicles.update', vehicle.id), submitData, {
            onSuccess: () => {
                setIsProcessing(false);
                showSuccessModal(
                    'اتوبوس با موفقیت ویرایش شد',
                    'تغییرات با موفقیت ذخیره شد.',
                    { duration: 3000 }
                );
            },
            onError: (errors) => {
                setIsProcessing(false);
                console.error('Submission errors:', errors);
                showErrorModal(
                    'خطا در ویرایش اتوبوس',
                    'خطایی در ویرایش اتوبوس رخ داد. لطفاً دوباره تلاش کنید.',
                    { duration: 5000 }
                );
            }
        });
    };

    const canProceedToNext = () => {
        const stepErrors = validateStep(currentStep);
        return Object.keys(stepErrors).length === 0;
    };

    // Step Components
    const Step1BasicInfo = () => (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg ml-3">
                        <FaBus className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">اطلاعات پایه اتوبوس</h3>
                        <p className="text-sm text-gray-600">اطلاعات اولیه اتوبوس را ویرایش کنید</p>
                    </div>
                </div>
            </div>
            <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label htmlFor="bus_number" className="block text-sm font-medium text-gray-700">
                            شماره اتوبوس <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="bus_number"
                            type="text"
                            value={formData.bus_number}
                            onChange={(e) => handleInputChange('bus_number', e.target.value)}
                            placeholder="مثال: BUS-001"
                            maxLength={50}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        {validationErrors.bus_number && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.bus_number}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="bus_type" className="block text-sm font-medium text-gray-700">
                            نوع اتوبوس <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="bus_type"
                            type="text"
                            value={formData.bus_type}
                            onChange={(e) => handleInputChange('bus_type', e.target.value)}
                            placeholder="مثال: VIP, معمولی, لوکس"
                            maxLength={100}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        {validationErrors.bus_type && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.bus_type}
                            </p>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label htmlFor="model" className="block text-sm font-medium text-gray-700">
                            مدل اتوبوس <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="model"
                            type="text"
                            value={formData.model}
                            onChange={(e) => handleInputChange('model', e.target.value)}
                            placeholder="مثال: Mercedes-Benz Tourismo"
                            maxLength={100}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        {validationErrors.model && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.model}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="year" className="block text-sm font-medium text-gray-700">
                            سال ساخت <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="year"
                            type="number"
                            min="1990"
                            max={new Date().getFullYear() + 1}
                            value={formData.year}
                            onChange={(e) => handleInputChange('year', e.target.value)}
                            placeholder="2024"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        {validationErrors.year && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.year}
                            </p>
                        )}
                    </div>
                </div>

                <div className="space-y-2">
                    <label htmlFor="seat_capacity" className="block text-sm font-medium text-gray-700">
                        ظرفیت صندلی <span className="text-red-500">*</span>
                    </label>
                    <input
                        id="seat_capacity"
                        type="number"
                        min="1"
                        max="100"
                        value={formData.seat_capacity}
                        onChange={(e) => handleInputChange('seat_capacity', e.target.value)}
                        placeholder="تعداد صندلی‌ها"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {validationErrors.seat_capacity && (
                        <p className="text-sm text-red-600 flex items-center">
                            <FaExclamationTriangle className="w-4 h-4 ml-1" />
                            {validationErrors.seat_capacity}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );

    const Step2Features = () => (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                    <div className="p-2 bg-green-100 rounded-lg ml-3">
                        <FaCog className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">ویژگی‌ها و امکانات</h3>
                        <p className="text-sm text-gray-600">امکانات و ویژگی‌های اتوبوس را ویرایش کنید</p>
                    </div>
                </div>
            </div>
            <div className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                        <h4 className="font-semibold text-gray-900">امکانات دیجیتال</h4>
                        <div className="space-y-3">
                            <label className="flex items-center space-x-3 space-x-reverse cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.features.wifi}
                                    onChange={(e) => handleFeatureChange('wifi', e.target.checked)}
                                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                />
                                <FaWifi className="w-5 h-5 text-blue-600" />
                                <span className="text-sm font-medium text-gray-700">WiFi رایگان</span>
                            </label>

                            <label className="flex items-center space-x-3 space-x-reverse cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.features.charging_ports}
                                    onChange={(e) => handleFeatureChange('charging_ports', e.target.checked)}
                                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                />
                                <FaPlug className="w-5 h-5 text-blue-600" />
                                <span className="text-sm font-medium text-gray-700">پورت شارژ</span>
                            </label>

                            <label className="flex items-center space-x-3 space-x-reverse cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.features.entertainment_system}
                                    onChange={(e) => handleFeatureChange('entertainment_system', e.target.checked)}
                                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                />
                                <FaGlobe className="w-5 h-5 text-blue-600" />
                                <span className="text-sm font-medium text-gray-700">سیستم سرگرمی</span>
                            </label>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <h4 className="font-semibold text-gray-900">امکانات رفاهی</h4>
                        <div className="space-y-3">
                            <label className="flex items-center space-x-3 space-x-reverse cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.features.air_conditioning}
                                    onChange={(e) => handleFeatureChange('air_conditioning', e.target.checked)}
                                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                />
                                <FaCog className="w-5 h-5 text-blue-600" />
                                <span className="text-sm font-medium text-gray-700">تهویه مطبوع</span>
                            </label>

                            <label className="flex items-center space-x-3 space-x-reverse cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formData.features.refreshments}
                                    onChange={(e) => handleFeatureChange('refreshments', e.target.checked)}
                                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                                />
                                <FaCar className="w-5 h-5 text-blue-600" />
                                <span className="text-sm font-medium text-gray-700">وعده غذایی</span>
                            </label>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">امکانات ویژه</h4>
                    <div className="grid grid-cols-1 gap-4">
                        <label className="flex items-center space-x-3 space-x-reverse cursor-pointer">
                            <input
                                type="checkbox"
                                checked={formData.features.wheelchair_accessible}
                                onChange={(e) => handleFeatureChange('wheelchair_accessible', e.target.checked)}
                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <FaWheelchair className="w-5 h-5 text-blue-600" />
                            <span className="text-sm font-medium text-gray-700">دسترسی ویلچر</span>
                        </label>

                        <label className="flex items-center space-x-3 space-x-reverse cursor-pointer">
                            <input
                                type="checkbox"
                                checked={formData.features.reclining_seats}
                                onChange={(e) => handleFeatureChange('reclining_seats', e.target.checked)}
                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <FaUser className="w-5 h-5 text-blue-600" />
                            <span className="text-sm font-medium text-gray-700">صندلی‌های تخت‌شو</span>
                        </label>
                    </div>
                </div>
            </div>
        </div>
    );

    const Step3DriverStatus = () => (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                    <div className="p-2 bg-purple-100 rounded-lg ml-3">
                        <FaUser className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">راننده و وضعیت</h3>
                        <p className="text-sm text-gray-600">راننده و وضعیت فعلی اتوبوس را ویرایش کنید</p>
                    </div>
                </div>
            </div>
            <div className="p-6 space-y-6">
                <div className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                        رانندگان (اختیاری - می‌توانید چند راننده انتخاب کنید)
                    </label>
                    <MultiSelect
                        options={drivers.map(driver => ({
                            id: driver.id,
                            name: `${driver.name} - ${driver.license_number}`
                        }))}
                        selectedValues={formData.driver_ids}
                        onChange={(values) => handleInputChange('driver_ids', values)}
                        placeholder="جستجو و انتخاب رانندگان..."
                        displayKey="name"
                        valueKey="id"
                        searchKeys={["name"]}
                    />
                    {validationErrors.driver_ids && (
                        <p className="text-sm text-red-600 flex items-center">
                            <FaExclamationTriangle className="w-4 h-4 ml-1" />
                            {validationErrors.driver_ids}
                        </p>
                    )}
                </div>

                <div className="space-y-2">
                    <label htmlFor="status" className="block text-sm font-medium text-gray-700">
                        وضعیت اتوبوس <span className="text-red-500">*</span>
                    </label>
                    <select
                        id="status"
                        value={formData.status}
                        onChange={(e) => handleInputChange('status', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    >
                        <option value="active">فعال</option>
                        <option value="maintenance">در حال تعمیر</option>
                        <option value="inactive">غیرفعال</option>
                    </select>
                    {validationErrors.status && (
                        <p className="text-sm text-red-600 flex items-center">
                            <FaExclamationTriangle className="w-4 h-4 ml-1" />
                            {validationErrors.status}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );

    const Step4Review = () => (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                    <div className="p-2 bg-green-100 rounded-lg ml-3">
                        <FaCheck className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">بررسی و ثبت</h3>
                        <p className="text-sm text-gray-600">اطلاعات را بررسی کنید و تغییرات را ذخیره کنید</p>
                    </div>
                </div>
            </div>
            <div className="p-6 space-y-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h3 className="font-semibold text-blue-900 mb-2">خلاصه اطلاعات اتوبوس</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="font-medium">شماره اتوبوس:</span>
                            <span className="mr-2">{formData.bus_number}</span>
                        </div>
                        <div>
                            <span className="font-medium">نوع:</span>
                            <span className="mr-2">{formData.bus_type}</span>
                        </div>
                        <div>
                            <span className="font-medium">مدل:</span>
                            <span className="mr-2">{formData.model}</span>
                        </div>
                        <div>
                            <span className="font-medium">سال ساخت:</span>
                            <span className="mr-2">{formData.year}</span>
                        </div>
                        <div>
                            <span className="font-medium">ظرفیت:</span>
                            <span className="mr-2">{formData.seat_capacity} صندلی</span>
                        </div>
                        <div>
                            <span className="font-medium">وضعیت:</span>
                            <span className="mr-2">
                                {formData.status === 'active' ? 'فعال' :
                                 formData.status === 'maintenance' ? 'در حال تعمیر' : 'غیرفعال'}
                            </span>
                        </div>
                        {formData.driver_ids && formData.driver_ids.length > 0 && (
                            <div className="md:col-span-2">
                                <span className="font-medium">رانندگان:</span>
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {formData.driver_ids.map(driverId => {
                                        const driver = drivers.find(d => d.id.toString() === driverId.toString());
                                        return driver ? (
                                            <span key={driverId} className="inline-flex items-center px-3 py-1 bg-blue-100 text-blue-800 rounded-lg text-sm">
                                                {driver.name} - {driver.license_number}
                                            </span>
                                        ) : null;
                                    })}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">امکانات انتخاب شده</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                        {Object.entries(formData.features).map(([feature, enabled]) => {
                            if (!enabled) return null;
                            const featureNames = {
                                wifi: 'WiFi',
                                charging_ports: 'پورت شارژ',
                                wheelchair_accessible: 'دسترسی ویلچر',
                                air_conditioning: 'تهویه مطبوع',
                                entertainment_system: 'سیستم سرگرمی',
                                refreshments: 'نوشیدنی',
                                toilet: 'سرویس بهداشتی',
                                reclining_seats: 'صندلی تخت‌شو'
                            };
                            return (
                                <div key={feature} className="bg-green-100 text-green-800 px-3 py-2 rounded-lg text-sm font-medium">
                                    {featureNames[feature]}
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="space-y-2">
                    <label htmlFor="notes" className="block text-sm font-medium text-gray-700">
                        توضیحات اضافی (اختیاری)
                    </label>
                    <textarea
                        id="notes"
                        value={formData.notes}
                        onChange={(e) => handleInputChange('notes', e.target.value)}
                        placeholder="توضیحات اضافی در مورد اتوبوس..."
                        rows={3}
                        maxLength={1000}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                    {validationErrors.notes && (
                        <p className="text-sm text-red-600 flex items-center">
                            <FaExclamationTriangle className="w-4 h-4 ml-1" />
                            {validationErrors.notes}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );

    return (
        <TransportOperatorLayout>
            <Head title="ویرایش اتوبوس" />

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="space-y-6">
                    {/* Header */}
                    <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <BackButton href="/transport/fleet/vehicles" />
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">ویرایش اتوبوس</h1>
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
                            {Array.from({ length: totalSteps }, (_, i) => i + 1).map((step) => (
                                <div
                                    key={step}
                                    className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium transition-all duration-200 cursor-default ${
                                        step === currentStep
                                            ? 'bg-blue-600 text-white shadow-lg'
                                            : step < currentStep
                                            ? 'bg-green-500 text-white shadow-md'
                                            : 'bg-gray-200 text-gray-600'
                                    }`}
                                >
                                    {step < currentStep ? <FaCheck className="w-4 h-4" /> : step}
                                </div>
                            ))}
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Step Content */}
                        {currentStep === 1 && Step1BasicInfo()}
                        {currentStep === 2 && Step2Features()}
                        {currentStep === 3 && Step3DriverStatus()}
                        {currentStep === 4 && Step4Review()}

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
                                        onClick={nextStep}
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
                                                <span>در حال ذخیره...</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>ذخیره تغییرات</span>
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

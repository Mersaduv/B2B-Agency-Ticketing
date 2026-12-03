import React, { useState, useEffect } from 'react';
import { formatDate, formatTime, formatDateTime } from '@/Utils/formatters';
import { Head, Link, useForm } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { FaArrowLeft, FaUser, FaIdCard, FaPhone, FaEnvelope, FaMapMarkerAlt, FaCalendarAlt, FaSave, FaCheck, FaExclamationTriangle, FaShieldAlt, FaClock, FaGraduationCap } from 'react-icons/fa';
import { useAlert, AlertContainer } from '@/Components/Alert';
import BackButton from '@/Components/BackButton';
import JalaliDateInput from '@/Components/JalaliDateInput';

export default function EditDriver({ driver }) {
    const [currentStep, setCurrentStep] = useState(1);
    const [isProcessing, setIsProcessing] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [stepValidation, setStepValidation] = useState({});

    // Alert system
    const { alerts, showErrorModal, showSuccessModal, hideAlert } = useAlert();

    const totalSteps = 3;
    const stepTitles = [
        'اطلاعات شخصی',
        'اطلاعات لایسنس',
        'بررسی و ثبت'
    ];

    // Local state management (like Agency Registration)
    const [formData, setFormData] = useState({
        // Step 1: Personal Info
        name: driver?.name || '',
        national_id: driver?.national_id || '',
        phone: driver?.phone || '',
        email: driver?.email || '',
        address: driver?.address || '',

        // Step 2: License Info
        license_number: driver?.license_number || '',
        license_expiry: driver?.license_expiry ? new Date(driver.license_expiry).toISOString().split('T')[0] : '',
        experience_years: driver?.experience_years || '',

        // Step 3: Review & Submit
        status: driver?.status || 'active',
        notes: driver?.notes || ''
    });

    const { data, setData, post, processing, errors, put } = useForm(formData);

    // Handle input changes to prevent focus loss (like Agency Registration)
    const handleInputChange = (field, value) => {
        const newData = { ...formData, [field]: value };
        setFormData(newData);
        // setData را برای validation اضافه می‌کنیم
        setData(field, value);
    };

    // Afghan phone number validation functions
    const validateAfghanMobile = (phone) => {
        // Afghan mobile numbers: 07xxxxxxxx (10 digits total)
        const mobileRegex = /^07[0-9]{8}$/;
        return mobileRegex.test(phone);
    };

    const validateEmail = (email) => {
        // Email validation: any@any.any format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    // Comprehensive validation function
    const validateStep = (step) => {
        const errors = {};
        const currentYear = new Date().getFullYear();

        switch (step) {
            case 1:
                if (!formData.name || formData.name.trim() === '') {
                    errors.name = 'نام راننده الزامی است';
                } else if (formData.name.length > 100) {
                    errors.name = 'نام راننده نمی‌تواند بیش از 100 کاراکتر باشد';
                }
                if (!formData.national_id || formData.national_id.trim() === '') {
                    errors.national_id = 'شماره تذکره الزامی است';
                } else if (formData.national_id.length > 50) {
                    errors.national_id = 'شماره تذکره نمی‌تواند بیش از 50 کاراکتر باشد';
                }
                if (!formData.phone || formData.phone.trim() === '') {
                    errors.phone = 'شماره تلفن الزامی است';
                } else if (!validateAfghanMobile(formData.phone)) {
                    errors.phone = 'شماره موبایل باید 10 رقم و با 07 شروع شود';
                }
                if (formData.email && !validateEmail(formData.email)) {
                    errors.email = 'فرمت ایمیل صحیح نیست (مثال: user@domain.com)';
                }
                if (!formData.address || formData.address.trim() === '') {
                    errors.address = 'آدرس الزامی است';
                } else if (formData.address.length > 500) {
                    errors.address = 'آدرس نمی‌تواند بیش از 500 کاراکتر باشد';
                }
                break;

            case 2:
                if (!formData.license_number || formData.license_number.trim() === '') {
                    errors.license_number = 'شماره لایسنس الزامی است';
                } else if (formData.license_number.length > 50) {
                    errors.license_number = 'شماره لایسنس نمی‌تواند بیش از 50 کاراکتر باشد';
                }
                if (!formData.license_expiry) {
                    errors.license_expiry = 'تاریخ انقضای لایسنس الزامی است';
                } else {
                    const expiryDate = new Date(formData.license_expiry);
                    const today = new Date();
                    if (expiryDate <= today) {
                        errors.license_expiry = 'تاریخ انقضا باید در آینده باشد';
                    }
                }
                if (!formData.experience_years) {
                    errors.experience_years = 'سال‌های تجربه الزامی است';
                } else if (isNaN(formData.experience_years) || parseInt(formData.experience_years) < 0 || parseInt(formData.experience_years) > 50) {
                    errors.experience_years = 'سال‌های تجربه باید بین 0 تا 50 باشد';
                }
                break;

            case 3:
                // فقط validation های مربوط به مرحله 3
                if (formData.notes && formData.notes.length > 1000) {
                    errors.notes = 'توضیحات نمی‌تواند بیش از 1000 کاراکتر باشد';
                }
                break;
        }

        return errors;
    };

    // Wizard Navigation
    const nextStep = (e) => {
        // جلوگیری از submit کردن فرم
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }

        if (currentStep < totalSteps) {
            // فقط validation محلی انجام می‌دهیم، نه submit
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

        // فقط در مرحله آخر submit کنیم
        if (currentStep !== totalSteps) {
            return;
        }

        // Validate all steps before submission
        let allValid = true;
        const allErrors = {};

        for (let i = 1; i <= 3; i++) {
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

        // انتقال تمام formData به useForm
        Object.keys(formData).forEach(key => {
            setData(key, formData[key]);
        });

        put(route('transport.fleet.drivers.update', driver.id), {
            onSuccess: () => {
                showSuccessModal(
                    'راننده با موفقیت ویرایش شد',
                    'اطلاعات راننده با موفقیت به‌روزرسانی شد.',
                    { duration: 3000 }
                );
            },
            onError: (errors) => {
                console.error('Submission errors:', errors);
                showErrorModal(
                    'خطا در ویرایش راننده',
                    'خطایی در ویرایش اطلاعات راننده رخ داد. لطفاً دوباره تلاش کنید.',
                    { duration: 5000 }
                );
            }
        });
    };

    const canProceedToNext = () => {
        const stepErrors = validateStep(currentStep);
        return Object.keys(stepErrors).length === 0;
    };

    const getExperienceLevel = (years) => {
        if (years >= 5) return { level: 'با تجربه', color: 'text-blue-600 bg-blue-50' };
        if (years >= 2) return { level: 'متوسط', color: 'text-blue-600 bg-blue-50' };
        return { level: 'تازه کار', color: 'text-yellow-600 bg-yellow-50' };
    };

    // Step Components
    const Step1PersonalInfo = () => (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg ml-3">
                        <FaUser className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">اطلاعات شخصی</h3>
                        <p className="text-sm text-gray-600">اطلاعات شخصی راننده را وارد کنید</p>
                    </div>
                </div>
            </div>
            <div className="p-6 space-y-6">
                <div className="space-y-2">
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                        نام و نام خانوادگی <span className="text-red-500">*</span>
                    </label>
                    <input
                        id="name"
                        type="text"
                        value={formData.name}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                        placeholder="نام و نام خانوادگی کامل"
                        maxLength={100}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {validationErrors.name && (
                        <p className="text-sm text-red-600 flex items-center">
                            <FaExclamationTriangle className="w-4 h-4 ml-1" />
                            {validationErrors.name}
                        </p>
                    )}
                </div>

                <div className="grid grid-cols-1  gap-6">
                    <div className="space-y-2">
                        <label htmlFor="national_id" className="block text-sm font-medium text-gray-700">
                            شماره تذکره <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="national_id"
                            type="text"
                            value={formData.national_id}
                            onChange={(e) => handleInputChange('national_id', e.target.value)}
                            placeholder="شماره تذکره"
                            maxLength={50}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        {validationErrors.national_id && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.national_id}
                            </p>
                        )}
                    </div>

                    <div>
                        {/* Empty space for grid layout */}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label htmlFor="phone" className="block text-sm font-medium text-gray-700">
                            شماره تلفن همراه <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="phone"
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => handleInputChange('phone', e.target.value)}
                            placeholder="0712345678"
                            maxLength="10"
                            dir="ltr"
                            className={`w-full px-3 py-2 border-2 rounded-lg focus:ring-4 transition-all duration-200 text-left ${
                                formData.phone && !validateAfghanMobile(formData.phone)
                                    ? 'border-red-300 focus:ring-red-100 focus:border-red-500'
                                    : 'border-gray-200 focus:ring-blue-100 focus:border-blue-500'
                            }`}
                        />
                        {formData.phone && !validateAfghanMobile(formData.phone) && (
                            <p className="text-red-500 text-sm">شماره موبایل باید 10 رقم و با 07 شروع شود</p>
                        )}
                        {validationErrors.phone && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.phone}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                            آدرس ایمیل (اختیاری)
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={formData.email}
                            onChange={(e) => handleInputChange('email', e.target.value)}
                            placeholder="example@email.com"
                            dir="ltr"
                            className={`w-full px-3 py-2 border-2 rounded-lg focus:ring-4 transition-all duration-200 text-left ${
                                formData.email && !validateEmail(formData.email)
                                    ? 'border-red-300 focus:ring-red-100 focus:border-red-500'
                                    : 'border-gray-200 focus:ring-blue-100 focus:border-blue-500'
                            }`}
                        />
                        {formData.email && !validateEmail(formData.email) && (
                            <p className="text-red-500 text-sm">فرمت ایمیل صحیح نیست (مثال: user@domain.com)</p>
                        )}
                        {validationErrors.email && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.email}
                            </p>
                        )}
                    </div>
                </div>

                <div className="space-y-2">
                    <label htmlFor="address" className="block text-sm font-medium text-gray-700">
                        آدرس <span className="text-red-500">*</span>
                    </label>
                    <textarea
                        id="address"
                        value={formData.address}
                        onChange={(e) => handleInputChange('address', e.target.value)}
                        placeholder="آدرس کامل محل سکونت"
                        rows={3}
                        maxLength={500}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {validationErrors.address && (
                        <p className="text-sm text-red-600 flex items-center">
                            <FaExclamationTriangle className="w-4 h-4 ml-1" />
                            {validationErrors.address}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );

    const Step2LicenseInfo = () => (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg ml-3">
                        <FaIdCard className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">اطلاعات لایسنس</h3>
                        <p className="text-sm text-gray-600">اطلاعات لایسنس و تجربه راننده</p>
                    </div>
                </div>
            </div>
            <div className="p-6 space-y-6">
                <div className="space-y-2">
                    <label htmlFor="license_number" className="block text-sm font-medium text-gray-700">
                        شماره لایسنس <span className="text-red-500">*</span>
                    </label>
                    <input
                        id="license_number"
                        type="text"
                        value={formData.license_number}
                        onChange={(e) => handleInputChange('license_number', e.target.value)}
                        placeholder="شماره لایسنس رانندگی"
                        maxLength={50}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {validationErrors.license_number && (
                        <p className="text-sm text-red-600 flex items-center">
                            <FaExclamationTriangle className="w-4 h-4 ml-1" />
                            {validationErrors.license_number}
                        </p>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label htmlFor="license_expiry" className="block text-sm font-medium text-gray-700">
                            تاریخ انقضای لایسنس <span className="text-red-500">*</span>
                        </label>
                        <JalaliDateInput
                            id="license_expiry"
                            value={formData.license_expiry}
                            onChange={(v) => handleInputChange('license_expiry', v)}
                            minDate={new Date().toISOString().split('T')[0]}
                            placeholder="تاریخ انقضای لایسنس"
                            inputClass="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        {validationErrors.license_expiry && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.license_expiry}
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label htmlFor="experience_years" className="block text-sm font-medium text-gray-700">
                            سال‌های تجربه <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="experience_years"
                            type="number"
                            min="0"
                            max="50"
                            value={formData.experience_years}
                            onChange={(e) => handleInputChange('experience_years', e.target.value)}
                            placeholder="تعداد سال‌های تجربه"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        {validationErrors.experience_years && (
                            <p className="text-sm text-red-600 flex items-center">
                                <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                {validationErrors.experience_years}
                            </p>
                        )}
                    </div>
                </div>

                {formData.experience_years && (
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-center">
                            <FaGraduationCap className="w-5 h-5 text-blue-600 ml-2" />
                            <span className="font-medium text-blue-900">سطح تجربه:</span>
                            <span className={`mr-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getExperienceLevel(parseInt(formData.experience_years)).color}`}>
                                {getExperienceLevel(parseInt(formData.experience_years)).level}
                            </span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );

    const Step3Review = () => (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center">
                    <div className="p-2 bg-blue-100 rounded-lg ml-3">
                        <FaCheck className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                        <h3 className="text-lg font-semibold text-gray-900">بررسی و ثبت</h3>
                        <p className="text-sm text-gray-600">اطلاعات را بررسی کنید و تغییرات را ثبت کنید</p>
                    </div>
                </div>
            </div>
            <div className="p-6 space-y-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <h3 className="font-semibold text-blue-900 mb-2">خلاصه اطلاعات راننده</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="font-medium">نام:</span>
                            <span className="mr-2">{formData.name}</span>
                        </div>
                        <div>
                            <span className="font-medium">شماره تذکره:</span>
                            <span className="mr-2">{formData.national_id}</span>
                        </div>
                        <div>
                            <span className="font-medium">تلفن:</span>
                            <span className="mr-2">{formData.phone}</span>
                        </div>
                        <div>
                            <span className="font-medium">ایمیل:</span>
                            <span className="mr-2">{formData.email || 'ثبت نشده'}</span>
                        </div>
                        <div>
                            <span className="font-medium">شماره لایسنس:</span>
                            <span className="mr-2">{formData.license_number}</span>
                        </div>
                        <div>
                            <span className="font-medium">انقضای لایسنس:</span>
                            <span className="mr-2">{formData.license_expiry ? formatDate(formData.license_expiry) : ''}</span>
                        </div>
                        <div>
                            <span className="font-medium">تجربه:</span>
                            <span className="mr-2">{formData.experience_years} سال</span>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="font-semibold text-gray-900">آدرس</h3>
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <div className="flex items-start">
                            <FaMapMarkerAlt className="w-4 h-4 text-gray-400 ml-2 mt-1" />
                            <span className="text-sm text-gray-700">{formData.address}</span>
                        </div>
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
                        placeholder="توضیحات اضافی در مورد راننده..."
                        rows={3}
                        maxLength={1000}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
            <Head title="ویرایش راننده" />

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="space-y-6">
                    {/* Header */}
                    <div className="flex justify-between items-center">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <BackButton href="/transport/fleet/drivers" />
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">ویرایش راننده</h1>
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
                                            ? 'bg-blue-500 text-white shadow-md'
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
                        {currentStep === 1 && Step1PersonalInfo()}
                        {currentStep === 2 && Step2LicenseInfo()}
                        {currentStep === 3 && Step3Review()}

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
                                        disabled={processing || !canProceedToNext()}
                                        className={`px-10 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse ${
                                            processing || !canProceedToNext()
                                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                : 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:from-blue-600 hover:to-blue-700 hover:scale-105 shadow-lg'
                                        }`}
                                    >
                                        {processing ? (
                                            <>
                                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                <span>در حال ثبت...</span>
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

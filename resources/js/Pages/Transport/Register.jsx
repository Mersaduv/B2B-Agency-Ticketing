import { Link, useForm } from "@inertiajs/react";
import { useState, useEffect } from "react";
import MainLayout from "@/Layouts/MainLayout";
import {
    FaTruck,
    FaBuilding,
    FaUser,
    FaEnvelope,
    FaPhone,
    FaMapMarkerAlt,
    FaLock,
    FaEye,
    FaEyeSlash,
    FaShieldAlt,
    FaFileContract,
} from "react-icons/fa";

export default function TransportRegister() {
    const [currentStep, setCurrentStep] = useState(1);
    const [isProcessing, setIsProcessing] = useState(false);
    const [provinces, setProvinces] = useState([]);
    const [citySuggestions, setCitySuggestions] = useState([]);
    const [showCitySuggestions, setShowCitySuggestions] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [errorSummary, setErrorSummary] = useState([]);
    const [formData, setFormData] = useState({
        // Step 1: Authentication
        username: "",
        password: "",
        password_confirmation: "",

        // Step 2: Contact Person Information
        contact_name: "",
        contact_email: "",
        contact_phone: "",

        // Step 3: Company Information
        company_name: "",
        company_email: "",
        company_phone: "",
        company_address: "",
        city: "",
        telephone: "",
        fax: "",

        // Terms and Conditions
        terms_accepted: false,
    });

    const { data, setData, post, processing, errors, clearErrors } = useForm(formData);

    const stepLabels = {
        1: "اطلاعات ورود شرکت ترانسپورتی",
        2: "اطلاعات شخص تماس",
        3: "اطلاعات شرکت ترانسپورتی",
    };

    const fieldStepMap = {
        username: 1,
        password: 1,
        password_confirmation: 1,
        contact_name: 2,
        contact_email: 2,
        contact_phone: 2,
        company_name: 3,
        company_email: 3,
        company_phone: 3,
        company_address: 3,
        city: 3,
        telephone: 3,
        fax: 3,
        terms_accepted: 3,
        error: 3,
    };

    const buildErrorSummary = (formErrors) => {
        return Object.entries(formErrors).map(([field, message]) => {
            const normalizedMessage = Array.isArray(message) ? message.join(" ") : message;
            const stepNumber = fieldStepMap[field] ?? 3;
            return {
                field,
                message: normalizedMessage,
                step: stepNumber,
                stepLabel: stepLabels[stepNumber] ?? "پیام سیستم",
            };
        });
    };

    // Load provinces on component mount
    useEffect(() => {
        fetch("/api/provinces")
            .then((response) => response.json())
            .then((data) => {
                if (data.success) {
                    setProvinces(data.data);
                }
            })
            .catch((error) => console.error("Error loading provinces:", error));
    }, []);

    // Search provinces function
    const searchProvinces = (query) => {
        if (query.length < 2) {
            setCitySuggestions([]);
            setShowCitySuggestions(false);
            return;
        }

        fetch(`/api/provinces/search?q=${encodeURIComponent(query)}`)
            .then((response) => response.json())
            .then((data) => {
                if (data.success) {
                    setCitySuggestions(data.data);
                    setShowCitySuggestions(true);
                }
            })
            .catch((error) =>
                console.error("Error searching provinces:", error)
            );
    };

    // Afghan phone number validation functions
    const validateAfghanMobile = (phone) => {
        const mobileRegex = /^07[0-9]{8}$/;
        return mobileRegex.test(phone);
    };

    const validateAfghanLandline = (phone) => {
        const landlineRegex = /^[0-9]{8,9}$/;
        return landlineRegex.test(phone);
    };

    const validateEmail = (email) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const handleInputChange = (field, value) => {
        // Handle numeric inputs - only allow numbers
        if (
            field === "contact_phone" ||
            field === "company_phone" ||
            field === "telephone" ||
            field === "fax"
        ) {
            value = value.replace(/[^0-9]/g, "");
        }

        // Handle city search
        if (field === "city") {
            searchProvinces(value);
        }

        const newData = { ...formData, [field]: value };
        setFormData(newData);
        setData(field, value);
        clearErrors(field);
        setErrorSummary((prev) => prev.filter((item) => item.field !== field));
    };

    // Handle city selection
    const selectCity = (province) => {
        setFormData({ ...formData, city: province.name_dari });
        setData("city", province.name_dari);
        setShowCitySuggestions(false);
    };

    const nextStep = async () => {
        if (currentStep < 3) {
            setIsProcessing(true);
            await new Promise((resolve) => setTimeout(resolve, 300));
            setCurrentStep(currentStep + 1);
            setIsProcessing(false);
        }
    };

    const prevStep = () => {
        if (currentStep > 1) {
            setCurrentStep(currentStep - 1);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        post("/transport/register", {
            onError: (formErrors) => {
                if (Object.keys(formErrors).length > 0) {
                    setErrorSummary(buildErrorSummary(formErrors));
                    setCurrentStep(3);
                }
            },
            onSuccess: () => {
                setErrorSummary([]);
            },
        });
    };

    const isStep1Valid = () => {
        return (
            formData.username &&
            formData.password &&
            formData.password_confirmation &&
            formData.password === formData.password_confirmation
        );
    };

    const isStep2Valid = () => {
        return (
            formData.contact_name &&
            formData.contact_phone &&
            validateAfghanMobile(formData.contact_phone) &&
            formData.contact_email &&
            validateEmail(formData.contact_email)
        );
    };

    const isStep3Valid = () => {
        return (
            formData.company_name &&
            formData.company_email &&
            validateEmail(formData.company_email) &&
            formData.company_phone &&
            validateAfghanMobile(formData.company_phone) &&
            formData.company_address &&
            formData.city &&
            formData.terms_accepted
        );
    };

    const renderStep1 = () => (
        <div className="space-y-6" dir="rtl">
            <div className="text-center mb-8">
                <div className="w-20 h-20 flex items-center justify-center mx-auto mb-1">
                    <FaShieldAlt className="w-12 h-12 text-sky-500" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">
                    اطلاعات ورود شرکت ترانسپورتی
                </h2>
                <p className="text-gray-600 text-lg font-medium">
                    نام کاربری و رمز عبور خود را انتخاب کنید
                </p>
            </div>

            <div className="space-y-5">
                <div>
                    <label className="block text-base font-semibold text-gray-700 mb-3">
                        نام کاربری (username) *
                    </label>
                    <input
                        type="text"
                        value={formData.username}
                        onChange={(e) =>
                            handleInputChange("username", e.target.value)
                        }
                        className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-sky-100 focus:border-sky-500 transition-all duration-200 text-right"
                        placeholder="نام کاربری خود را وارد کنید"
                        dir="ltr"
                    />
                    {errors.username && (
                        <p className="text-red-500 text-sm mt-2 mr-1">
                            {errors.username}
                        </p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                        رمز عبور *
                    </label>
                    <div className="relative">
                        <FaLock className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                            type={showPassword ? "text" : "password"}
                            value={formData.password}
                            onChange={(e) =>
                                handleInputChange("password", e.target.value)
                            }
                            className="w-full px-4 py-4 pr-10 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-sky-100 focus:border-sky-500 transition-all duration-200 text-right"
                            placeholder="رمز عبور خود را وارد کنید"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                            {showPassword ? (
                                <FaEyeSlash className="w-4 h-4" />
                            ) : (
                                <FaEye className="w-4 h-4" />
                            )}
                        </button>
                    </div>
                    {errors.password && (
                        <p className="text-red-500 text-sm mt-2 mr-1">
                            {errors.password}
                        </p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                        تکرار رمز عبور *
                    </label>
                    <div className="relative">
                        <FaLock className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                        <input
                            type={showConfirmPassword ? "text" : "password"}
                            value={formData.password_confirmation}
                            onChange={(e) =>
                                handleInputChange(
                                    "password_confirmation",
                                    e.target.value
                                )
                            }
                            className="w-full px-4 py-4 pr-10 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-sky-100 focus:border-sky-500 transition-all duration-200 text-right"
                            placeholder="رمز عبور را مجدداً وارد کنید"
                        />
                        <button
                            type="button"
                            onClick={() =>
                                setShowConfirmPassword(!showConfirmPassword)
                            }
                            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                            {showConfirmPassword ? (
                                <FaEyeSlash className="w-4 h-4" />
                            ) : (
                                <FaEye className="w-4 h-4" />
                            )}
                        </button>
                    </div>
                    {errors.password_confirmation && (
                        <p className="text-red-500 text-sm mt-2 mr-1">
                            {errors.password_confirmation}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );

    const renderStep2 = () => (
        <div className="space-y-6" dir="rtl">
            <div className="text-center mb-8">
                <div className="w-20 h-20 flex items-center justify-center mx-auto mb-1">
                    <FaUser className="w-12 h-12 text-sky-500" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">
                    اطلاعات شخص تماس
                </h2>
                <p className="text-gray-600 text-lg font-medium">
                    اطلاعات شخص مسئول را وارد کنید
                </p>
            </div>

            <div className="space-y-5">
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                        نام و نام خانوادگی *
                    </label>
                    <input
                        type="text"
                        value={formData.contact_name}
                        onChange={(e) =>
                            handleInputChange("contact_name", e.target.value)
                        }
                        className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-sky-100 focus:border-sky-500 transition-all duration-200 text-right"
                        placeholder="نام و نام خانوادگی کامل مسئول"
                    />
                    {errors.contact_name && (
                        <p className="text-red-500 text-sm mt-2 mr-1">
                            {errors.contact_name}
                        </p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                        شماره تلفن همراه *
                    </label>
                    <input
                        type="tel"
                        value={formData.contact_phone}
                        onChange={(e) =>
                            handleInputChange("contact_phone", e.target.value)
                        }
                        className={`w-full px-4 py-4 border-2 rounded-xl focus:ring-4 transition-all duration-200 text-left ${
                            formData.contact_phone &&
                            !validateAfghanMobile(formData.contact_phone)
                                ? "border-red-300 focus:ring-red-100 focus:border-red-500"
                                : "border-gray-200 focus:ring-sky-100 focus:border-sky-500"
                        }`}
                        placeholder="0712345678"
                        dir="ltr"
                        maxLength="10"
                    />
                    {formData.contact_phone &&
                        !validateAfghanMobile(formData.contact_phone) && (
                            <p className="text-red-500 text-sm mt-2 mr-1">
                                شماره موبایل باید 10 رقم و با 07 شروع شود
                            </p>
                        )}
                    {errors.contact_phone && (
                        <p className="text-red-500 text-sm mt-2 mr-1">
                            {errors.contact_phone}
                        </p>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                        آدرس ایمیل *
                    </label>
                    <input
                        type="email"
                        value={formData.contact_email}
                        onChange={(e) =>
                            handleInputChange("contact_email", e.target.value)
                        }
                        className={`w-full px-4 py-4 border-2 rounded-xl focus:ring-4 transition-all duration-200 text-left ${
                            formData.contact_email &&
                            !validateEmail(formData.contact_email)
                                ? "border-red-300 focus:ring-red-100 focus:border-red-500"
                                : "border-gray-200 focus:ring-sky-100 focus:border-sky-500"
                        }`}
                        placeholder="example@email.com"
                        dir="ltr"
                    />
                    {formData.contact_email &&
                        !validateEmail(formData.contact_email) && (
                            <p className="text-red-500 text-sm mt-2 mr-1">
                                فرمت ایمیل صحیح نیست (مثال: user@domain.com)
                            </p>
                        )}
                    {errors.contact_email && (
                        <p className="text-red-500 text-sm mt-2 mr-1">
                            {errors.contact_email}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );

    const renderStep3 = () => (
        <div className="space-y-6" dir="rtl">
            <div className="text-center mb-8">
                <div className="w-20 h-20 flex items-center justify-center mx-auto mb-1">
                    <FaTruck className="w-12 h-12 text-sky-500" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">
                    اطلاعات شرکت ترانسپورتی
                </h2>
                <p className="text-gray-600 text-lg font-medium">
                    اطلاعات شرکت خود را وارد کنید
                </p>
            </div>

            {errorSummary.length > 0 && (
                <div className="mb-6 rounded-2xl border border-red-200 bg-red-50/80 p-5 text-right">
                    <h3 className="text-base font-semibold text-red-700">
                        لطفاً خطاهای زیر را بررسی کنید
                    </h3>
                    <ul className="mt-3 list-disc space-y-2 pr-5 text-sm text-red-600">
                        {errorSummary.map((item) => (
                            <li key={item.field}>
                                <span className="font-medium text-red-700">
                                    {item.stepLabel}:
                                </span>{" "}
                                {item.message}
                            </li>
                        ))}
                    </ul>
                    <p className="mt-3 text-xs text-red-500">
                        برای اصلاح خطا، به مرحله مربوطه بازگردید و اطلاعات را به‌روزرسانی کنید.
                    </p>
                </div>
            )}

            <div className="space-y-5">
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                        نام شرکت *
                    </label>
                    <input
                        type="text"
                        value={formData.company_name}
                        onChange={(e) =>
                            handleInputChange("company_name", e.target.value)
                        }
                        className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-sky-100 focus:border-sky-500 transition-all duration-200 text-right"
                        placeholder="نام شرکت ترانسپورتی"
                    />
                    {errors.company_name && (
                        <p className="text-red-500 text-sm mt-2 mr-1">
                            {errors.company_name}
                        </p>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                            ایمیل شرکت *
                        </label>
                        <input
                            type="email"
                            value={formData.company_email}
                            onChange={(e) =>
                                handleInputChange(
                                    "company_email",
                                    e.target.value
                                )
                            }
                            className={`w-full px-4 py-4 border-2 rounded-xl focus:ring-4 transition-all duration-200 text-left ${
                                formData.company_email &&
                                !validateEmail(formData.company_email)
                                    ? "border-red-300 focus:ring-red-100 focus:border-red-500"
                                    : "border-gray-200 focus:ring-sky-100 focus:border-sky-500"
                            }`}
                            placeholder="company@example.com"
                            dir="ltr"
                        />
                        {formData.company_email &&
                            !validateEmail(formData.company_email) && (
                                <p className="text-red-500 text-sm mt-2 mr-1">
                                    فرمت ایمیل صحیح نیست
                                </p>
                            )}
                        {errors.company_email && (
                            <p className="text-red-500 text-sm mt-2 mr-1">
                                {errors.company_email}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                            شماره تلفن شرکت *
                        </label>
                        <input
                            type="tel"
                            value={formData.company_phone}
                            onChange={(e) =>
                                handleInputChange(
                                    "company_phone",
                                    e.target.value
                                )
                            }
                            className={`w-full px-4 py-4 border-2 rounded-xl focus:ring-4 transition-all duration-200 text-left ${
                                formData.company_phone &&
                                !validateAfghanMobile(formData.company_phone)
                                    ? "border-red-300 focus:ring-red-100 focus:border-red-500"
                                    : "border-gray-200 focus:ring-sky-100 focus:border-sky-500"
                            }`}
                            placeholder="0712345678"
                            dir="ltr"
                            maxLength="10"
                        />
                        {formData.company_phone &&
                            !validateAfghanMobile(formData.company_phone) && (
                                <p className="text-red-500 text-sm mt-2 mr-1">
                                    شماره موبایل باید 10 رقم و با 07 شروع شود
                                </p>
                            )}
                        {errors.company_phone && (
                            <p className="text-red-500 text-sm mt-2 mr-1">
                                {errors.company_phone}
                            </p>
                        )}
                    </div>
                </div>

                <div className="relative">
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                        شهر *
                    </label>
                    <input
                        type="text"
                        value={formData.city}
                        onChange={(e) =>
                            handleInputChange("city", e.target.value)
                        }
                        onFocus={() => {
                            setCitySuggestions(provinces);
                            setShowCitySuggestions(true);
                        }}
                        onBlur={() => {
                            setTimeout(
                                () => setShowCitySuggestions(false),
                                200
                            );
                        }}
                        className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-sky-100 focus:border-sky-500 transition-all duration-200 text-right"
                        placeholder="نام شهر را تایپ کنید..."
                        autoComplete="off"
                    />

                    {/* City Suggestions Dropdown */}
                    {showCitySuggestions && citySuggestions.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                            {citySuggestions.map((province) => (
                                <div
                                    key={province.id}
                                    onClick={() => selectCity(province)}
                                    className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0 text-right"
                                >
                                    <div className="font-medium text-gray-900">
                                        {province.name_dari}
                                    </div>
                                    <div className="text-sm text-gray-500">
                                        {province.name_english}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {errors.city && (
                        <p className="text-red-500 text-sm mt-2 mr-1">
                            {errors.city}
                        </p>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                            تلفن ثابت (اختیاری)
                        </label>
                        <input
                            type="tel"
                            value={formData.telephone}
                            onChange={(e) =>
                                handleInputChange("telephone", e.target.value)
                            }
                            className={`w-full px-4 py-4 border-2 rounded-xl focus:ring-4 transition-all duration-200 text-left ${
                                formData.telephone &&
                                !validateAfghanLandline(formData.telephone)
                                    ? "border-red-300 focus:ring-red-100 focus:border-red-500"
                                    : "border-gray-200 focus:ring-sky-100 focus:border-sky-500"
                            }`}
                            placeholder="tel..."
                            dir="ltr"
                            maxLength="9"
                        />
                        {formData.telephone &&
                            !validateAfghanLandline(formData.telephone) && (
                                <p className="text-red-500 text-sm mt-2 mr-1">
                                    تلفن ثابت باید 8-9 رقم باشد
                                </p>
                            )}
                        {errors.telephone && (
                            <p className="text-red-500 text-sm mt-2 mr-1">
                                {errors.telephone}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-3">
                            فکس (اختیاری)
                        </label>
                        <input
                            type="tel"
                            value={formData.fax}
                            onChange={(e) =>
                                handleInputChange("fax", e.target.value)
                            }
                            className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-sky-100 focus:border-sky-500 transition-all duration-200 text-left"
                            placeholder="tel..."
                            dir="ltr"
                            maxLength="9"
                        />
                        {errors.fax && (
                            <p className="text-red-500 text-sm mt-2 mr-1">
                                {errors.fax}
                            </p>
                        )}
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                        آدرس کامل شرکت *
                    </label>
                    <textarea
                        value={formData.company_address}
                        onChange={(e) =>
                            handleInputChange("company_address", e.target.value)
                        }
                        rows={4}
                        className="w-full px-4 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-sky-100 focus:border-sky-500 transition-all duration-200 text-right resize-none"
                        placeholder="آدرس کامل شرکت خود را وارد کنید"
                    />
                    {errors.company_address && (
                        <p className="text-red-500 text-sm mt-2 mr-1">
                            {errors.company_address}
                        </p>
                    )}
                </div>


                {/* Terms and Conditions */}
                <div className="flex items-start">
                    <input
                        type="checkbox"
                        id="terms_accepted"
                        checked={formData.terms_accepted}
                        onChange={(e) =>
                            handleInputChange(
                                "terms_accepted",
                                e.target.checked
                            )
                        }
                        className="mt-1 h-4 w-4 text-sky-600 focus:ring-sky-500 border-gray-300 rounded"
                    />
                    <label
                        htmlFor="terms_accepted"
                        className="mr-3 text-sm text-gray-700"
                    >
                        با{" "}
                        <a
                            href="#"
                            className="text-sky-600 hover:text-sky-700 underline"
                        >
                            شرایط و قوانین
                        </a>{" "}
                        و{" "}
                        <a
                            href="#"
                            className="text-sky-600 hover:text-sky-700 underline"
                        >
                            سیاست حریم خصوصی
                        </a>{" "}
                        موافقم *
                    </label>
                </div>
                {errors.terms_accepted && (
                    <p className="text-red-500 text-sm mt-2 mr-1">
                        {errors.terms_accepted}
                    </p>
                )}
            </div>
        </div>
    );

    return (
        <MainLayout title="ثبت نام شرکت ترانسپورتی">
            {/* Main Content */}
            <div className="flex-1 flex items-center justify-center py-12">
                <div className="max-w-3xl w-full mx-auto px-4">
                    <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-white/20">
                        {/* Form Content */}
                        <div className="p-8">
                            <form onSubmit={handleSubmit}>
                                {currentStep === 1 && renderStep1()}
                                {currentStep === 2 && renderStep2()}
                                {currentStep === 3 && renderStep3()}

                                {/* Navigation Buttons */}
                                <div className="flex justify-between mt-10">
                                    <button
                                        type="button"
                                        onClick={prevStep}
                                        disabled={currentStep === 1}
                                        className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-200 ${
                                            currentStep === 1
                                                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                                : "bg-gray-200 text-gray-700 hover:bg-gray-300 hover:scale-105"
                                        }`}
                                    >
                                        → مرحله قبل
                                    </button>

                                    {currentStep < 3 ? (
                                        <button
                                            type="button"
                                            onClick={nextStep}
                                            disabled={
                                                isProcessing ||
                                                (currentStep === 1 &&
                                                    !isStep1Valid()) ||
                                                (currentStep === 2 &&
                                                    !isStep2Valid())
                                            }
                                            className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse ${
                                                isProcessing ||
                                                (currentStep === 1 &&
                                                    !isStep1Valid()) ||
                                                (currentStep === 2 &&
                                                    !isStep2Valid())
                                                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                                    : "bg-gradient-to-r from-sky-500 to-sky-600 text-white hover:from-sky-600 hover:to-sky-700 hover:scale-105 shadow-lg"
                                            }`}
                                        >
                                            {isProcessing ? (
                                                <>
                                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                    <span>
                                                        در حال پردازش...
                                                    </span>
                                                </>
                                            ) : (
                                                <>
                                                    <span>بعدی</span>
                                                    <span className="text-xl">
                                                        ←
                                                    </span>
                                                </>
                                            )}
                                        </button>
                                    ) : (
                                        <button
                                            type="submit"
                                            disabled={
                                                processing || !isStep3Valid()
                                            }
                                            className={`px-10 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse ${
                                                processing || !isStep3Valid()
                                                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                                    : "bg-gradient-to-r from-sky-500 to-sky-600 text-white hover:from-sky-600 hover:to-sky-700 hover:scale-105 shadow-lg"
                                            }`}
                                        >
                                            {processing ? (
                                                <>
                                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                    <span>در حال ثبت...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <span>تکمیل ثبت نام</span>
                                                    <span className="text-xl">
                                                        ✓
                                                    </span>
                                                </>
                                            )}
                                        </button>
                                    )}
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}

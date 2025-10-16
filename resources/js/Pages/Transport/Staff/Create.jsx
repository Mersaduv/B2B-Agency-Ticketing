import { Head, useForm, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import { useState } from 'react';
import { FaSave, FaArrowRight, FaUserPlus, FaShieldAlt } from 'react-icons/fa';

export default function CreateStaff({ company }) {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        fullname: '',
        username: '',
        email: '',
        password: '',
        password_confirmation: '',
        role: 'transport_staff',
        status: 'active',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('transport.staff.store'));
    };

    return (
        <TransportOperatorLayout title="افزودن کارمند">
            <Head title="افزودن کارمند" />

            <div className="py-6">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">افزودن کارمند</h1>
                                <p className="mt-2 text-gray-600">کارمند جدید را به تیم شرکت حمل‌ونقل اضافه کنید</p>
                            </div>
                            <Link
                                href={route('transport.staff.index')}
                                className="inline-flex items-center px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
                            >
                                <FaArrowRight className="w-4 h-4 ml-2" />
                                بازگشت به لیست
                            </Link>
                        </div>
                    </div>

                    {/* Form */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                        <form onSubmit={handleSubmit} className="p-6 space-y-6">
                            {/* Personal Information */}
                            <div className="bg-gray-50 p-6 rounded-lg">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                                    <FaUserPlus className="w-5 h-5 ml-2 text-blue-600" />
                                    اطلاعات شخصی
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            نام کامل *
                                        </label>
                                        <input
                                            type="text"
                                            value={data.fullname}
                                            onChange={(e) => setData('fullname', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="نام کامل کارمند"
                                            required
                                        />
                                        {errors.fullname && <p className="text-red-500 text-sm mt-1">{errors.fullname}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            نام کاربری *
                                        </label>
                                        <input
                                            type="text"
                                            value={data.username}
                                            onChange={(e) => setData('username', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="نام کاربری منحصر به فرد"
                                            required
                                        />
                                        {errors.username && <p className="text-red-500 text-sm mt-1">{errors.username}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            ایمیل *
                                        </label>
                                        <input
                                            type="email"
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="آدرس ایمیل"
                                            required
                                        />
                                        {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            نقش *
                                        </label>
                                        <select
                                            value={data.role}
                                            onChange={(e) => setData('role', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            required
                                        >
                                            <option value="transport_staff">کارمند</option>
                                            <option value="transport_manager">مدیر عملیات</option>
                                            <option value="transport_admin">مدیر حمل‌ونقل</option>
                                        </select>
                                        {errors.role && <p className="text-red-500 text-sm mt-1">{errors.role}</p>}
                                    </div>
                                </div>
                            </div>

                            {/* Security Information */}
                            <div className="bg-gray-50 p-6 rounded-lg">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                                    <FaShieldAlt className="w-5 h-5 ml-2 text-green-600" />
                                    اطلاعات امنیتی
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            رمز عبور *
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showPassword ? 'text' : 'password'}
                                                value={data.password}
                                                onChange={(e) => setData('password', e.target.value)}
                                                className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                placeholder="رمز عبور قوی"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowPassword(!showPassword)}
                                                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                            >
                                                {showPassword ? '👁️‍🗨️' : '👁️'}
                                            </button>
                                        </div>
                                        {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            تایید رمز عبور *
                                        </label>
                                        <div className="relative">
                                            <input
                                                type={showConfirmPassword ? 'text' : 'password'}
                                                value={data.password_confirmation}
                                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                                className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                placeholder="تکرار رمز عبور"
                                                required
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                                            >
                                                {showConfirmPassword ? '👁️‍🗨️' : '👁️'}
                                            </button>
                                        </div>
                                        {errors.password_confirmation && <p className="text-red-500 text-sm mt-1">{errors.password_confirmation}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            وضعیت حساب
                                        </label>
                                        <select
                                            value={data.status}
                                            onChange={(e) => setData('status', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="active">فعال</option>
                                            <option value="inactive">غیرفعال</option>
                                            <option value="suspended">معلق</option>
                                        </select>
                                        {errors.status && <p className="text-red-500 text-sm mt-1">{errors.status}</p>}
                                    </div>
                                </div>
                            </div>

                            {/* Role Information */}
                            <div className="bg-blue-50 p-6 rounded-lg border border-blue-200">
                                <h3 className="text-lg font-semibold text-blue-900 mb-4">اطلاعات نقش‌ها</h3>

                                <div className="space-y-4">
                                    <div className="flex items-start space-x-3 space-x-reverse">
                                        <div className="w-2 h-2 bg-indigo-500 rounded-full mt-2"></div>
                                        <div>
                                            <h4 className="font-medium text-blue-900">کارمند (transport_staff)</h4>
                                            <p className="text-blue-700 text-sm mt-1">
                                                دسترسی محدود به امکانات پایه شرکت حمل‌ونقل
                                            </p>
                                            <ul className="text-blue-600 text-xs mt-2 space-y-1">
                                                <li>• مشاهده اطلاعات سفرها</li>
                                                <li>• دسترسی محدود به اطلاعات اتوبوس‌ها</li>
                                                <li>• عدم دسترسی به تنظیمات</li>
                                            </ul>
                                        </div>
                                    </div>

                                    <div className="flex items-start space-x-3 space-x-reverse">
                                        <div className="w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
                                        <div>
                                            <h4 className="font-medium text-blue-900">مدیر عملیات (transport_manager)</h4>
                                            <p className="text-blue-700 text-sm mt-1">
                                                دسترسی کامل به امکانات عملیاتی شامل مدیریت سفرها، مسیرها، رانندگان و اتوبوس‌ها
                                            </p>
                                            <ul className="text-blue-600 text-xs mt-2 space-y-1">
                                                <li>• مدیریت سفرها و مسیرها</li>
                                                <li>• مدیریت رانندگان و اتوبوس‌ها</li>
                                                <li>• دسترسی به گزارش‌های عملیاتی</li>
                                                <li>• مدیریت موجودی صندلی‌ها</li>
                                            </ul>
                                        </div>
                                    </div>

                                    <div className="flex items-start space-x-3 space-x-reverse">
                                        <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                                        <div>
                                            <h4 className="font-medium text-blue-900">مدیر حمل‌ونقل (transport_admin)</h4>
                                            <p className="text-blue-700 text-sm mt-1">
                                                دسترسی کامل به تمام امکانات شرکت حمل‌ونقل شامل تنظیمات، گزارش‌های مالی، و مدیریت کاربران
                                            </p>
                                            <ul className="text-blue-600 text-xs mt-2 space-y-1">
                                                <li>• تمام دسترسی‌های مدیر عملیات</li>
                                                <li>• دسترسی به گزارش‌های مالی</li>
                                                <li>• مدیریت تنظیمات شرکت</li>
                                                <li>• مدیریت کاربران و نقش‌ها</li>
                                                <li>• دسترسی به لاگ‌های حسابرسی</li>
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Company Information */}
                            <div className="bg-green-50 p-6 rounded-lg border border-green-200">
                                <h3 className="text-lg font-semibold text-green-900 mb-4">اطلاعات شرکت</h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-green-700 mb-1">نام شرکت</label>
                                        <p className="text-green-900">{company.name}</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-green-700 mb-1">شهر</label>
                                        <p className="text-green-900">{company.city || 'نامشخص'}</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-green-700 mb-1">وضعیت شرکت</label>
                                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                            company.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                        }`}>
                                            {company.is_active ? 'فعال' : 'غیرفعال'}
                                        </span>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-green-700 mb-1">وضعیت احراز هویت</label>
                                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                                            company.verification_status === 'approved' ? 'bg-green-100 text-green-800' :
                                            company.verification_status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                            company.verification_status === 'under_review' ? 'bg-blue-100 text-blue-800' :
                                            'bg-red-100 text-red-800'
                                        }`}>
                                            {company.verification_status === 'approved' ? 'تایید شده' :
                                             company.verification_status === 'pending' ? 'در انتظار تایید' :
                                             company.verification_status === 'under_review' ? 'در حال بررسی' :
                                             'رد شده'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Submit Buttons */}
                            <div className="flex justify-end space-x-3 space-x-reverse pt-6 border-t border-gray-200">
                                <Link
                                    href={route('transport.staff.index')}
                                    className="px-6 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
                                >
                                    انصراف
                                </Link>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                                >
                                    {processing ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white ml-2"></div>
                                            در حال ایجاد...
                                        </>
                                    ) : (
                                        <>
                                            <FaSave className="w-4 h-4 ml-2" />
                                            ایجاد کارمند
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </TransportOperatorLayout>
    );
}


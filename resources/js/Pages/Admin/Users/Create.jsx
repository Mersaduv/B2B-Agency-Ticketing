import { Head, useForm, Link } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useState } from 'react';
import { FaSave, FaArrowRight, FaUser, FaShieldAlt } from 'react-icons/fa';

export default function CreateUser({ agencies, companies, roles }) {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        fullname: '',
        email: '',
        phone_number: '',
        password: '',
        password_confirmation: '',
        agency_id: '',
        company_id: '',
        role_id: '',
        status: 'active',
    });

    // Get selected role to determine if agency/company field should be shown
    const selectedRole = roles.find(role => role.id == data.role_id);
    const showAgencyField = selectedRole && selectedRole.scope === 'agency';
    const showCompanyField = selectedRole && selectedRole.scope === 'transport';

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route('admin.users.store'));
    };

    const getRoleScope = (roleId) => {
        const role = roles.find(r => r.id == roleId);
        return role?.scope || '';
    };

    return (
        <AdminLayout>
            <Head title="افزودن کاربر جدید" />

            <div className="py-6">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">افزودن کاربر جدید</h1>
                                <p className="mt-2 text-gray-600">کاربر جدید را با نقش و دسترسی‌های مناسب ایجاد کنید</p>
                            </div>
                            <Link
                                href={route('admin.users.index')}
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
                            {/* User Information */}
                            <div className="bg-gray-50 p-6 rounded-lg">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                                    <FaUser className="w-5 h-5 ml-2 text-blue-600" />
                                    اطلاعات کاربر
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            نام کاربری *
                                        </label>
                                        <input
                                            type="text"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="مثال: john_doe"
                                            required
                                        />
                                        {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            نام کامل *
                                        </label>
                                        <input
                                            type="text"
                                            value={data.fullname}
                                            onChange={(e) => setData('fullname', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="مثال: جان دو"
                                            required
                                        />
                                        {errors.fullname && <p className="text-red-500 text-sm mt-1">{errors.fullname}</p>}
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
                                            placeholder="مثال: john@example.com"
                                            required
                                        />
                                        {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            شماره تلفن
                                        </label>
                                        <input
                                            type="tel"
                                            value={data.phone_number}
                                            onChange={(e) => setData('phone_number', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="مثال: 09123456789"
                                        />
                                        {errors.phone_number && <p className="text-red-500 text-sm mt-1">{errors.phone_number}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            رمز عبور *
                                        </label>
                                        <input
                                            type="password"
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="حداقل 8 کاراکتر"
                                            required
                                        />
                                        {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            تکرار رمز عبور *
                                        </label>
                                        <input
                                            type="password"
                                            value={data.password_confirmation}
                                            onChange={(e) => setData('password_confirmation', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="تکرار رمز عبور"
                                            required
                                        />
                                        {errors.password_confirmation && <p className="text-red-500 text-sm mt-1">{errors.password_confirmation}</p>}
                                    </div>
                                </div>
                            </div>

                            {/* Role and Access */}
                            <div className="bg-gray-50 p-6 rounded-lg">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                                    <FaShieldAlt className="w-5 h-5 ml-2 text-green-600" />
                                    نقش و دسترسی
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            نقش *
                                        </label>
                                        <select
                                            value={data.role_id}
                                            onChange={(e) => setData('role_id', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            required
                                        >
                                            <option value="">انتخاب نقش</option>
                                            {roles.map(role => (
                                                <option key={role.id} value={role.id}>
                                                    {role.display_name} {role.scope === 'system' ? '' : `(${role.scope === 'admin' ? 'پنل مدیریت' : role.scope === 'transport' ? 'پنل شرکت ترانسپورتی' : 'پنل آژانس'})`}
                                                </option>
                                            ))}
                                        </select>
                                        {errors.role_id && <p className="text-red-500 text-sm mt-1">{errors.role_id}</p>}
                                        <p className="text-xs text-gray-500 mt-1">
                                            نقش تعیین می‌کند که کاربر به کدام پنل دسترسی دارد
                                        </p>
                                    </div>

                                    {showAgencyField && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                آژانس *
                                            </label>
                                            <select
                                                value={data.agency_id}
                                                onChange={(e) => setData('agency_id', e.target.value)}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                required
                                            >
                                                <option value="">انتخاب آژانس</option>
                                                {agencies.map(agency => (
                                                    <option key={agency.id} value={agency.id}>
                                                        {agency.name} - {agency.city}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.agency_id && <p className="text-red-500 text-sm mt-1">{errors.agency_id}</p>}
                                            <p className="text-xs text-gray-500 mt-1">
                                                برای نقش‌های آژانس، انتخاب آژانس الزامی است
                                            </p>
                                        </div>
                                    )}

                                    {showCompanyField && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                شرکت ترانسپورتی *
                                            </label>
                                            <select
                                                value={data.company_id}
                                                onChange={(e) => setData('company_id', e.target.value)}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                required
                                            >
                                                <option value="">انتخاب شرکت</option>
                                                {companies && companies.map(company => (
                                                    <option key={company.id} value={company.id}>
                                                        {company.name} {company.city && `- ${company.city}`}
                                                    </option>
                                                ))}
                                            </select>
                                            {errors.company_id && <p className="text-red-500 text-sm mt-1">{errors.company_id}</p>}
                                            <p className="text-xs text-gray-500 mt-1">
                                                برای نقش‌های شرکت ترانسپورتی، انتخاب شرکت الزامی است
                                            </p>
                                        </div>
                                    )}

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            وضعیت
                                        </label>
                                        <select
                                            value={data.status}
                                            onChange={(e) => setData('status', e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="active">فعال</option>
                                            <option value="inactive">غیرفعال</option>
                                        </select>
                                        {errors.status && <p className="text-red-500 text-sm mt-1">{errors.status}</p>}
                                    </div>
                                </div>
                            </div>

                            {/* Submit Buttons */}
                            <div className="flex justify-end space-x-3 space-x-reverse pt-6 border-t border-gray-200">
                                <Link
                                    href={route('admin.users.index')}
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
                                            ایجاد کاربر
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

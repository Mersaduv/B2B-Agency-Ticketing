import { Head, useForm, Link } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import BackButton from '@/Components/BackButton';
import { useState } from 'react';
import { FaSave, FaUser, FaShieldAlt } from 'react-icons/fa';

export default function EditUser({ user, agencies, companies, roles }) {
    const { data, setData, put, processing, errors } = useForm({
        name: user.name || '',
        username: user.username || '',
        fullname: user.fullname || '',
        email: user.email || '',
        phone_number: user.phone_number || '',
        agency_id: user.agency_id || '',
        company_id: user.company_id || '',
        role_id: user.role_id || '',
        status: user.status || 'active',
    });

    // Get selected role to determine if agency/company field should be shown
    const selectedRole = roles.find(role => role.id == data.role_id);
    const showAgencyField = selectedRole && selectedRole.scope === 'agency';
    const showCompanyField = selectedRole && selectedRole.scope === 'transport';

    const handleSubmit = (e) => {
        e.preventDefault();
        put(`/admin/users/${user.id}`);
    };

    return (
        <AdminLayout>
            <Head title="ویرایش کاربر" />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                        <div className="p-6 text-gray-900">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-4 space-x-reverse">
                                    <div className="p-3 bg-blue-100 rounded-lg">
                                        <FaUser className="h-6 w-6 text-blue-600" />
                                    </div>
                                    <div>
                                        <h1 className="text-2xl font-bold text-gray-900">
                                            ویرایش کاربر
                                        </h1>
                                        <p className="text-gray-600">
                                            ویرایش اطلاعات کاربر: {user.name}
                                        </p>
                                    </div>
                                </div>
                                <BackButton
                                    href="/admin/users"
                                    label="بازگشت به لیست کاربران"
                                    variant="secondary"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Form */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <form onSubmit={handleSubmit} className="p-6">
                            <div className="space-y-6">
                                {/* Basic Information */}
                                <div className="bg-gray-50 p-6 rounded-lg">
                                    <div className="flex items-center mb-4">
                                        <FaUser className="h-5 w-5 text-gray-600 ml-2" />
                                        <h3 className="text-lg font-medium text-gray-900">
                                            اطلاعات پایه
                                        </h3>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                نام کاربری *
                                            </label>
                                            <input
                                                type="text"
                                                value={data.username}
                                                onChange={(e) => setData('username', e.target.value)}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                required
                                            />
                                            {errors.username && <p className="text-red-500 text-sm mt-1">{errors.username}</p>}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                نام کامل *
                                            </label>
                                            <input
                                                type="text"
                                                value={data.fullname}
                                                onChange={(e) => {
                                                    setData('fullname', e.target.value);
                                                    setData('name', e.target.value); // نام نمایشی همان نام کامل باشد
                                                }}
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                                            />
                                            {errors.phone_number && <p className="text-red-500 text-sm mt-1">{errors.phone_number}</p>}
                                        </div>
                                    </div>
                                </div>

                                {/* Access & Permissions */}
                                <div className="bg-gray-50 p-6 rounded-lg">
                                    <div className="flex items-center mb-4">
                                        <FaShieldAlt className="h-5 w-5 text-gray-600 ml-2" />
                                        <h3 className="text-lg font-medium text-gray-900">
                                            دسترسی و مجوزها
                                        </h3>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                                                <option value="suspended">معلق</option>
                                            </select>
                                            {errors.status && <p className="text-red-500 text-sm mt-1">{errors.status}</p>}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Submit Button */}
                            <div className="flex items-center justify-end space-x-4 space-x-reverse mt-8 pt-6 border-t border-gray-200">
                                <Link
                                    href="/admin/users"
                                    className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors duration-200"
                                >
                                    انصراف
                                </Link>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="inline-flex items-center px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition-colors duration-200"
                                >
                                    <FaSave className="ml-2 h-4 w-4" />
                                    {processing ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

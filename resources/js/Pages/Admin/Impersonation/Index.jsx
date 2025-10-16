import { Head, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useState } from 'react';
import { FaUserSecret, FaBuilding, FaUsers, FaSignInAlt, FaShieldAlt } from 'react-icons/fa';

export default function ImpersonationIndex({ agencies }) {
    const [selectedAgency, setSelectedAgency] = useState(null);
    const [selectedUser, setSelectedUser] = useState(null);

    const { post, processing } = useForm();

    const handleStartImpersonation = (userId) => {
        post('/admin/impersonation/start', {
            user_id: userId,
        });
    };

    return (
        <AdminLayout>
            <Head title="ورود به عنوان آژانس" />

            <div className="py-12">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg mb-6">
                        <div className="p-6 text-gray-900">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-4 space-x-reverse">
                                    <div className="p-3 bg-orange-100 rounded-lg">
                                        <FaUserSecret className="h-6 w-6 text-orange-600" />
                                    </div>
                                    <div>
                                        <h1 className="text-2xl font-bold text-gray-900">
                                            ورود به عنوان آژانس
                                        </h1>
                                        <p className="text-gray-600">
                                            ورود به حساب کاربری آژانس‌ها برای تست و پشتیبانی
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Warning */}
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                        <div className="flex items-center">
                            <FaShieldAlt className="h-5 w-5 text-yellow-600 ml-2" />
                            <div>
                                <h3 className="text-sm font-medium text-yellow-800">
                                    هشدار امنیتی
                                </h3>
                                <p className="text-sm text-yellow-700 mt-1">
                                    این قابلیت فقط برای اهداف پشتیبانی و تست استفاده شود.
                                    تمام فعالیت‌های انجام شده در این حالت ثبت می‌شود.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Agencies List */}
                    <div className="space-y-6">
                        {agencies.map((agency) => (
                            <div key={agency.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                                <div className="p-6">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center space-x-4 space-x-reverse">
                                            <div className="p-3 bg-blue-100 rounded-lg">
                                                <FaBuilding className="h-6 w-6 text-blue-600" />
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-semibold text-gray-900">
                                                    {agency.name}
                                                </h3>
                                                <p className="text-gray-600">
                                                    {agency.city}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-sm text-gray-500">
                                            {agency.users.length} کاربر
                                        </div>
                                    </div>

                                    {/* Users List */}
                                    {agency.users.length > 0 ? (
                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                            {agency.users.map((user) => (
                                                <div key={user.id} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                                                    <div className="flex items-center justify-between mb-3">
                                                        <div className="flex items-center space-x-3 space-x-reverse">
                                                            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center text-white font-semibold">
                                                                {user.name.charAt(0).toUpperCase()}
                                                            </div>
                                                            <div>
                                                                <div className="text-sm font-medium text-gray-900">
                                                                    {user.name}
                                                                </div>
                                                                <div className="text-sm text-gray-500">
                                                                    {user.email}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="mb-3">
                                                        <div className="flex items-center text-sm text-gray-600 mb-1">
                                                            <FaUsers className="h-4 w-4 ml-2" />
                                                            نقش‌ها:
                                                        </div>
                                                        <div className="text-sm text-gray-800">
                                                            {user.roles}
                                                        </div>
                                                    </div>

                                                    <button
                                                        onClick={() => handleStartImpersonation(user.id)}
                                                        disabled={processing}
                                                        className="w-full inline-flex items-center justify-center px-4 py-2 bg-orange-600 hover:bg-orange-700 disabled:bg-orange-400 text-white text-sm font-medium rounded-lg transition-colors duration-200"
                                                    >
                                                        <FaSignInAlt className="h-4 w-4 ml-2" />
                                                        {processing ? 'در حال ورود...' : 'ورود به عنوان این کاربر'}
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-8 text-gray-500">
                                            <FaUsers className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                                            <p>هیچ کاربری در این آژانس وجود ندارد</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    {agencies.length === 0 && (
                        <div className="text-center py-12">
                            <FaBuilding className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                            <h3 className="text-lg font-medium text-gray-900 mb-2">
                                هیچ آژانسی یافت نشد
                            </h3>
                            <p className="text-gray-500">
                                ابتدا آژانس‌ها و کاربران آن‌ها را ایجاد کنید
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}

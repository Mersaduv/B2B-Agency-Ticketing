import { Head, Link } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import { useState } from 'react';
import { FaEye, FaEdit, FaShieldAlt, FaUsers, FaKey } from 'react-icons/fa';

export default function PermissionsIndex({ agencyRoles, permissions, agency }) {
    const [selectedRole, setSelectedRole] = useState(null);

    const getRoleBadge = (roleName) => {
        const roleClasses = {
            agency_manager: 'bg-green-100 text-green-800',
            agency_agent: 'bg-blue-100 text-blue-800',
            agency_counter: 'bg-purple-100 text-purple-800',
        };
        const roleLabels = {
            agency_manager: 'مدیر آژانس',
            agency_agent: 'کارمند آژانس',
            agency_counter: 'صندوق‌دار',
        };
        return (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${roleClasses[roleName]}`}>
                {roleLabels[roleName]}
            </span>
        );
    };

    const getGroupBadge = (group) => {
        const groupColors = {
            'agency': 'bg-blue-100 text-blue-800',
            'users': 'bg-green-100 text-green-800',
            'staff': 'bg-purple-100 text-purple-800',
            'bookings': 'bg-yellow-100 text-yellow-800',
            'wallet': 'bg-indigo-100 text-indigo-800',
            'reports': 'bg-pink-100 text-pink-800',
        };

        return (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                groupColors[group] || 'bg-gray-100 text-gray-800'
            }`}>
                {group || 'بدون گروه'}
            </span>
        );
    };

    return (
        <AgencyLayout>
            <Head title="مدیریت دسترسی‌ها" />

            <div className="py-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex justify-between items-center">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">مدیریت دسترسی‌ها</h1>
                                <p className="mt-2 text-gray-600">مدیریت مجوزها و دسترسی‌های آژانس</p>
                            </div>
                        </div>
                    </div>

                    {/* Statistics Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                                    <FaShieldAlt className="w-6 h-6 text-blue-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">نقش‌های آژانس</p>
                                    <p className="text-2xl font-bold text-gray-900">{agencyRoles.length}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                                    <FaKey className="w-6 h-6 text-green-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">مجوزهای موجود</p>
                                    <p className="text-2xl font-bold text-gray-900">
                                        {Object.values(permissions).flat().length}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                                    <FaUsers className="w-6 h-6 text-purple-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">مجموع مجوزها</p>
                                    <p className="text-2xl font-bold text-gray-900">
                                        {agencyRoles.reduce((total, role) => total + role.permissions_count, 0)}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Agency Roles */}
                    <div className="mb-8">
                        <h2 className="text-xl font-semibold text-gray-900 mb-4">نقش‌های آژانس</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {agencyRoles.map((role) => (
                                <div key={role.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                                    <div className="flex items-center justify-between mb-4">
                                        <div>
                                            <h3 className="text-lg font-semibold text-gray-900">
                                                {role.display_name}
                                            </h3>
                                            <p className="text-sm text-gray-500">{role.name}</p>
                                        </div>
                                        {getRoleBadge(role.name)}
                                    </div>

                                    {role.description && (
                                        <p className="text-sm text-gray-600 mb-4">{role.description}</p>
                                    )}

                                    <div className="mb-4">
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-sm font-medium text-gray-700">مجوزها</span>
                                            <span className="text-sm text-gray-500">{role.permissions_count} مجوز</span>
                                        </div>
                                        <div className="w-full bg-gray-200 rounded-full h-2">
                                            <div
                                                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                                style={{ width: `${(role.permissions_count / Object.values(permissions).flat().length) * 100}%` }}
                                            ></div>
                                        </div>
                                    </div>

                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        <Link
                                            href={route('agency.staff.permissions.show', role.id)}
                                            className="inline-flex items-center px-3 py-2 text-sm text-blue-600 border border-blue-300 rounded-md hover:bg-blue-50"
                                        >
                                            <FaEye className="w-4 h-4 ml-2" />
                                            مشاهده
                                        </Link>
                                        <Link
                                            href={route('agency.staff.permissions.edit', role.id)}
                                            className="inline-flex items-center px-3 py-2 text-sm text-green-600 border border-green-300 rounded-md hover:bg-green-50"
                                        >
                                            <FaEdit className="w-4 h-4 ml-2" />
                                            ویرایش مجوزها
                                        </Link>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Available Permissions */}
                    <div>
                        <h2 className="text-xl font-semibold text-gray-900 mb-4">مجوزهای موجود</h2>
                        <div className="space-y-6">
                            {Object.entries(permissions).map(([group, groupPermissions]) => (
                                <div key={group} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                                    <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-lg font-semibold text-gray-900">
                                                {group || 'بدون گروه'}
                                            </h3>
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                {getGroupBadge(group)}
                                                <span className="text-sm text-gray-500">
                                                    {groupPermissions.length} مجوز
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="divide-y divide-gray-200">
                                        {groupPermissions.map((permission) => (
                                            <div key={permission.id} className="px-6 py-4">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex-1">
                                                        <h4 className="text-sm font-medium text-gray-900">
                                                            {permission.display_name}
                                                        </h4>
                                                        <p className="text-sm text-gray-500 mt-1">
                                                            {permission.name}
                                                        </p>
                                                        {permission.description && (
                                                            <p className="text-xs text-gray-400 mt-1">
                                                                {permission.description}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </AgencyLayout>
    );
}

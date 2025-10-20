import { Head, Link } from '@inertiajs/react';
import AgencyLayout from '@/Layouts/AgencyLayout';
import { useState, useMemo } from 'react';
import { FaEdit, FaArrowRight, FaShieldAlt, FaUsers, FaKey, FaChevronDown, FaChevronRight, FaFolder, FaFolderOpen, FaFile } from 'react-icons/fa';

export default function ShowRole({ role, agency }) {
    const [expandedNodes, setExpandedNodes] = useState(() => {
        // Auto-expand first level nodes
        const autoExpanded = {};
        const permissions = role.permissions || [];
        const groups = permissions.reduce((groups, permission) => {
            const group = permission.group || 'بدون گروه';
            if (!groups[group]) {
                groups[group] = [];
            }
            groups[group].push(permission);
            return groups;
        }, {});
        Object.keys(groups).forEach(group => {
            autoExpanded[group] = true;
        });
        return autoExpanded;
    });
    const [searchTerm, setSearchTerm] = useState('');

    const getDisplayName = (part, index, allParts) => {
        const displayNames = {
            'agency': 'آژانس',
            'users': 'کاربران',
            'staff': 'کارکنان',
            'bookings': 'بلیت‌ها',
            'wallet': 'کیف پول',
            'reports': 'گزارش‌ها',
            'admin': 'مدیریت',
            'dashboard': 'داشبورد',
            'profile': 'پروفایل',
            'kyc': 'احراز هویت',
            'view': 'مشاهده',
            'create': 'ایجاد',
            'edit': 'ویرایش',
            'delete': 'حذف',
            'manage': 'مدیریت',
            'assign': 'تخصیص',
            'status': 'وضعیت',
            'cancel': 'لغو',
            'topup': 'کریدیت', 
            'transactions': 'تراکنش‌ها',
            'export': 'خروجی'
        };

        return displayNames[part] || part;
    };

    // Build tree structure from permissions
    const permissionTree = useMemo(() => {
        const tree = {};
        const permissions = role.permissions || [];

        permissions.forEach(permission => {
            const parts = permission.name.split('.');
            let current = tree;

            // Build nested structure
            for (let i = 0; i < parts.length; i++) {
                const part = parts[i];
                if (!current[part]) {
                    current[part] = {
                        name: part,
                        displayName: getDisplayName(part, i, parts),
                        children: {},
                        permissions: [],
                        isLeaf: i === parts.length - 1
                    };
                }
                current = current[part].children;
            }

            // Add permission to the leaf node
            const leafParts = permission.name.split('.');
            let leafNode = tree;
            for (let i = 0; i < leafParts.length - 1; i++) {
                leafNode = leafNode[leafParts[i]].children;
            }
            leafNode[leafParts[leafParts.length - 1]].permissions.push(permission);
        });

        return tree;
    }, [role.permissions]);

    const toggleNode = (nodePath) => {
        setExpandedNodes(prev => ({
            ...prev,
            [nodePath]: !prev[nodePath]
        }));
    };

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
            <span className={`px-3 py-1 text-sm font-medium rounded-full ${roleClasses[roleName]}`}>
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

    const getStatusBadge = (status) => {
        const statusClasses = {
            active: 'bg-green-100 text-green-800',
            inactive: 'bg-gray-100 text-gray-800',
            suspended: 'bg-red-100 text-red-800',
        };
        const statusLabels = {
            active: 'فعال',
            inactive: 'غیرفعال',
            suspended: 'معلق',
        };
        return (
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${statusClasses[status]}`}>
                {statusLabels[status]}
            </span>
        );
    };

    const TreeNode = ({ node, nodePath = '', level = 0 }) => {
        const hasChildren = Object.keys(node.children).length > 0;
        const hasPermissions = node.permissions.length > 0;
        const isExpanded = expandedNodes[nodePath];

        // Filter logic for search
        const matchesSearch = searchTerm === '' ||
            node.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            node.permissions.some(p =>
                p.display_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                p.name.toLowerCase().includes(searchTerm.toLowerCase())
            ) ||
            Object.values(node.children).some(child =>
                child.displayName.toLowerCase().includes(searchTerm.toLowerCase())
            );

        if (searchTerm && !matchesSearch) {
            return null;
        }

        return (
            <div className="select-none">
                {/* Node Header */}
                <div
                    className={`flex items-center py-2 px-3 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors ${
                        level > 0 ? 'mr-4' : ''
                    }`}
                    style={{ paddingRight: `${level * 20 + 12}px` }}
                    onClick={() => hasChildren && toggleNode(nodePath)}
                >
                    {/* Expand/Collapse Button */}
                    {hasChildren && (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                toggleNode(nodePath);
                            }}
                            className="w-5 h-5 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            {isExpanded ? (
                                <FaChevronDown className="w-3 h-3" />
                            ) : (
                                <FaChevronRight className="w-3 h-3 rotate-180" />
                            )}
                        </button>
                    )}

                    {/* Node Icon */}
                    {/* <div className="ml-2">
                        {hasChildren ? (
                            isExpanded ? (
                                <FaFolderOpen className="w-4 h-4 text-blue-500" />
                            ) : (
                                <FaFolder className="w-4 h-4 text-blue-400" />
                            )
                        ) : hasPermissions ? (
                            <FaFile className="w-4 h-4 text-gray-400" />
                        ) : null}
                    </div> */}

                    {/* Node Name */}
                    <div className="flex-1 mr-2">
                        <span className="text-sm font-medium text-gray-900">
                            {searchTerm ? (
                                <span dangerouslySetInnerHTML={{
                                    __html: node.displayName.replace(
                                        new RegExp(`(${searchTerm})`, 'gi'),
                                        '<mark class="bg-yellow-200">$1</mark>'
                                    )
                                }} />
                            ) : (
                                node.displayName
                            )}
                        </span>
                        {hasPermissions && (
                            <span className="text-xs text-gray-500 mr-2">
                                ({node.permissions.length} مجوز)
                            </span>
                        )}
                    </div>
                </div>

                {/* Node Children */}
                {hasChildren && isExpanded && (
                    <div className="border-r-2 border-gray-200 mr-6">
                        {Object.entries(node.children).map(([childName, childNode]) => (
                            <TreeNode
                                key={childName}
                                node={childNode}
                                nodePath={`${nodePath}/${childName}`}
                                level={level + 1}
                            />
                        ))}
                    </div>
                )}

                {/* Node Permissions */}
                {hasPermissions && isExpanded && (
                    <div className="border-r-2 border-gray-200 mr-6">
                        {node.permissions.map((permission) => (
                            <div
                                key={permission.id}
                                className="flex items-center py-2 px-3 hover:bg-gray-50 transition-colors"
                                style={{ paddingRight: `${(level + 1) * 20 + 12}px` }}
                            >
                                <div className="w-2 h-2 bg-green-500 rounded-full ml-2"></div>
                                <FaFile className="w-3 h-3 text-gray-400 ml-2" />
                                <div className="flex-1 mr-2">
                                    <div className="text-sm font-medium text-gray-900">
                                        {searchTerm ? (
                                            <span dangerouslySetInnerHTML={{
                                                __html: permission.display_name.replace(
                                                    new RegExp(`(${searchTerm})`, 'gi'),
                                                    '<mark class="bg-yellow-200">$1</mark>'
                                                )
                                            }} />
                                        ) : (
                                            permission.display_name
                                        )}
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1">
                                        {permission.name}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <AgencyLayout>
            <Head title={`جزئیات نقش ${role.display_name}`} />

            <div className="py-6">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">
                                    جزئیات نقش {role.display_name}
                                </h1>
                                <p className="mt-2 text-gray-600">
                                    اطلاعات کامل نقش و مجوزهای آن
                                </p>
                            </div>
                            <div className="flex items-center space-x-3 space-x-reverse">
                                <Link
                                    href={route('agency.staff.permissions.edit', role.id)}
                                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <FaEdit className="w-4 h-4 ml-2" />
                                    ویرایش مجوزها
                                </Link>
                                <Link
                                    href={route('agency.staff.permissions')}
                                    className="inline-flex items-center px-4 py-2 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
                                >
                                    <FaArrowRight className="w-4 h-4 ml-2" />
                                    بازگشت به لیست
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Role Information */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center shadow-lg">
                                <FaShieldAlt className="text-white text-xl" />
                            </div>
                            <div className="flex-1">
                                <div className="flex items-center space-x-3 space-x-reverse mb-2">
                                    <h2 className="text-xl font-semibold text-gray-900">
                                        {role.display_name}
                                    </h2>
                                    {getRoleBadge(role.name)}
                                </div>
                                <p className="text-gray-600 mb-2">{role.name}</p>
                                {role.description && (
                                    <p className="text-sm text-gray-500">{role.description}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Statistics */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                                    <FaKey className="w-6 h-6 text-blue-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">مجوزها</p>
                                    <p className="text-2xl font-bold text-gray-900">{role.stats.permissions_count}</p>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <div className="flex items-center">
                                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                                    <FaUsers className="w-6 h-6 text-green-600" />
                                </div>
                                <div className="mr-4">
                                    <p className="text-sm font-medium text-gray-600">کاربران</p>
                                    <p className="text-2xl font-bold text-gray-900">{role.stats.users_count}</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Permissions */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
                        <div className="px-6 py-4 border-b border-gray-200">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-lg font-semibold text-gray-900">مجوزهای این نقش</h3>
                                <span className="text-sm text-gray-500">
                                    {role.permissions.length} مجوز
                                </span>
                            </div>
                            {/* Search Input */}
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="جستجو در مجوزها..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="w-full px-4 py-2 pr-10 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                                <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </div>
                            </div>
                        </div>
                        <div className="p-6">
                            {role.permissions.length > 0 ? (
                                <div className="">
                                    {Object.entries(permissionTree).map(([rootName, rootNode]) => (
                                        <TreeNode
                                            key={rootName}
                                            node={rootNode}
                                            nodePath={rootName}
                                            level={0}
                                        />
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <FaShieldAlt className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                    <p className="text-gray-500">این نقش هیچ مجوزی ندارد</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Users with this role */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                        <div className="px-6 py-4 border-b border-gray-200">
                            <h3 className="text-lg font-semibold text-gray-900">کاربران با این نقش</h3>
                        </div>
                        <div className="p-6">
                            {role.users.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    نام کاربری
                                                </th>
                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    نام کامل
                                                </th>
                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    ایمیل
                                                </th>
                                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    وضعیت
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {role.users.map((user) => (
                                                <tr key={user.id} className="hover:bg-gray-50">
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                        {user.name}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                        {user.fullname}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                        {user.email}
                                                    </td>
                                                    <td className="px-6 py-4 whitespace-nowrap">
                                                        {getStatusBadge(user.status)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <FaUsers className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                    <p className="text-gray-500">هیچ کاربری با این نقش وجود ندارد</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AgencyLayout>
    );
}

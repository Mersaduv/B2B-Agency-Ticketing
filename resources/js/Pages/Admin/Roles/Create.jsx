import { Head, useForm, Link } from "@inertiajs/react";
import AdminLayout from "@/Layouts/AdminLayout";
import { useState, useMemo } from "react";
import {
    FaSave,
    FaArrowRight,
    FaPlus,
    FaShieldAlt,
    FaChevronDown,
    FaChevronRight,
    FaFolder,
    FaFolderOpen,
    FaFile,
} from "react-icons/fa";

export default function CreateRole({
    permissions,
    permissionGroups,
    isSuperAdmin,
}) {
    const [selectedPermissions, setSelectedPermissions] = useState([]);
    const [expandedNodes, setExpandedNodes] = useState(() => {
        // Auto-expand first level nodes
        const autoExpanded = {};
        Object.keys(permissions).forEach((group) => {
            autoExpanded[group] = true;
        });
        return autoExpanded;
    });
    const [searchTerm, setSearchTerm] = useState("");

    const { data, setData, post, processing, errors } = useForm({
        display_name: "",
        description: "",
        scope: "admin",
        is_active: true,
        permissions: [],
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post(route("admin.roles.store"));
    };

    // Filter permissions based on selected scope
    const getFilteredPermissions = () => {
        if (!data.scope) return permissions;

        return Object.entries(permissions).reduce(
            (filtered, [group, groupPermissions]) => {
                const filteredGroupPermissions = groupPermissions.filter(
                    (permission) => {
                        // Filter based on scope
                        if (data.scope === "system") {
                            // System scope can see all permissions
                            return true;
                        } else if (data.scope === "admin") {
                            return (
                                permission.group === "admin" ||
                                permission.group === "users" ||
                                permission.group === "staff" ||
                                permission.group === "reports"
                            );
                        } else if (data.scope === "agency") {
                            return (
                                permission.group === "agency" ||
                                permission.group === "users" ||
                                permission.group === "staff" ||
                                permission.group === "bookings" ||
                                permission.group === "wallet" ||
                                permission.group === "reports"
                            );
                        } else if (data.scope === "transport") {
                            return (
                                permission.group === "transport" ||
                                permission.group === "users" ||
                                permission.group === "staff" ||
                                permission.group === "fleet" ||
                                permission.group === "trips" ||
                                permission.group === "routes" ||
                                permission.group === "reports"
                            );
                        }
                        return true;
                    }
                );

                if (filteredGroupPermissions.length > 0) {
                    filtered[group] = filteredGroupPermissions;
                }

                return filtered;
            },
            {}
        );
    };

    const filteredPermissions = getFilteredPermissions();

    const getDisplayName = (part, index, allParts) => {
        const displayNames = {
            agency: "آژانس",
            users: "کاربران",
            staff: "کارکنان",
            bookings: "بلیت‌ها",
            wallet: "کیف پول",
            reports: "گزارش‌ها",
            admin: "مدیریت",
            dashboard: "داشبورد",
            profile: "پروفایل",
            kyc: "احراز هویت",
            view: "مشاهده",
            create: "ایجاد",
            edit: "ویرایش",
            delete: "حذف",
            manage: "مدیریت",
            assign: "تخصیص",
            status: "وضعیت",
            cancel: "لغو",
            topup: "کریدیت",
            transactions: "تراکنش‌ها",
            export: "خروجی",
            transport: "ترانسپورت",
            fleet: "ناوگان",
            trips: "سفرها",
            routes: "مسیرها",
        };

        return displayNames[part] || part;
    };

    // Build tree structure from filtered permissions
    const permissionTree = useMemo(() => {
        const tree = {};
        const allPermissions = Object.values(filteredPermissions).flat();

        allPermissions.forEach((permission) => {
            const parts = permission.name.split(".");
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
                        isLeaf: i === parts.length - 1,
                    };
                }
                current = current[part].children;
            }

            // Add permission to the leaf node
            const leafParts = permission.name.split(".");
            let leafNode = tree;
            for (let i = 0; i < leafParts.length - 1; i++) {
                leafNode = leafNode[leafParts[i]].children;
            }
            leafNode[leafParts[leafParts.length - 1]].permissions.push(
                permission
            );
        });

        return tree;
    }, [filteredPermissions]);

    const toggleNode = (nodePath) => {
        setExpandedNodes((prev) => ({
            ...prev,
            [nodePath]: !prev[nodePath],
        }));
    };

    const handlePermissionToggle = (permissionId) => {
        setSelectedPermissions((prev) => {
            const newSelection = prev.includes(permissionId)
                ? prev.filter((id) => id !== permissionId)
                : [...prev, permissionId];

            setData("permissions", newSelection);
            return newSelection;
        });
    };

    const handleGroupToggle = (groupPermissions) => {
        const groupPermissionIds = groupPermissions.map((p) => p.id);
        const allSelected = groupPermissionIds.every((id) =>
            selectedPermissions.includes(id)
        );

        if (allSelected) {
            // Deselect all permissions in this group
            const newSelection = selectedPermissions.filter(
                (id) => !groupPermissionIds.includes(id)
            );
            setSelectedPermissions(newSelection);
            setData("permissions", newSelection);
        } else {
            // Select all permissions in this group
            const newSelection = [
                ...new Set([...selectedPermissions, ...groupPermissionIds]),
            ];
            setSelectedPermissions(newSelection);
            setData("permissions", newSelection);
        }
    };

    const isGroupFullySelected = (groupPermissions) => {
        const groupPermissionIds = groupPermissions.map((p) => p.id);
        return groupPermissionIds.every((id) =>
            selectedPermissions.includes(id)
        );
    };

    const isGroupPartiallySelected = (groupPermissions) => {
        const groupPermissionIds = groupPermissions.map((p) => p.id);
        return (
            groupPermissionIds.some((id) => selectedPermissions.includes(id)) &&
            !groupPermissionIds.every((id) => selectedPermissions.includes(id))
        );
    };

    const isNodeFullySelected = (nodePermissions) => {
        const nodePermissionIds = nodePermissions.map((p) => p.id);
        return (
            nodePermissionIds.length > 0 &&
            nodePermissionIds.every((id) => selectedPermissions.includes(id))
        );
    };

    const isNodePartiallySelected = (nodePermissions) => {
        const nodePermissionIds = nodePermissions.map((p) => p.id);
        return (
            nodePermissionIds.some((id) => selectedPermissions.includes(id)) &&
            !nodePermissionIds.every((id) => selectedPermissions.includes(id))
        );
    };

    const getAllPermissionsFromNode = (node) => {
        let allPermissions = [...node.permissions];
        Object.values(node.children).forEach((child) => {
            allPermissions = [
                ...allPermissions,
                ...getAllPermissionsFromNode(child),
            ];
        });
        return allPermissions;
    };

    const handleNodeToggle = (nodePermissions) => {
        const nodePermissionIds = nodePermissions.map((p) => p.id);
        const allSelected = nodePermissionIds.every((id) =>
            selectedPermissions.includes(id)
        );

        if (allSelected) {
            // Deselect all permissions in this node
            const newSelection = selectedPermissions.filter(
                (id) => !nodePermissionIds.includes(id)
            );
            setSelectedPermissions(newSelection);
            setData("permissions", newSelection);
        } else {
            // Select all permissions in this node
            const newSelection = [
                ...new Set([...selectedPermissions, ...nodePermissionIds]),
            ];
            setSelectedPermissions(newSelection);
            setData("permissions", newSelection);
        }
    };

    const TreeNode = ({ node, nodePath = "", level = 0 }) => {
        const hasChildren = Object.keys(node.children).length > 0;
        const hasPermissions = node.permissions.length > 0;
        const isExpanded = expandedNodes[nodePath];
        const allNodePermissions = getAllPermissionsFromNode(node);
        const isFullySelected = isNodeFullySelected(allNodePermissions);
        const isPartiallySelected = isNodePartiallySelected(allNodePermissions);

        // Filter logic for search
        const matchesSearch =
            searchTerm === "" ||
            node.displayName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            node.permissions.some(
                (p) =>
                    p.display_name
                        .toLowerCase()
                        .includes(searchTerm.toLowerCase()) ||
                    p.name.toLowerCase().includes(searchTerm.toLowerCase())
            ) ||
            Object.values(node.children).some((child) =>
                child.displayName
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase())
            );

        if (searchTerm && !matchesSearch) {
            return null;
        }

        return (
            <div className="select-none">
                {/* Node Header */}
                <div
                    className={`flex items-center py-2 px-3 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors ${
                        level > 0 ? "mr-4" : ""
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

                    {/* Node Checkbox */}
                    {(hasPermissions || hasChildren) && (
                        <div className="flex items-center ml-2">
                            <input
                                type="checkbox"
                                checked={isFullySelected}
                                ref={(input) => {
                                    if (input) {
                                        input.indeterminate =
                                            isPartiallySelected &&
                                            !isFullySelected;
                                    }
                                }}
                                onChange={(e) => {
                                    e.stopPropagation();
                                    handleNodeToggle(allNodePermissions);
                                }}
                                onClick={(e) => e.stopPropagation()}
                                className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2"
                            />
                        </div>
                    )}

                    {/* Node Name */}
                    <div className="flex-1 mr-2">
                        <span className="text-sm font-medium text-gray-900">
                            {searchTerm ? (
                                <span
                                    dangerouslySetInnerHTML={{
                                        __html: node.displayName.replace(
                                            new RegExp(`(${searchTerm})`, "gi"),
                                            '<mark class="bg-yellow-200">$1</mark>'
                                        ),
                                    }}
                                />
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
                        {Object.entries(node.children).map(
                            ([childName, childNode]) => (
                                <TreeNode
                                    key={childName}
                                    node={childNode}
                                    nodePath={`${nodePath}/${childName}`}
                                    level={level + 1}
                                />
                            )
                        )}
                    </div>
                )}

                {/* Node Permissions */}
                {hasPermissions && isExpanded && (
                    <div className="border-r-2 border-gray-200 mr-6">
                        {node.permissions.map((permission) => (
                            <div
                                key={permission.id}
                                className="flex items-center py-2 px-3 hover:bg-gray-50 transition-colors cursor-pointer"
                                style={{
                                    paddingRight: `${(level + 1) * 20 + 12}px`,
                                }}
                                onClick={() =>
                                    handlePermissionToggle(permission.id)
                                }
                            >
                                <input
                                    type="checkbox"
                                    checked={selectedPermissions.includes(
                                        permission.id
                                    )}
                                    onChange={() =>
                                        handlePermissionToggle(permission.id)
                                    }
                                    className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2 ml-2"
                                />
                                <FaFile className="w-3 h-3 text-gray-400 ml-2 cursor-pointer" />
                                <div className="flex-1 mr-2">
                                    <div className="text-sm font-medium text-gray-900">
                                        {searchTerm ? (
                                            <span
                                                dangerouslySetInnerHTML={{
                                                    __html: permission.display_name.replace(
                                                        new RegExp(
                                                            `(${searchTerm})`,
                                                            "gi"
                                                        ),
                                                        '<mark class="bg-yellow-200">$1</mark>'
                                                    ),
                                                }}
                                            />
                                        ) : (
                                            permission.display_name
                                        )}
                                    </div>
                                    {permission.description && (
                                        <div className="text-xs text-gray-500 mt-1">
                                            {permission.description}
                                        </div>
                                    )}
                                    <div className="text-xs text-gray-400 mt-1">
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
        <AdminLayout>
            <Head title="افزودن نقش جدید" />

            <div className="py-6">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-3xl font-bold text-gray-900">
                                    افزودن نقش جدید
                                </h1>
                                <p className="mt-2 text-gray-600">
                                    نقش جدید را با مجوزهای مناسب ایجاد کنید
                                </p>
                            </div>
                            <Link
                                href={route("admin.roles.index")}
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
                            {/* Role Information */}
                            <div className="bg-gray-50 p-6 rounded-lg">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                                    <FaShieldAlt className="w-5 h-5 ml-2 text-blue-600" />
                                    اطلاعات نقش
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            نام نقش *
                                        </label>
                                        <input
                                            type="text"
                                            value={data.display_name}
                                            onChange={(e) =>
                                                setData(
                                                    "display_name",
                                                    e.target.value
                                                )
                                            }
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            placeholder="مثال: مدیر آژانس"
                                            required
                                        />
                                        {errors.display_name && (
                                            <p className="text-red-500 text-sm mt-1">
                                                {errors.display_name}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            نقش برای *
                                        </label>
                                        <select
                                            value={data.scope}
                                            onChange={(e) => {
                                                setData(
                                                    "scope",
                                                    e.target.value
                                                );
                                                // Clear all selected permissions when scope changes
                                                setSelectedPermissions([]);
                                                setData("permissions", []);
                                            }}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            required
                                        >
                                            {isSuperAdmin && (
                                                <option value="system">
                                                    مدیر کل
                                                </option>
                                            )}
                                            <option value="admin">
                                                پنل مدیریت
                                            </option>
                                            <option value="agency">
                                                پنل آژانس
                                            </option>
                                            <option value="transport">
                                                پنل شرکت ترانسپورتی
                                            </option>
                                        </select>
                                        {errors.scope && (
                                            <p className="text-red-500 text-sm mt-1">
                                                {errors.scope}
                                            </p>
                                        )}
                                        <p className="text-xs text-gray-500 mt-1">
                                            تعیین کنید این نقش برای کدام پنل است
                                        </p>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            وضعیت
                                        </label>
                                        <select
                                            value={data.is_active}
                                            onChange={(e) =>
                                                setData(
                                                    "is_active",
                                                    e.target.value === "true"
                                                )
                                            }
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value={true}>فعال</option>
                                            <option value={false}>
                                                غیرفعال
                                            </option>
                                        </select>
                                        {errors.is_active && (
                                            <p className="text-red-500 text-sm mt-1">
                                                {errors.is_active}
                                            </p>
                                        )}
                                    </div>

                                    <div className="md:col-span-2">
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            توضیحات
                                        </label>
                                        <textarea
                                            value={data.description}
                                            onChange={(e) =>
                                                setData(
                                                    "description",
                                                    e.target.value
                                                )
                                            }
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                            rows="3"
                                            placeholder="توضیحات کوتاه درباره نقش..."
                                        />
                                        {errors.description && (
                                            <p className="text-red-500 text-sm mt-1">
                                                {errors.description}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-2">
                                            وضعیت
                                        </label>
                                        <select
                                            value={data.is_active}
                                            onChange={(e) =>
                                                setData(
                                                    "is_active",
                                                    e.target.value === "true"
                                                )
                                            }
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value={true}>فعال</option>
                                            <option value={false}>
                                                غیرفعال
                                            </option>
                                        </select>
                                        {errors.is_active && (
                                            <p className="text-red-500 text-sm mt-1">
                                                {errors.is_active}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Permissions Selection */}
                            <div className="bg-gray-50 p-6 rounded-lg">
                                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                                    <FaShieldAlt className="w-5 h-5 ml-2 text-green-600" />
                                    انتخاب مجوزها
                                </h3>

                                <div className="mb-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-sm font-medium text-gray-700">
                                            {selectedPermissions.length} مجوز
                                            انتخاب شده
                                        </span>
                                        {/* <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedPermissions([]);
                                                setData('permissions', []);
                                            }}
                                            className="text-sm text-red-600 hover:text-red-800"
                                        >
                                            پاک کردن همه
                                        </button> */}
                                    </div>
                                    <div className="w-full bg-gray-200 rounded-full h-2">
                                        <div
                                            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                                            style={{
                                                width: `${
                                                    (selectedPermissions.length /
                                                        Object.values(
                                                            filteredPermissions
                                                        ).flat().length) *
                                                    100
                                                }%`,
                                            }}
                                        ></div>
                                    </div>
                                </div>

                                {/* Tree Structure */}
                                <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                                    <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                                        <div className="flex items-center justify-between mb-3">
                                            <h4 className="font-medium text-gray-900">
                                                ساختار درختی مجوزها
                                            </h4>
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <span className="text-sm text-gray-500">
                                                    {selectedPermissions.length}{" "}
                                                    /{" "}
                                                    {
                                                        Object.values(
                                                            filteredPermissions
                                                        ).flat().length
                                                    }{" "}
                                                    انتخاب شده
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        const allPermissionIds =
                                                            Object.values(
                                                                filteredPermissions
                                                            )
                                                                .flat()
                                                                .map(
                                                                    (p) => p.id
                                                                );
                                                        setSelectedPermissions(
                                                            allPermissionIds
                                                        );
                                                        setData(
                                                            "permissions",
                                                            allPermissionIds
                                                        );
                                                    }}
                                                    className="px-3 py-1 text-xs bg-green-100 text-green-800 rounded-full hover:bg-green-200"
                                                >
                                                    انتخاب همه
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedPermissions(
                                                            []
                                                        );
                                                        setData(
                                                            "permissions",
                                                            []
                                                        );
                                                    }}
                                                    className="px-3 py-1 text-xs bg-red-100 text-red-800 rounded-full hover:bg-red-200"
                                                >
                                                    پاک کردن همه
                                                </button>
                                            </div>
                                        </div>
                                        {/* Search Input */}
                                        <div className="relative">
                                            <input
                                                type="text"
                                                placeholder="جستجو در مجوزها..."
                                                value={searchTerm}
                                                onChange={(e) =>
                                                    setSearchTerm(
                                                        e.target.value
                                                    )
                                                }
                                                className="w-full px-4 py-2 pr-10 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                            />
                                            <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                                                <svg
                                                    className="w-4 h-4 text-gray-400"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                                                    />
                                                </svg>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="p-4">
                                        {Object.entries(permissionTree).map(
                                            ([rootName, rootNode]) => (
                                                <TreeNode
                                                    key={rootName}
                                                    node={rootNode}
                                                    nodePath={rootName}
                                                    level={0}
                                                />
                                            )
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Submit Buttons */}
                            <div className="flex justify-end space-x-3 space-x-reverse pt-6 border-t border-gray-200">
                                <Link
                                    href={route("admin.roles.index")}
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
                                            ایجاد نقش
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

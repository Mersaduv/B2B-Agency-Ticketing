import React from 'react';

export default function UsersTableSkeleton({ rows = 10, className = '' }) {
    return (
        <div className={`animate-pulse ${className}`}>
            {/* Table Container */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        {/* Table Header */}
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    <div className="h-4 bg-gray-300 rounded w-16"></div>
                                </th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    <div className="h-4 bg-gray-300 rounded w-20"></div>
                                </th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    <div className="h-4 bg-gray-300 rounded w-16"></div>
                                </th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    <div className="h-4 bg-gray-300 rounded w-20"></div>
                                </th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    <div className="h-4 bg-gray-300 rounded w-24"></div>
                                </th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                    <div className="h-4 bg-gray-300 rounded w-16"></div>
                                </th>
                            </tr>
                        </thead>

                        {/* Table Body */}
                        <tbody className="bg-white divide-y divide-gray-200">
                            {Array.from({ length: rows }).map((_, index) => (
                                <tr key={index} className="hover:bg-gray-50 transition-colors">
                                    {/* User Column - Avatar + Name + Email */}
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center">
                                            <div className="w-10 h-10 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex-shrink-0"></div>
                                            <div className="mr-4 space-y-2">
                                                <div className="h-4 bg-gray-200 rounded w-24"></div>
                                                <div className="h-3 bg-gray-100 rounded w-32"></div>
                                            </div>
                                        </div>
                                    </td>

                                    {/* Status Column */}
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-gray-100">
                                            <div className="w-3 h-3 bg-gray-300 rounded-full ml-1"></div>
                                            <div className="h-4 bg-gray-200 rounded w-12"></div>
                                        </div>
                                    </td>

                                    {/* Section Column */}
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="h-4 bg-gray-200 rounded w-20"></div>
                                    </td>

                                    {/* Roles Column */}
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex flex-wrap gap-1">
                                            <div className="h-6 bg-blue-100 rounded-md w-16"></div>
                                            <div className="h-6 bg-blue-100 rounded-md w-20"></div>
                                        </div>
                                    </td>

                                    {/* Date Column */}
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="h-4 bg-gray-200 rounded w-20"></div>
                                    </td>

                                    {/* Actions Column */}
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="flex items-center space-x-2 space-x-reverse">
                                            <div className="w-4 h-4 bg-gray-200 rounded"></div>
                                            <div className="w-4 h-4 bg-gray-200 rounded"></div>
                                            <div className="w-4 h-4 bg-gray-200 rounded"></div>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Pagination Skeleton */}
                <div className="bg-white px-6 py-4 border-t border-gray-200">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <div className="h-4 bg-gray-200 rounded w-32"></div>
                            <div className="flex items-center space-x-2 space-x-reverse">
                                <div className="h-8 bg-gray-200 rounded w-16"></div>
                                <div className="h-8 bg-gray-200 rounded w-8"></div>
                            </div>
                        </div>
                        <div className="flex items-center space-x-2 space-x-reverse">
                            <div className="h-8 bg-gray-200 rounded w-8"></div>
                            <div className="h-8 bg-gray-200 rounded w-8"></div>
                            <div className="h-8 bg-gray-200 rounded w-8"></div>
                            <div className="h-8 bg-gray-200 rounded w-8"></div>
                            <div className="h-8 bg-gray-200 rounded w-8"></div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

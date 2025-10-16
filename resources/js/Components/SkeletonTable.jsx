import React from 'react';

export default function SkeletonTable({
    columns = 5,
    rows = 10,
    showHeader = true,
    showActions = true,
    className = ''
}) {
    return (
        <div className={`animate-pulse ${className}`}>
            {/* Table Header */}
            {showHeader && (
                <div className="bg-white border-b border-gray-200">
                    <div className="px-6 py-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4 space-x-reverse">
                                <div className="h-4 bg-gray-200 rounded w-24"></div>
                                <div className="h-4 bg-gray-200 rounded w-32"></div>
                            </div>
                            <div className="flex items-center space-x-3 space-x-reverse">
                                <div className="h-8 bg-gray-200 rounded w-20"></div>
                                <div className="h-8 bg-gray-200 rounded w-24"></div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Table */}
            <div className="bg-white shadow-sm border border-gray-200 rounded-lg overflow-hidden">
                {/* Table Header */}
                <div className="bg-gray-50 border-b border-gray-200">
                    <div className="grid grid-cols-12 gap-4 px-6 py-3">
                        {Array.from({ length: columns }).map((_, index) => (
                            <div key={index} className="flex items-center">
                                <div className="h-4 bg-gray-300 rounded w-full"></div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Table Body */}
                <div className="divide-y divide-gray-200">
                    {Array.from({ length: rows }).map((_, rowIndex) => (
                        <div key={rowIndex} className="grid grid-cols-12 gap-4 px-6 py-4 hover:bg-gray-50">
                            {Array.from({ length: columns }).map((_, colIndex) => (
                                <div key={colIndex} className="flex items-center">
                                    {colIndex === 0 ? (
                                        // First column - Avatar and name
                                        <div className="flex items-center space-x-3 space-x-reverse">
                                            <div className="w-8 h-8 bg-gray-200 rounded-full"></div>
                                            <div className="space-y-2">
                                                <div className="h-4 bg-gray-200 rounded w-24"></div>
                                                <div className="h-3 bg-gray-100 rounded w-16"></div>
                                            </div>
                                        </div>
                                    ) : colIndex === columns - 1 && showActions ? (
                                        // Last column - Actions
                                        <div className="flex items-center space-x-2 space-x-reverse">
                                            <div className="w-6 h-6 bg-gray-200 rounded"></div>
                                            <div className="w-6 h-6 bg-gray-200 rounded"></div>
                                            <div className="w-6 h-6 bg-gray-200 rounded"></div>
                                        </div>
                                    ) : (
                                        // Regular columns
                                        <div className="space-y-2">
                                            <div className="h-4 bg-gray-200 rounded w-full"></div>
                                            {Math.random() > 0.5 && (
                                                <div className="h-3 bg-gray-100 rounded w-3/4"></div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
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
    );
}

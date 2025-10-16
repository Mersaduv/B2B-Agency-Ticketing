import React from 'react';

export default function SkeletonCard({
    showImage = true,
    showActions = true,
    showDescription = true,
    className = ''
}) {
    return (
        <div className={`animate-pulse bg-white rounded-lg border border-gray-200 p-6 ${className}`}>
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3 space-x-reverse">
                    {showImage && (
                        <div className="w-12 h-12 bg-gray-200 rounded-full"></div>
                    )}
                    <div className="space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-32"></div>
                        <div className="h-3 bg-gray-100 rounded w-24"></div>
                    </div>
                </div>
                {showActions && (
                    <div className="flex items-center space-x-2 space-x-reverse">
                        <div className="w-6 h-6 bg-gray-200 rounded"></div>
                        <div className="w-6 h-6 bg-gray-200 rounded"></div>
                    </div>
                )}
            </div>

            {/* Content */}
            {showDescription && (
                <div className="space-y-3 mb-4">
                    <div className="h-4 bg-gray-200 rounded w-full"></div>
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                </div>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4 space-x-reverse">
                    <div className="h-3 bg-gray-100 rounded w-16"></div>
                    <div className="h-3 bg-gray-100 rounded w-20"></div>
                </div>
                <div className="h-6 bg-gray-200 rounded w-16"></div>
            </div>
        </div>
    );
}

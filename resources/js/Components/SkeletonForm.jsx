import React from 'react';

export default function SkeletonForm({
    fields = 5,
    showTitle = true,
    showActions = true,
    className = ''
}) {
    return (
        <div className={`animate-pulse ${className}`}>
            <div className="bg-white rounded-lg border border-gray-200 p-6">
                {/* Title */}
                {showTitle && (
                    <div className="mb-6">
                        <div className="h-6 bg-gray-200 rounded w-48 mb-2"></div>
                        <div className="h-4 bg-gray-100 rounded w-64"></div>
                    </div>
                )}

                {/* Form Fields */}
                <div className="space-y-6">
                    {Array.from({ length: fields }).map((_, index) => (
                        <div key={index} className="space-y-2">
                            <div className="h-4 bg-gray-200 rounded w-24"></div>
                            <div className="h-10 bg-gray-100 rounded-lg"></div>
                        </div>
                    ))}
                </div>

                {/* Actions */}
                {showActions && (
                    <div className="flex items-center justify-end space-x-4 space-x-reverse mt-8 pt-6 border-t border-gray-200">
                        <div className="h-10 bg-gray-200 rounded w-24"></div>
                        <div className="h-10 bg-gray-200 rounded w-32"></div>
                    </div>
                )}
            </div>
        </div>
    );
}

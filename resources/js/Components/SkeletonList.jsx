import React from 'react';

export default function SkeletonList({
    items = 5,
    showAvatar = true,
    showActions = true,
    className = ''
}) {
    return (
        <div className={`animate-pulse ${className}`}>
            <div className="bg-white shadow-sm border border-gray-200 rounded-lg overflow-hidden">
                {Array.from({ length: items }).map((_, index) => (
                    <div key={index} className="flex items-center justify-between px-6 py-4 border-b border-gray-200 last:border-b-0">
                        <div className="flex items-center space-x-4 space-x-reverse">
                            {showAvatar && (
                                <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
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
                ))}
            </div>
        </div>
    );
}

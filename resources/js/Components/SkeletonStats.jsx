import React from 'react';

export default function SkeletonStats({
    cards = 4,
    className = ''
}) {
    return (
        <div className={`animate-pulse ${className}`}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {Array.from({ length: cards }).map((_, index) => (
                    <div key={index} className="bg-white rounded-lg border border-gray-200 p-6">
                        <div className="flex items-center justify-between mb-4">
                            <div className="w-12 h-12 bg-gray-200 rounded-lg"></div>
                            <div className="w-6 h-6 bg-gray-200 rounded"></div>
                        </div>
                        <div className="space-y-2">
                            <div className="h-6 bg-gray-200 rounded w-16"></div>
                            <div className="h-4 bg-gray-100 rounded w-24"></div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

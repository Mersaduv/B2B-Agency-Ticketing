import React from 'react';

export const Alert = ({ className = '', variant = 'default', children, ...props }) => {
    const baseClasses = 'p-4 rounded-md border';

    const variants = {
        default: 'bg-blue-50 border-blue-200 text-blue-800',
        success: 'bg-green-50 border-green-200 text-green-800',
        warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
        error: 'bg-red-50 border-red-200 text-red-800',
    };

    const variantClass = variants[variant] || variants.default;

    return (
        <div className={`${baseClasses} ${variantClass} ${className}`} {...props}>
            {children}
        </div>
    );
};

export const AlertDescription = ({ className = '', children, ...props }) => (
    <div className={`text-sm ${className}`} {...props}>
        {children}
    </div>
);

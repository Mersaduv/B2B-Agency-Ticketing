import React from 'react';

const cardVariants = {
    default: 'bg-white rounded-lg border border-gray-200 shadow-sm',
    brand: 'bg-white overflow-hidden rounded-2xl border border-gray-200 shadow-lg',
};

const headerVariants = {
    brand: 'border-b-0 bg-gradient-to-l from-sky-700 to-blue-900 px-6 py-4',
    plain: 'px-6 py-4 border-b border-gray-200',
};

const titleVariants = {
    brand: 'text-base font-semibold text-white flex items-center gap-2 [&_svg]:text-white',
    plain: 'text-lg font-semibold text-gray-900',
};

export const Card = ({ className = '', variant = 'brand', children, ...props }) => (
    <div className={`${cardVariants[variant] ?? cardVariants.default} ${className}`} {...props}>
        {children}
    </div>
);

export const CardHeader = ({ className = '', variant = 'brand', children, ...props }) => (
    <div className={`${headerVariants[variant] ?? headerVariants.brand} ${className}`} {...props}>
        {children}
    </div>
);

export const CardTitle = ({ className = '', variant = 'brand', children, ...props }) => (
    <h3 className={`${titleVariants[variant] ?? titleVariants.brand} ${className}`} {...props}>
        {children}
    </h3>
);

export const CardContent = ({ className = '', children, noPadding = false, ...props }) => (
    <div className={noPadding ? className : `px-6 py-4 ${className}`} {...props}>
        {children}
    </div>
);

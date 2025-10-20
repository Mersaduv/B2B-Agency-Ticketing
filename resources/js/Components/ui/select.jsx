import React from 'react';

export const Select = ({ children, value, onValueChange, ...props }) => {
    const handleChange = (e) => {
        onValueChange(e.target.value);
    };

    return (
        <select
            value={value}
            onChange={handleChange}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            {...props}
        >
            {children}
        </select>
    );
};

export const SelectTrigger = ({ className = '', children, ...props }) => (
    <div className={`relative ${className}`} {...props}>
        {children}
    </div>
);

export const SelectContent = ({ children, ...props }) => (
    <div {...props}>
        {children}
    </div>
);

export const SelectItem = ({ value, children, ...props }) => (
    <option value={value} {...props}>
        {children}
    </option>
);

export const SelectValue = ({ placeholder, ...props }) => (
    <option value="" {...props}>
        {placeholder}
    </option>
);

import React from 'react';

export const Select = ({ children, value, onValueChange, ...props }) => {
    const handleChange = (e) => {
        onValueChange(e.target.value);
    };

    return (
        <select
            value={value}
            onChange={handleChange}
            className="block w-full px-3 py-3.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            {...props}
        >
            {children}
        </select>
    );
};

export const SelectTrigger = ({ className = '', children, ...props }) => {
    // For native select, we don't need a trigger wrapper
    return null;
};

export const SelectContent = ({ children, ...props }) => (
    <React.Fragment {...props}>
        {children}
    </React.Fragment>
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

import React, { createContext, useContext, useState } from 'react';

const TabsContext = createContext();

export const Tabs = ({ defaultValue, children, className = '', ...props }) => {
    const [activeTab, setActiveTab] = useState(defaultValue);

    return (
        <TabsContext.Provider value={{ activeTab, setActiveTab }}>
            <div className={className} {...props}>
                {children}
            </div>
        </TabsContext.Provider>
    );
};

export const TabsList = ({ className = '', children, ...props }) => (
    <div className={`flex space-x-1 rounded-lg bg-gray-100 p-1 ${className}`} {...props}>
        {children}
    </div>
);

export const TabsTrigger = ({ value, className = '', children, ...props }) => {
    const { activeTab, setActiveTab } = useContext(TabsContext);
    const isActive = activeTab === value;

    return (
        <button
            className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
            } ${className}`}
            onClick={() => setActiveTab(value)}
            {...props}
        >
            {children}
        </button>
    );
};

export const TabsContent = ({ value, className = '', children, ...props }) => {
    const { activeTab } = useContext(TabsContext);

    if (activeTab !== value) {
        return null;
    }

    return (
        <div className={className} {...props}>
            {children}
        </div>
    );
};

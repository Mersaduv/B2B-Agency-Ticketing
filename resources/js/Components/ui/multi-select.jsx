import React, { useState, useEffect, useRef } from 'react';
import { FaSearch, FaTimes, FaCheck } from 'react-icons/fa';

const MultiSelect = ({
    options = [],
    selectedValues = [],
    onChange,
    placeholder = "جستجو و انتخاب...",
    displayKey = "name",
    valueKey = "id",
    searchKeys = ["name"],
    disabled = false,
    className = "",
    inputClassName = "",
    maxHeight = "200px",
    noResultsText = "نتیجه‌ای یافت نشد",
    dir = "rtl"
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const inputRef = useRef(null);
    const dropdownRef = useRef(null);

    // Get selected options
    const selectedOptions = options.filter(option =>
        selectedValues.includes(option[valueKey])
    );

    // Filter options
    const filteredOptions = options.filter(option => {
        // Exclude already selected options
        if (selectedValues.includes(option[valueKey])) {
            return false;
        }

        // Filter by search term
        if (!searchTerm.trim()) return true;

        const searchLower = searchTerm.toLowerCase().trim();
        return searchKeys.some(key => {
            const fieldValue = option[key];
            if (typeof fieldValue === 'string') {
                return fieldValue.toLowerCase().includes(searchLower);
            }
            return false;
        });
    });

    // Handle input change
    const handleInputChange = (e) => {
        const newValue = e.target.value;
        setSearchTerm(newValue);
        setIsOpen(true);
        setHighlightedIndex(-1);
    };

    // Handle option select
    const handleOptionSelect = (option) => {
        setSearchTerm("");
        setIsOpen(false);
        setHighlightedIndex(-1);

        if (onChange) {
            const newValues = [...selectedValues, option[valueKey]];
            onChange(newValues);
        }
    };

    // Handle remove selected item
    const handleRemove = (value) => {
        if (onChange) {
            const newValues = selectedValues.filter(v => v !== value);
            onChange(newValues);
        }
    };

    // Handle keyboard navigation
    const handleKeyDown = (e) => {
        if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            setIsOpen(true);
            return;
        }

        if (!isOpen) return;

        switch (e.key) {
            case 'ArrowDown':
                e.preventDefault();
                setHighlightedIndex(prev =>
                    prev < filteredOptions.length - 1 ? prev + 1 : 0
                );
                break;
            case 'ArrowUp':
                e.preventDefault();
                setHighlightedIndex(prev =>
                    prev > 0 ? prev - 1 : filteredOptions.length - 1
                );
                break;
            case 'Enter':
                e.preventDefault();
                if (highlightedIndex >= 0 && filteredOptions[highlightedIndex]) {
                    handleOptionSelect(filteredOptions[highlightedIndex]);
                }
                break;
            case 'Escape':
                setIsOpen(false);
                setHighlightedIndex(-1);
                break;
        }
    };

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target) &&
                inputRef.current &&
                !inputRef.current.contains(event.target)
            ) {
                setIsOpen(false);
                setHighlightedIndex(-1);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <div className={`relative ${className}`} dir={dir}>
            {/* Selected items display */}
            <div className="flex flex-wrap gap-2 mb-2">
                {selectedOptions.map(option => (
                    <div
                        key={option[valueKey]}
                        className="inline-flex items-center gap-2 px-3 py-1 bg-blue-100 text-blue-800 rounded-lg text-sm"
                    >
                        <span>{option[displayKey]}</span>
                        <button
                            type="button"
                            onClick={() => handleRemove(option[valueKey])}
                            className="hover:text-blue-900 transition-colors"
                        >
                            <FaTimes className="w-3 h-3" />
                        </button>
                    </div>
                ))}
            </div>

            {/* Input */}
            <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <FaSearch className="h-4 w-4 text-gray-400" />
                </div>
                <input
                    ref={inputRef}
                    type="text"
                    value={searchTerm}
                    onChange={handleInputChange}
                    onKeyDown={handleKeyDown}
                    onFocus={() => setIsOpen(true)}
                    placeholder={placeholder}
                    disabled={disabled}
                    className={`
                        w-full pr-10 pl-4 py-3 border border-gray-300 rounded-xl
                        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                        transition-all duration-200 bg-white hover:border-gray-400
                        ${disabled ? 'bg-gray-50 cursor-not-allowed' : ''}
                        ${inputClassName}
                    `}
                />
            </div>

            {/* Dropdown */}
            {isOpen && (
                <div
                    ref={dropdownRef}
                    className="absolute z-[99999] w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg"
                    style={{
                        maxHeight,
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        right: 0,
                        zIndex: 99999
                    }}
                >
                    <div className="max-h-full overflow-y-auto">
                        {filteredOptions.length > 0 ? (
                            filteredOptions.map((option, index) => (
                                <button
                                    key={option[valueKey]}
                                    type="button"
                                    onClick={() => handleOptionSelect(option)}
                                    className={`
                                        w-full px-4 py-3 text-right text-sm hover:bg-gray-50
                                        transition-colors duration-150 flex items-center justify-between
                                        ${index === highlightedIndex ? 'bg-blue-50 text-blue-700' : 'text-gray-900'}
                                    `}
                                >
                                    <span className="truncate">
                                        {option[displayKey]}
                                    </span>
                                </button>
                            ))
                        ) : (
                            <div className="px-4 py-3 text-center text-gray-500 text-sm">
                                {noResultsText}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default MultiSelect;

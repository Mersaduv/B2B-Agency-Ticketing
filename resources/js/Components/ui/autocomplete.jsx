import React, { useState, useEffect, useRef, useMemo } from 'react';
import { FaChevronDown, FaSearch, FaTimes } from 'react-icons/fa';

const Autocomplete = ({
    options = [],
    value = "",
    onChange,
    onSelect,
    placeholder = "جستجو و انتخاب...",
    displayKey = "name",
    valueKey = "id",
    searchKeys = ["name"],
    disabled = false,
    className = "",
    inputClassName = "",
    dropdownClassName = "",
    maxHeight = "200px",
    noResultsText = "نتیجه‌ای یافت نشد",
    loading = false,
    loadingText = "در حال بارگذاری...",
    clearable = true,
    dir = "rtl"
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const inputRef = useRef(null);
    const dropdownRef = useRef(null);

    // Filter options based on search term
    const filteredOptions = useMemo(() => {
        if (!searchTerm.trim()) return options;

        const searchLower = searchTerm.toLowerCase().trim();
        return options.filter(option => {
            return searchKeys.some(key => {
                const fieldValue = option[key];
                if (typeof fieldValue === 'string') {
                    return fieldValue.toLowerCase().includes(searchLower);
                }
                return false;
            });
        });
    }, [options, searchTerm, searchKeys]);

    // Find selected option
    const selectedOption = useMemo(() => {
        return options.find(option => option[valueKey]?.toString() === value?.toString());
    }, [options, value, valueKey]);


    // Handle input change
    const handleInputChange = (e) => {
        const newValue = e.target.value;
        setSearchTerm(newValue);
        setIsOpen(true);
        setHighlightedIndex(-1);

        if (onChange) {
            onChange(newValue);
        }
    };

    // Handle option select
    const handleOptionSelect = (option) => {
        setSearchTerm("");
        setIsOpen(false);
        setHighlightedIndex(-1);

        if (onSelect) {
            onSelect(option);
        }
    };

    // Handle clear
    const handleClear = () => {
        setSearchTerm("");
        setIsOpen(false);
        setHighlightedIndex(-1);

        if (onSelect) {
            onSelect(null);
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

    // Update search term when value changes externally
    useEffect(() => {
        if (selectedOption) {
            setSearchTerm(selectedOption[displayKey] || "");
        } else if (!value) {
            setSearchTerm("");
        }
    }, [value, selectedOption, displayKey]);

    return (
        <div className={`relative ${className}`} dir={dir}>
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

                {/* Clear button */}
                {clearable && (value || searchTerm) && !disabled && (
                    <button
                        type="button"
                        onClick={handleClear}
                        className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 hover:text-gray-600"
                    >
                        <FaTimes className="h-4 w-4" />
                    </button>
                )}

                {/* Dropdown arrow */}
                {/* <div className="absolute inset-y-0 left-1 pl-3 flex items-center pointer-events-none">
                    <FaChevronDown
                        className={`h-4 w-4 text-gray-400 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                        }`}
                    />
                </div> */}
            </div>

            {/* Dropdown */}
            {isOpen && (
                <div
                    ref={dropdownRef}
                    className={`
                        absolute z-[99999] w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg
                        ${dropdownClassName}
                    `}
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
                        {loading ? (
                            <div className="px-4 py-3 text-center text-gray-500">
                                <div className="flex items-center justify-center space-x-2 space-x-reverse">
                                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-300 border-t-blue-600"></div>
                                    <span>{loadingText}</span>
                                </div>
                            </div>
                        ) : filteredOptions.length > 0 ? (
                            filteredOptions.map((option, index) => (
                                <button
                                    key={option[valueKey]}
                                    type="button"
                                    onClick={() => handleOptionSelect(option)}
                                    className={`
                                        w-full px-4 py-3 text-right text-sm hover:bg-gray-50
                                        transition-colors duration-150 flex items-center justify-between
                                        ${index === highlightedIndex ? 'bg-blue-50 text-blue-700' : 'text-gray-900'}
                                        ${option[valueKey]?.toString() === value?.toString() ? 'bg-blue-100 text-blue-800' : ''}
                                    `}
                                >
                                    <span className="truncate">
                                        {option[displayKey]}
                                    </span>
                                    {option[valueKey]?.toString() === value?.toString() && (
                                        <span className="text-blue-600 text-xs">✓</span>
                                    )}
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

export default Autocomplete;

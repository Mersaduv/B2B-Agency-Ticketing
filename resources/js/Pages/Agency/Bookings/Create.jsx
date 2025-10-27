import React, { useState, useEffect, useRef } from "react";
import { Head, router } from "@inertiajs/react";
import AgencyLayout from "@/Layouts/AgencyLayout";
import SeatMap from "@/Components/SeatMap";
import ProgressBar from "@/Components/ProgressBar";
import { Card, CardContent, CardHeader, CardTitle } from "@/Components/ui/card";
import { Button } from "@/Components/ui/button";
import { Input } from "@/Components/ui/input";
import { Label } from "@/Components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/Components/ui/select";
import { Textarea } from "@/Components/ui/textarea";
import { Badge } from "@/Components/ui/badge";
import DatePicker from "react-multi-date-picker";
import persian from "react-date-object/calendars/persian";
import gregorian from "react-date-object/calendars/gregorian";
import persian_fa from "react-date-object/locales/persian_fa";
import DateObject from "react-date-object";
import {
    formatDate as formatDateUtil,
    formatCurrency as formatCurrencyUtil,
} from "@/Utils/formatters";

// Afghan Persian locale with Afghan month names
const afghanPersianLocale = {
    name: "afghan_persian",
    months: [
        ["حمل", "حمل"],
        ["ثور", "ثور"],
        ["جوزا", "جوزا"],
        ["سرطان", "سرطان"],
        ["اسد", "اسد"],
        ["سنبله", "سنبله"],
        ["میزان", "میزان"],
        ["عقرب", "عقرب"],
        ["قوس", "قوس"],
        ["جدی", "جدی"],
        ["دلو", "دلو"],
        ["حوت", "حوت"],
    ],
    weekDays: [
        ["شنبه", "ش"],
        ["یکشنبه", "ی"],
        ["دوشنبه", "د"],
        ["سه‌شنبه", "س"],
        ["چهارشنبه", "چ"],
        ["پنج‌شنبه", "پ"],
        ["جمعه", "ج"],
    ],
    digits: ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"],
    meridiems: [
        ["قبل از ظهر", "ق.ظ"],
        ["بعد از ظهر", "ب.ظ"],
    ],
};

import {
    User,
    Phone,
    Mail,
    MapPin,
    Calendar,
    Clock,
    Bus,
    Square,
    DollarSign,
    Wifi,
    Power,
    Accessibility,
    ArrowRight,
    CheckCircle,
    AlertCircle,
    Search,
    Filter,
    Users,
    Star,
    Shield,
    Coffee,
    Car,
    Plane,
    Train,
    Zap,
    Heart,
    Snowflake,
    Sun,
    Moon,
    ArrowLeft,
    LucideArrowDownNarrowWide,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import {
    FaUser,
    FaExclamationTriangle,
    FaMapMarkerAlt,
    FaWheelchair,
    FaArrowLeft,
    FaCog,
    FaCheck,
} from "react-icons/fa";
import BackButton from "@/Components/BackButton";

// Function to convert Persian/Arabic numerals to English numerals
const convertToEnglishNumerals = (str) => {
    const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
    const arabicDigits = "٠١٢٣٤٥٦٧٨٩";
    const englishDigits = "0123456789";

    return str
        .replace(/[۰-۹]/g, (d) => englishDigits[persianDigits.indexOf(d)])
        .replace(/[٠-٩]/g, (d) => englishDigits[arabicDigits.indexOf(d)]);
};

// Autocomplete Component
const AutocompleteInput = ({
    value,
    onChange,
    options,
    placeholder,
    className = "",
    icon: Icon,
    iconClassName = "",
    parentContainerId = null
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [inputValue, setInputValue] = useState(value || "");
    const [filteredOptions, setFilteredOptions] = useState(options);
    const inputRef = useRef(null);
    const dropdownRef = useRef(null);
    const containerRef = useRef(null);

    useEffect(() => {
        setInputValue(value || "");
    }, [value]);

    useEffect(() => {
        if (inputValue === "") {
            setFilteredOptions(options);
        } else {
            const filtered = options.filter(option =>
                option.toLowerCase().includes(inputValue.toLowerCase())
            );
            setFilteredOptions(filtered);
        }
    }, [inputValue, options]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            // بررسی اینکه آیا کلیک خارج از کل کامپوننت autocomplete بوده یا نه
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        const handleEscapeKey = (event) => {
            if (event.key === 'Escape') {
                setIsOpen(false);
                inputRef.current?.blur();
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            document.addEventListener('touchstart', handleClickOutside);
            document.addEventListener('keydown', handleEscapeKey);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('touchstart', handleClickOutside);
            document.removeEventListener('keydown', handleEscapeKey);
        };
    }, [isOpen]);

    const handleInputChange = (e) => {
        const newValue = e.target.value;
        setInputValue(newValue);
        onChange(newValue);
        setIsOpen(true);
    };

    const handleOptionClick = (option) => {
        setInputValue(option);
        onChange(option);
        setIsOpen(false);
    };

    const handleInputFocus = () => {
        setIsOpen(true);
    };

    // Handle parent container click
    useEffect(() => {
        if (parentContainerId) {
            const parentContainer = document.getElementById(parentContainerId);
            if (parentContainer) {
                const handleParentClick = (event) => {
                    // Check if click is not on the input itself (to avoid double triggering)
                    if (!inputRef.current?.contains(event.target)) {
                        inputRef.current?.focus();
                        setIsOpen(true);
                    }
                };

                parentContainer.addEventListener('click', handleParentClick);

                return () => {
                    parentContainer.removeEventListener('click', handleParentClick);
                };
            }
        }
    }, [parentContainerId]);

    return (
        <div className=" w-full" ref={containerRef}>
            <div className="relative">
                <Input
                    ref={inputRef}
                    type="text"
                    value={inputValue}
                    onChange={handleInputChange}
                    onFocus={handleInputFocus}
                    placeholder={placeholder}
                    className={`${className} pr-12 border-0 focus:ring-0 focus:border-0 shadow-none text-xl font-medium placeholder:text-lg placeholder:text-gray-500`}
                    autoComplete="off"
                />
                {Icon && (
                    <Icon className={`absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none ${iconClassName}`} />
                )}
            </div>

            {isOpen && (
                <div
                    ref={dropdownRef}
                    className="absolute right-0 z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto"
                >
                    {filteredOptions.length > 0 ? (
                        filteredOptions.map((option, index) => (
                            <div
                                key={index}
                                onClick={() => handleOptionClick(option)}
                                className="px-4 py-4 hover:bg-blue-50 cursor-pointer text-right border-b border-gray-100 last:border-b-0 transition-colors duration-150 hover:text-blue-700 text-lg font-medium"
                            >
                                {option}
                            </div>
                        ))
                    ) : inputValue ? (
                        <div className="px-4 py-4 text-gray-500 text-center text-base">
                            شهری با نام "{inputValue}" یافت نشد
                        </div>
                    ) : (
                        <div className="px-4 py-4 text-gray-500 text-center text-base">
                            شهر مورد نظر خود را تایپ کنید
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

// DatePicker Container Component
const DatePickerContainer = ({ searchForm, setSearchForm, afghanPersianLocale }) => {
    const datePickerRef = useRef(null);

    useEffect(() => {
        const parentContainer = document.getElementById('AutocompleteInputParent-3');
        if (parentContainer) {
            const handleParentClick = (event) => {
                // Check if click is not on the DatePicker input itself
                const datePickerInput = parentContainer.querySelector('input');
                if (!datePickerInput?.contains(event.target)) {
                    // Trigger DatePicker opening by focusing on input
                    if (datePickerInput) {
                        datePickerInput.focus();
                        datePickerInput.click();
                    }
                }
            };

            parentContainer.addEventListener('click', handleParentClick);

            return () => {
                parentContainer.removeEventListener('click', handleParentClick);
            };
        }
    }, []);

    return (
        <div id="AutocompleteInputParent-3" className="flex relative items-center p-2 px-4 bg-gray-50 hover:bg-gray-100 rounded-xl cursor-pointer">
            <Label
                htmlFor="departure_date"
                className="text-sm font-semibold text-gray-700 flex items-center cursor-pointer"
            >
                <Calendar className="w-10 h-10 ml-2 text-purple-500" />
            </Label>
            <div className="relative group">
                <DatePicker
                    ref={datePickerRef}
                    portal
                    value={searchForm.departure_date}
                    onChange={(date) => {
                        if (date) {
                            const manualFormat = `${date.year}/${date.month.index + 1}/${date.day}`;
                            console.log("📅 DatePicker selected Persian:", manualFormat, date.month.index);
                        }
                        setSearchForm({
                            ...searchForm,
                            departure_date: date,
                        });
                    }}
                    calendar={persian}
                    locale={afghanPersianLocale}
                    calendarPosition="bottom-center"
                    className="w-full"
                    inputClass="w-full border-0 bg-transparent text-right h-16 focus:ring-0 focus:border-0 text-xl font-medium placeholder:text-lg placeholder:text-gray-500 cursor-pointer"
                    placeholder="انتخاب تاریخ حرکت"
                    title="تاریخ حرکت را انتخاب کنید"
                    format="YYYY/MM/DD"
                    editable={false}
                    showOtherDays={true}
                    highlightToday={true}
                    minDate={new Date()}
                    style={{ zIndex: 99999, width: '100%' }}
                />
            </div>
        </div>
    );
};

// Slider Date Picker Component
const SliderDatePicker = ({ selectedDate, onDateSelect, availableTrips = [], loading = false, getPersianMonthName }) => {
    const sliderRef = useRef(null);

    // Generate dates starting from selected date or today, extending 30 days
    const generateDates = () => {
        const dates = [];

        // CRITICAL FIX: Always start with today and force Afghan locale
        const actualToday = new DateObject();
        const todayPersian = actualToday.convert(persian, afghanPersianLocale);

        console.log("🔥 Today in SliderDatePicker:", {
            gregorian: actualToday.format("YYYY-MM-DD"),
            persian: `${todayPersian.year}/${todayPersian.month.index + 1}/${todayPersian.day}`,
            monthIndex: todayPersian.month.index,
            monthName: getPersianMonthName(todayPersian.month.index)
        });


        // CRITICAL FIX: Start from selectedDate in Gregorian, then generate dates
        let startGregorianDate;
        if (selectedDate) {
            // selectedDate is already Gregorian like "2025-11-08"
            startGregorianDate = new DateObject(selectedDate, { calendar: gregorian });
            console.log("🚀 Starting from selectedDate:", {
                selectedDate: selectedDate,
                parsedGregorian: startGregorianDate.format("YYYY-MM-DD"),
                calendar: startGregorianDate.calendar?.name
            });
        } else {
            // Use today's date in Gregorian
            startGregorianDate = new DateObject();
            console.log("🚀 Starting from today");
        }

        // Generate 30 days starting from the Gregorian start date
        for (let i = 0; i < 30; i++) {
            // Add days to the Gregorian start date
            const gregorianDate = new DateObject(startGregorianDate).add(i, "days");

            // CRITICAL FIX: Create a separate Persian date object to avoid contamination
            const persianDate = new DateObject(gregorianDate).convert(persian, afghanPersianLocale);

            // Ensure gregorianDate stays pure Gregorian - create a fresh copy
            const pureGregorianDate = new DateObject(gregorianDate.format("YYYY-MM-DD"), { calendar: gregorian });

            // Check if this is today using manual format
            const persianManualFormat = `${persianDate.year}/${persianDate.month.index + 1}/${persianDate.day}`;
            const todayManualFormat = `${todayPersian.year}/${todayPersian.month.index + 1}/${todayPersian.day}`;
            const isToday = persianManualFormat === todayManualFormat;

            // Debug the date creation process for first few dates
            if (i < 3) {
                console.log(`🔧 ULTIMATE FIX [${i}]:`, {
                    startGregorian: selectedDate || "today",
                    gregorianAfterAdd: pureGregorianDate.format("YYYY-MM-DD"),
                    convertedPersian: `${persianDate.year}/${persianDate.month.index + 1}/${persianDate.day}`,
                    fullDateFinal: convertToEnglishNumerals(pureGregorianDate.format("YYYY-MM-DD")),
                    pureGregorianCalendar: pureGregorianDate.calendar?.name,
                    persianCalendar: persianDate.calendar?.name
                });
            }

            dates.push({
                persian: persianDate,
                gregorian: pureGregorianDate, // Use pure Gregorian
                dayName: getPersianDayName(persianDate.weekDay.index),
                dayNumber: persianDate.day,
                monthName: getPersianMonthName(persianDate.month.index),
                fullDate: convertToEnglishNumerals(pureGregorianDate.format("YYYY-MM-DD")), // Pure Gregorian
                isToday: isToday
            });
        }

        return dates;
    };

    // Helper function to get Persian day names
    const getPersianDayName = (dayIndex) => {
        const days = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنج‌شنبه', 'جمعه'];
        return days[dayIndex];
    };

    // Check if date has available trips
    const hasTripsOnDate = (dateString) => {
        const normalizedDateString = convertToEnglishNumerals(dateString);
        return availableTrips.some(trip =>
            convertToEnglishNumerals(trip.departure_date) === normalizedDateString
        );
    };

    const dates = generateDates();

    // Auto scroll to selected date
    useEffect(() => {
        if (selectedDate && sliderRef.current && dates.length > 0) {
            // CRITICAL FIX: Use normalized dates for finding index
            const normalizedSelectedDate = convertToEnglishNumerals(selectedDate);
            const selectedIndex = dates.findIndex(date =>
                convertToEnglishNumerals(date.fullDate) === normalizedSelectedDate
            );

            console.log("🚀 Auto-scroll debug:", {
                selectedDate: selectedDate,
                normalizedSelectedDate: normalizedSelectedDate,
                selectedIndex: selectedIndex,
                datesLength: dates.length,
                firstDateFullDate: dates[0]?.fullDate
            });

            if (selectedIndex > -1 && selectedIndex > 0) {
                // Only scroll if selected date is not the first item
                const itemWidth = 116; // approximate width of each item + gap
                const containerWidth = sliderRef.current.scrollWidth;
                const visibleWidth = sliderRef.current.clientWidth;
                const scrollPosition = containerWidth - visibleWidth - (selectedIndex * itemWidth);

                sliderRef.current.scrollTo({ left: Math.max(0, scrollPosition), behavior: 'smooth' });
            }
        }
    }, [selectedDate, dates]);

    const scrollLeft = () => {
        if (sliderRef.current) {
            // In RTL, scrolling left means positive scrollLeft
            sliderRef.current.scrollBy({ left: 200, behavior: 'smooth' });
        }
    };

    const scrollRight = () => {
        if (sliderRef.current) {
            // In RTL, scrolling right means negative scrollLeft
            sliderRef.current.scrollBy({ left: -200, behavior: 'smooth' });
        }
    };

    return (
        <div className="relative bg-white rounded-2xl shadow-lg border border-gray-100 p-4 mb-6" dir="rtl">
            <style>{`
                .hide-scrollbar::-webkit-scrollbar {
                    display: none;
                }
            `}</style>
            {loading && (
                <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center rounded-2xl z-10">
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
                        <span className="text-gray-600">در حال جستجو...</span>
                    </div>
                </div>
            )}
            <div className="flex items-center">
                {/* Right Arrow (for RTL) */}
                <button
                    onClick={scrollLeft}
                    className="flex-shrink-0 w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors duration-200 ml-2"
                >
                    <ChevronRight className="w-5 h-5 text-gray-600" />
                </button>

                {/* Date Slider */}
                <div
                    ref={sliderRef}
                    className="flex-1 overflow-x-auto scroll-smooth hide-scrollbar"
                    style={{
                        scrollbarWidth: 'none',
                        msOverflowStyle: 'none',
                        direction: 'rtl'
                    }}
                >
                    <div className="flex gap-3 pb-2">
                        {dates.map((date, index) => {
                            // CRITICAL FIX: Normalize both dates for comparison
                            const normalizedSelectedDate = selectedDate ? convertToEnglishNumerals(selectedDate) : null;
                            const normalizedDateFullDate = convertToEnglishNumerals(date.fullDate);
                            const isSelected = normalizedSelectedDate === normalizedDateFullDate;
                            const hasTrips = hasTripsOnDate(date.fullDate);
                            const isOutOfRange = date.isOutOfRange;

                            // Debug selection matching for first few items
                            if (index < 5) {
                                console.log(`🎯 Selection debug [${index}]:`, {
                                    selectedDate: selectedDate,
                                    normalizedSelectedDate: normalizedSelectedDate,
                                    dateFullDate: date.fullDate,
                                    normalizedDateFullDate: normalizedDateFullDate,
                                    isSelected: isSelected,
                                    persianDisplay: `${date.persian.year}/${date.persian.month.index + 1}/${date.persian.day}`
                                });
                            }

                            return (
                                <div
                                    key={index}
                                    onClick={() => onDateSelect(date.fullDate)}
                                    className={`flex-shrink-0 cursor-pointer rounded-xl p-4 text-center min-w-[100px] transition-all duration-200 ${
                                        isSelected
                                            ? isOutOfRange
                                                ? 'bg-purple-600 text-white shadow-lg transform border-2 border-purple-400'
                                                : 'bg-blue-600 text-white shadow-lg transform'
                                            : hasTrips
                                                ? isOutOfRange
                                                    ? 'bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200'
                                                    : 'bg-gray-50 hover:bg-gray-100 text-gray-800'
                                                : 'bg-gray-50 text-gray-400 cursor-not-allowed opacity-60'
                                    }`}
                                >
                                    <div className="text-sm font-medium mb-1">
                                        {date.dayName}
                                    </div>
                                    <div className="text-2xl font-bold mb-1">
                                        {date.dayNumber}
                                    </div>
                                    <div className="text-sm">
                                        {date.monthName}
                                        {date.isToday && (
                                            <div className="text-xs mt-1 opacity-75">امروز</div>
                                        )}
                                        {date.isOutOfRange && (
                                            <div className="text-xs mt-1 opacity-75">
                                                {isSelected ? "انتخاب شده" : "جستجو شده"}
                                            </div>
                                        )}
                                    </div>
                                    {hasTrips && !isSelected && (
                                        <div className="w-2 h-2 bg-green-500 rounded-full mx-auto mt-2"></div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Left Arrow (for RTL) */}
                <button
                    onClick={scrollRight}
                    className="flex-shrink-0 w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center transition-colors duration-200 mr-2"
                >
                    <ChevronLeft className="w-5 h-5 text-gray-600" />
                </button>
            </div>
        </div>
    );
};

export default function CreateBooking({
    trip,
    initialSeats = [],
    routes = [],
    companies = [],
}) {
    // Progress steps (search step removed)
    const progressSteps = [
        {
            id: "seat",
            label: "انتخاب صندلی",
            description: "صندلی خود را انتخاب کنید",
        },
        {
            id: "passenger",
            label: "اطلاعات مسافر",
            description: "اطلاعات مسافر را تکمیل کنید",
        },
        {
            id: "confirmation",
            label: "تأیید و صدور",
            description: "بررسی و تأیید نهایی اطلاعات",
        },
    ];

    // State management
    const [currentStep, setCurrentStep] = useState(trip ? 1 : 0);
    const [selectedTrip, setSelectedTrip] = useState(trip);
    const [selectedSeats, setSelectedSeats] = useState([]); // Changed to array for multiple seats
    const [seats, setSeats] = useState(initialSeats);
    const [trips, setTrips] = useState([]);
    const [allTrips, setAllTrips] = useState([]); // Store all trips for filtering
    const [selectedFilterDate, setSelectedFilterDate] = useState(null);
    const [loading, setLoading] = useState(false);
    const [dateFilterLoading, setDateFilterLoading] = useState(false); // Separate loading for date filter
    const [dateFilterMessage, setDateFilterMessage] = useState(null); // Message for date filter results
    const [errors, setErrors] = useState({});
    // Hold timer state (removed - no longer needed)
    // const [holdTimer, setHoldTimer] = useState(null);

    // Search form state
    const [searchForm, setSearchForm] = useState({
        origin: "",
        destination: "",
        departure_date: null,
        passengers: 1,
        trip_type: "",
        bus_type: "",
        min_price: 0,
        max_price: 200000,
        amenities: [],
        company: "",
    });

    // Passenger form state
    // Supervisor/Group leader information
    const [supervisorForm, setSupervisorForm] = useState({
        supervisor_name: "",
        supervisor_phone: "",
        supervisor_national_id: "",
        supervisor_gender: "",
        supervisor_birth_date: "", // Optional
        supervisor_email: "", // Optional
        supervisor_address: "", // Optional
        emergency_contact_name: "", // Optional
        emergency_contact_phone: "", // Optional
        booking_type: "regular",
        special_requirements: "", // Optional
        payment_method: "wallet",
        discount_amount: 0,
        tax_amount: 0,
    });

    // Helper function to get Afghan Persian month names
    const getPersianMonthName = (monthIndex) => {
        const months = ['حمل', 'ثور', 'جوزا', 'سرطان', 'اسد', 'سنبله', 'میزان', 'عقرب', 'قوس', 'جدی', 'دلو', 'حوت'];
        // monthIndex starts from 0: 0=حمل, 1=ثور, ..., 7=عقرب
        return months[monthIndex];
    };

    // Extract unique cities from routes for autocomplete
    const originCities = [...new Set(routes.map(route => route.origin))].sort();
    const destinationCities = [...new Set(routes.map(route => route.destination))].sort();

    // Get available destinations based on selected origin
    const getAvailableDestinations = (selectedOrigin) => {
        if (!selectedOrigin) return destinationCities;
        const availableDestinations = routes
            .filter(route => route.origin === selectedOrigin)
            .map(route => route.destination);
        return [...new Set(availableDestinations)].sort();
    };

    useEffect(() => {
        if (selectedTrip) {
            loadSeats();
            setCurrentStep(1);
        }
    }, [selectedTrip]);

    // Debug selectedFilterDate changes (reduced logging)
    useEffect(() => {
        if (selectedFilterDate) {
            console.log("🔍 selectedFilterDate updated:", selectedFilterDate);
        }
    }, [selectedFilterDate]);

    // Timer effect for seat hold
    // Hold timer effect (removed - no longer needed)
    // useEffect(() => {
    //     if (selectedSeat && selectedSeat.hold_expires_at) {
    //         const interval = setInterval(() => {
    //             const now = new Date();
    //             const expiresAt = new Date(selectedSeat.hold_expires_at);
    //             const timeLeft = Math.max(0, Math.floor((expiresAt - now) / 1000));

    //             setHoldTimer(timeLeft);

    //             if (timeLeft <= 0) {
    //                 clearInterval(interval);
    //                 setSelectedSeat(null);
    //                 setCurrentStep(1);
    //                 alert("زمان رزرو صندلی به پایان رسید. لطفاً دوباره انتخاب کنید.");
    //             }
    //         }, 1000);

    //         return () => clearInterval(interval);
    //     }
    // }, [selectedSeat]);

    // Real-time seat status updates
    useEffect(() => {
        if (selectedTrip && currentStep === 1) {
            const interval = setInterval(() => {
                loadSeats();
            }, 5000); // Update every 5 seconds

            return () => clearInterval(interval);
        }
    }, [selectedTrip, currentStep]);

    // Remove automatic loading of default trips - trips should only load after search
    // useEffect(() => {
    //     loadDefaultTrips();
    // }, []);

    // Removed loadDefaultTrips function - no longer needed since we don't load trips by default

    const loadSeats = async () => {
        if (!selectedTrip) return;

        try {
            setLoading(true);
            const response = await fetch(
                `/agency/bookings/trips/${selectedTrip.id}/seats`
            );
            const data = await response.json();
            if (data.success) {
                setSeats(data.data);
                // Log trip info for debugging
                if (data.trip_info) {
                    console.log("Trip info:", data.trip_info);
                }
            } else {
                console.error("Error loading seats:", data.message);
                setSeats([]);
            }
        } catch (error) {
            console.error("Error loading seats:", error);
            setSeats([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const csrfToken = document
                .querySelector('meta[name="csrf-token"]')
                ?.getAttribute("content");

            // Convert Persian date to Gregorian date for the API
            let gregorianDate = "";
            if (searchForm.departure_date) {
                try {
                    // Use the Persian date object directly from DatePicker
                    const persianDate = searchForm.departure_date;

                    console.log("🔍 Original Persian date debug:", {
                        formatted: persianDate.format("YYYY/MM/DD"),
                        year: persianDate.year,
                        month: persianDate.month.index,
                        day: persianDate.day,
                        calendar: persianDate.calendar?.name,
                        locale: persianDate.locale?.name,
                        manualFormat: `${persianDate.year}/${persianDate.month.index + 1}/${persianDate.day}`
                    });

                    // Convert Persian date to Gregorian
                    const gregorianDateObj = persianDate.convert(gregorian);
                    gregorianDate = gregorianDateObj.format("YYYY-MM-DD");

                    // Convert Persian numerals to English numerals
                    gregorianDate = convertToEnglishNumerals(gregorianDate);

                    // Create manual Persian format to avoid formatting issues
                    const manualPersianFormat = `${persianDate.year}/${String(persianDate.month.index + 1).padStart(2, '0')}/${String(persianDate.day).padStart(2, '0')}`;

                    console.log("✅ Final conversion:", {
                        persianInput: manualPersianFormat,
                        gregorianOutput: gregorianDate,
                        persianYear: persianDate.year,
                        gregorianYear: gregorianDateObj.year,
                        persianMonth: persianDate.month.index + 1,
                        gregorianMonth: gregorianDateObj.month.index + 1,
                        formatTest: persianDate.format("YYYY/MM/DD"),
                        manualTest: manualPersianFormat
                    });

                    // Validate the converted date
                    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
                    if (!dateRegex.test(gregorianDate)) {
                        throw new Error("Invalid date format after conversion");
                    }
                } catch (error) {
                    console.error("Date conversion error:", error);
                    // Fallback: try to use the date as is if it's already in the right format
                    try {
                        gregorianDate =
                            searchForm.departure_date.format("YYYY-MM-DD");
                        // Convert Persian numerals to English numerals
                        gregorianDate = convertToEnglishNumerals(gregorianDate);
                        console.log("Fallback date:", gregorianDate);
                    } catch (fallbackError) {
                        console.error(
                            "Fallback date formatting error:",
                            fallbackError
                        );
                        // Last resort: use today's date
                        gregorianDate = new Date().toISOString().split("T")[0];
                        console.log("Using today as fallback:", gregorianDate);
                    }
                }
            }

            const formattedSearchForm = {
                ...searchForm,
                departure_date: gregorianDate,
            };

            console.log("Sending to backend:", formattedSearchForm);

            // Validate that we have a proper date
            if (!gregorianDate || gregorianDate === "") {
                alert("لطفاً تاریخ حرکت را انتخاب کنید");
                setLoading(false);
                return;
            }

            const response = await fetch("/agency/bookings/search-trips", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "X-CSRF-TOKEN": csrfToken || "",
                },
                body: JSON.stringify(formattedSearchForm),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            if (data.success) {
                setTrips(data.data);
                setAllTrips(data.data); // Store all trips for filtering

                // Set the selected date from search form for display (without filtering)
                if (searchForm.departure_date) {
                    try {
                        // We already have the Gregorian date that was sent to backend
                        const formattedDate = convertToEnglishNumerals(gregorianDate);

                        const persianDateObj = searchForm.departure_date;
                        const manualPersianDisplay = `${persianDateObj.year}/${persianDateObj.month.index + 1}/${persianDateObj.day}`;

                        console.log("📅 Setting slider with Gregorian date:", formattedDate);
                        console.log("📅 Original Persian from DatePicker:", manualPersianDisplay);
                        // Define getPersianMonthName inline since it's causing scope issues
                        const getMonthName = (monthIndex) => {
                            const months = ['حمل', 'ثور', 'جوزا', 'سرطان', 'اسد', 'سنبله', 'میزان', 'عقرب', 'قوس', 'جدی', 'دلو', 'حوت'];
                            return months[monthIndex];
                        };

                        console.log("📅 Format vs Manual:", {
                            formatted: persianDateObj.format("YYYY/MM/DD"),
                            manual: manualPersianDisplay,
                            monthIndex: persianDateObj.month.index,
                            monthName: getMonthName(persianDateObj.month.index)
                        });

                        setSelectedFilterDate(formattedDate);
                    } catch (error) {
                        console.error("Error setting slider date:", error);
                        setSelectedFilterDate(null);
                    }
                } else {
                    setSelectedFilterDate(null);
                }
            } else {
                console.error("API returned error:", data);
                // Show specific error message to user
                if (data.errors) {
                    console.error("Validation errors:", data.errors);
                    alert("خطا در اعتبارسنجی: " + JSON.stringify(data.errors));
                } else if (data.message) {
                    alert("خطا: " + data.message);
                }
            }
        } catch (error) {
            console.error("Error searching trips:", error);
            alert("خطا در جستجوی سفرها. لطفاً دوباره تلاش کنید.");
        } finally {
            setLoading(false);
        }
    };

    const handleTripSelect = (trip) => {
        setSelectedTrip(trip);
        setCurrentStep(1);
    };

    // Release seat hold function (removed - no longer needed)
    // const releaseSeatHold = async () => {
    //     if (selectedSeat && selectedSeat.hold_token) {
    //         try {
    //             await fetch("/agency/bookings/release-seat", {
    //                 method: "POST",
    //                 headers: {
    //                     "Content-Type": "application/json",
    //                     "X-CSRF-TOKEN": document
    //                         .querySelector('meta[name="csrf-token"]')
    //                         .getAttribute("content"),
    //                 },
    //                 body: JSON.stringify({
    //                     seat_id: selectedSeat.id,
    //                     hold_token: selectedSeat.hold_token,
    //                 }),
    //             });
    //         } catch (error) {
    //             console.error("Error releasing seat:", error);
    //         }
    //     }
    // };

    const handleSeatSelect = (seat) => {
        if (seat.status === "free" || seat.status === "available") {
            setSelectedSeats(prevSeats => {
                const isSelected = prevSeats.find(s => s.id === seat.id);
                if (isSelected) {
                    // Remove seat if already selected
                    return prevSeats.filter(s => s.id !== seat.id);
                } else {
                    // Add seat to selection
                    return [...prevSeats, seat];
                }
            });
            // Note: No automatic step transition - user must click "Next" button
        } else {
            alert("این صندلی در دسترس نیست. لطفاً صندلی دیگری انتخاب کنید.");
        }
    };

    const handleSupervisorFormSubmit = (e) => {
        e.preventDefault();
        // Validate required fields
        if (!supervisorForm.supervisor_name || !supervisorForm.supervisor_phone ||
            !supervisorForm.supervisor_national_id || !supervisorForm.supervisor_gender) {
            alert("لطفاً تمام فیلدهای اجباری را تکمیل کنید");
            return;
        }

        // Check if at least one seat is selected
        if (selectedSeats.length === 0) {
            alert("لطفاً حداقل یک صندلی انتخاب کنید");
            setCurrentStep(1);
            return;
        }

        // Move to confirmation step
        setCurrentStep(3);
    };

    const handleFinalBookingSubmit = async () => {
        setLoading(true);
        setErrors({});

        try {
            // Convert Persian birth date to Gregorian if provided
            let gregorianBirthDate = "";
            if (supervisorForm.supervisor_birth_date) {
                try {
                    const persianDate = supervisorForm.supervisor_birth_date;
                    const gregorianDateObj = persianDate.convert(gregorian);
                    gregorianBirthDate = gregorianDateObj.format("YYYY-MM-DD");
                } catch (error) {
                    console.warn("Birth date conversion error:", error);
                    gregorianBirthDate = "";
                }
            }

            // Generate a group booking ID for multiple seats
            const groupBookingId = selectedSeats.length > 1 ?
                `GRP-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}` :
                null;

            // Create SINGLE booking request with multiple seats (FIXED BUG)
            const requestData = {
                passenger_name: supervisorForm.supervisor_name,
                passenger_phone: supervisorForm.supervisor_phone,
                passenger_national_id: supervisorForm.supervisor_national_id,
                passenger_gender: supervisorForm.supervisor_gender,
                passenger_birth_date: gregorianBirthDate,
                passenger_email: supervisorForm.supervisor_email,
                passenger_address: supervisorForm.supervisor_address,
                emergency_contact_name: supervisorForm.emergency_contact_name,
                emergency_contact_phone: supervisorForm.emergency_contact_phone,
                booking_type: selectedSeats.length > 1 ? 'group' : supervisorForm.booking_type,
                special_requirements: supervisorForm.special_requirements,
                payment_method: supervisorForm.payment_method,
                discount_amount: supervisorForm.discount_amount,
                tax_amount: supervisorForm.tax_amount,
                trip_id: selectedTrip.id,
                // Send ALL selected seats in a single request
                selected_seats: selectedSeats.map(seat => ({
                    seat_id: seat.id,
                    seat_number: seat.seat_number
                })),
                group_booking_id: groupBookingId,
                group_size: selectedSeats.length,
            };

            console.log(`Creating booking for ${selectedSeats.length} seats...`);

            // Send SINGLE request instead of multiple requests
            const response = await fetch("/agency/bookings/batch", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-TOKEN": document
                        .querySelector('meta[name="csrf-token"]')
                        .getAttribute("content"),
                },
                body: JSON.stringify(requestData),
            });

            if (!response.ok) {
                const responseText = await response.text();
                throw new Error(`HTTP ${response.status}: ${responseText}`);
            }

            const contentType = response.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) {
                const responseText = await response.text();
                throw new Error("Server returned non-JSON response: " + responseText.substring(0, 200));
            }

            const result = await response.json();

            if (!result.success) {
                console.error("Booking failed:", result);
                throw new Error(result.message || 'خطا در ایجاد بلیت');
            }

            console.log("Booking created successfully:", result);

            // Redirect to the booking details page
            if (result.data.booking_id) {
                router.get(`/agency/bookings/${result.data.booking_id}`);
            } else {
                // For group bookings, redirect to bookings list with success message
                router.get('/agency/bookings', {}, {
                    onSuccess: () => {
                        // Success message will be handled by the next page
                    }
                });
            }
        } catch (error) {
            console.error("Error creating bookings:", error);
            setErrors({
                general: `خطا در ایجاد بلیت: ${error.message}`,
            });
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (amount) => {
        return formatCurrencyUtil(amount);
    };

    // Helper function to ensure English numerals
    const formatNumber = (number) => {
        if (number === null || number === undefined) return "0";
        return new Intl.NumberFormat("en-US").format(number);
    };

    const formatTime = (time) => {
        if (!time) return "نامشخص";

        try {
            // Backend now sends time in HH:MM format
            if (typeof time === "string" && time.includes(":")) {
                // Create a date object with the time
                const date = new Date(`2000-01-01T${time}`);

                // Check if the date is valid
                if (isNaN(date.getTime())) {
                    console.warn("Invalid time format:", time);
                    return time; // Return original if can't parse
                }

                // Format with English numerals
                const formatted = date.toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                });

                return formatted;
            }

            return time; // Return original if not in expected format
        } catch (error) {
            console.error(
                "Error formatting time:",
                error,
                "Original time:",
                time
            );
            return time; // Return original if error
        }
    };

    const formatDate = (date) => {
        return formatDateUtil(date);
    };

    const getOccupancyColor = (percentage) => {
        if (percentage < 50) return "text-green-600 bg-green-50";
        if (percentage < 80) return "text-yellow-600 bg-yellow-50";
        return "text-red-600 bg-red-50";
    };

    const toggleAmenity = (amenity) => {
        setSearchForm((prev) => ({
            ...prev,
            amenities: prev.amenities.includes(amenity)
                ? prev.amenities.filter((a) => a !== amenity)
                : [...prev.amenities, amenity],
        }));
    };

    // Fetch new trips by selected date from backend
    const handleDateFilter = async (selectedDate) => {
        setSelectedFilterDate(selectedDate);

        if (!selectedDate) {
            setTrips(allTrips); // Show all trips if no date selected
            return;
        }

        // Convert Gregorian selectedDate back to Persian DateObject for search
        try {
            setDateFilterLoading(true); // Use separate loading state
            setDateFilterMessage(null); // Clear previous messages

            const gregorianDateObj = new DateObject(selectedDate, { calendar: gregorian });
            const persianDateObj = gregorianDateObj.convert(persian, afghanPersianLocale);

            // Update searchForm with new date temporarily for search
            const updatedSearchForm = {
                ...searchForm,
                departure_date: persianDateObj
            };

            console.log("🔄 Date filter - fetching new trips for:", {
                selectedDate: selectedDate,
                persianDate: `${persianDateObj.year}/${persianDateObj.month.index + 1}/${persianDateObj.day}`,
                origin: searchForm.origin,
                destination: searchForm.destination
            });

            // Use same search logic as handleSearch but without UI state changes
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute("content");

            // Convert Persian date to Gregorian for API
            const gregorianDate = convertToEnglishNumerals(gregorianDateObj.format("YYYY-MM-DD"));

            const formattedSearchForm = {
                origin: searchForm.origin,
                destination: searchForm.destination,
                departure_date: gregorianDate,
                passengers: searchForm.passengers || 1
            };

            const response = await fetch("/agency/bookings/search-trips", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    "X-CSRF-TOKEN": csrfToken || "",
                },
                body: JSON.stringify(formattedSearchForm),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            if (data.success && data.data && data.data.length > 0) {
                // Only update trips if we have successful data
                setTrips(data.data);
                setAllTrips(data.data);
                setDateFilterMessage(null); // Clear message on success

                // Update the searchForm.departure_date for consistency
                setSearchForm(updatedSearchForm);

                console.log("✅ Date filter success - new trips loaded:", data.data.length);
            } else {
                // Don't clear trips, just show message that no trips found for this date
                const persianDateString = `${persianDateObj.day} ${getPersianMonthName(persianDateObj.month.index)} ${persianDateObj.year}`;
                setDateFilterMessage(`برای تاریخ ${persianDateString} سفری یافت نشد. سفرهای قبلی نمایش داده می‌شود.`);
                console.log("🔍 No trips found for selected date, keeping current view");
            }
        } catch (error) {
            console.error("Error in date filter:", error);
            // Don't clear trips on error, keep current state
            setDateFilterMessage("خطا در جستجو. سفرهای قبلی نمایش داده می‌شود.");
            console.log("🚨 Date filter error, keeping current trips");
        } finally {
            setDateFilterLoading(false);
        }
    };


    // Check if all required fields are filled
    const isSearchFormValid = () => {
        return (
            searchForm.origin &&
            searchForm.destination &&
            searchForm.departure_date
        );
    };

    // Get missing required fields
    const getMissingFields = () => {
        const missing = [];
        if (!searchForm.origin) missing.push("مبدا");
        if (!searchForm.destination) missing.push("مقصد");
        if (!searchForm.departure_date) missing.push("تاریخ حرکت");
        return missing;
    };
    console.log(trips);

    // Render trip search step
    const renderTripSearch = () => (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header Filer Controls and Slider date picker Section */}
                {trips.length > 0 && (
                    <div>
                        <SliderDatePicker
                            selectedDate={selectedFilterDate}
                            onDateSelect={handleDateFilter}
                            availableTrips={allTrips}
                            loading={dateFilterLoading}
                            getPersianMonthName={getPersianMonthName}
                        />
                        {dateFilterMessage && (
                            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
                                <div className="flex items-center">
                                    <div className="flex-shrink-0">
                                        <svg className="h-5 w-5 text-yellow-400" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                        </svg>
                                    </div>
                                    <div className="mr-3">
                                        <p className="text-sm text-yellow-800">{dateFilterMessage}</p>
                                    </div>
                                    <div className="mr-auto pl-3">
                                        <button
                                            onClick={() => setDateFilterMessage(null)}
                                            className="inline-flex rounded-md bg-yellow-50 p-1.5 text-yellow-500 hover:bg-yellow-100"
                                        >
                                            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
                {/* Header */}
                {trips.length === 0 && (
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-sky-400 to-sky-600 rounded-full mb-4">
                            <Bus className="w-8 h-8 text-white" />
                        </div>
                        <h1 className="text-4xl font-bold text-gray-900 mb-2">
                            جستجوی سفر
                        </h1>
                    </div>
                ) }

                {/* Search Form - Hide when results are shown */}
                {trips.length === 0 && (
                    <Card className="mb-8 shadow border bg-white/80 backdrop-blur-sm">
                        <CardHeader className="bg-gradient-to-r from-sky-400 to-sky-600  rounded-t-lg">
                            <CardTitle className="flex items-center text-xl text-white">
                                <Filter className="w-6 h-6 ml-3 text-white" />
                                جستجوی بر اساس
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-8">
                            <form onSubmit={handleSearch} className="space-y-8">
                                {/* Basic Search */}
                                <div className="flex flex-col gap-6 max-w-sm mx-auto">
                                    <div id="AutocompleteInputParent-1" className="flex relative items-center p-2 px-4 bg-gray-50 hover:bg-gray-100 rounded-xl cursor-pointer">
                                        <Label
                                            htmlFor="origin"
                                            className="text-sm font-semibold text-gray-700 flex items-center cursor-pointer"
                                        >
                                            <MapPin className="w-10 h-10 ml-2 text-blue-500" />
                                        </Label>
                                        <AutocompleteInput
                                            value={searchForm.origin}
                                            onChange={(value) => {
                                                setSearchForm({
                                                    ...searchForm,
                                                    origin: value,
                                                    destination: "", // Reset destination when origin changes
                                                });
                                            }}
                                            options={originCities}
                                            placeholder="مبدا شروع سفر"
                                            className="h-16 w-full bg-transparent text-right"
                                            parentContainerId="AutocompleteInputParent-1"
                                        />
                                        <LucideArrowDownNarrowWide className="w-10 h-10 ml-2 text-blue-500" />
                                    </div>

                                    <div id="AutocompleteInputParent-2" className="flex relative items-center p-2 px-4 bg-gray-50 hover:bg-gray-100 rounded-xl cursor-pointer">
                                        <Label
                                            htmlFor="destination"
                                            className="text-sm font-semibold text-gray-700 flex items-center cursor-pointer"
                                        >
                                            <MapPin className="w-10 h-10 ml-2 text-green-500" />
                                        </Label>
                                        <AutocompleteInput
                                            value={searchForm.destination}
                                            onChange={(value) =>
                                                setSearchForm({
                                                    ...searchForm,
                                                    destination: value,
                                                })
                                            }
                                            options={getAvailableDestinations(searchForm.origin)}
                                            placeholder={"مقصد پایان سفر"}
                                            className="h-16 w-full bg-transparent text-right"
                                            parentContainerId="AutocompleteInputParent-2"
                                        />
                                        <LucideArrowDownNarrowWide className="w-10 h-10 ml-2 text-green-500" />
                                    </div>

                                    <DatePickerContainer
                                        searchForm={searchForm}
                                        setSearchForm={setSearchForm}
                                        afghanPersianLocale={afghanPersianLocale}
                                    />
                                </div>

                                {/* Search Button */}
                                <div className="flex justify-center py-6">
                                    <Button
                                        type="submit"
                                        disabled={loading || !isSearchFormValid()}
                                        className={`px-12 py-4 font-semibold rounded-xl shadow-lg transition-all duration-300 transform hover:scale-105 ${
                                            isSearchFormValid() && !loading
                                                ? "bg-gradient-to-r from-sky-400 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white hover:shadow-xl"
                                                : "bg-gray-300 text-gray-500 cursor-not-allowed"
                                        }`}
                                    >
                                        {loading ? (
                                            <div className="flex items-center">
                                                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent ml-3"></div>
                                                در حال جستجو...
                                            </div>
                                        ) : (
                                            <div className="flex items-center">
                                                <Search className="w-5 h-5 ml-3" />
                                                جستجوی سفرها
                                            </div>
                                        )}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {/* Search Results */}
                {loading && trips.length === 0 && (
                    <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
                        <CardContent className="p-8 text-center">
                            <div className="flex items-center justify-center space-x-3">
                                <div className="animate-spin rounded-full h-6 w-6 border-2 border-gray-600 border-t-transparent"></div>
                                <span className="text-gray-600 font-medium">
                                    در حال بارگذاری سفرها...
                                </span>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {trips.length > 0 && (
                    <Card className="shadow border bg-white/80 backdrop-blur-sm">
                        <CardHeader className="bg-gradient-to-r from-sky-400 to-sky-600 text-white rounded-t-lg">
                            <div className="flex justify-between items-center">
                                <CardTitle className="flex items-center text-xl text-white">
                                    <Bus className="w-6 h-6 ml-3" />
                                    سفرهای موجود ({formatNumber(trips.length)})
                                </CardTitle>
                                <Button
                                    onClick={() => {
                                        setTrips([]);
                                        setAllTrips([]);
                                        setSelectedFilterDate(null);
                                        setLoading(false);
                                        setErrors({});
                                        setSearchForm({
                                            origin: "",
                                            destination: "",
                                            departure_date: null,
                                            passengers: 1,
                                        });
                                    }}
                                    className="bg-sky-500 hover:bg-sky-400 text-white text-sm px-4 py-2 rounded-lg transition-colors duration-200 flex items-center"
                                >
                                    <Search className="w-4 h-4 ml-2" />
                                    جستجوی جدید
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="p-8">
                            <div className="space-y-6">
                                {trips.map((trip) => (
                                    <div
                                        key={trip.id}
                                        className="border-2 border-gray-100 rounded-2xl p-6 hover:shadow-lg transition-all duration-300 bg-white"
                                    >
                                        <div className="flex justify-between items-start">
                                            <div className="flex-1">
                                                <div className="flex items-center space-x-4 mb-4">
                                                    <div className="flex items-center space-x-2 space-x-reverse">
                                                        <MapPin className="w-5 h-5 text-blue-500" />
                                                        <span className="font-semibold text-lg">
                                                            {trip.route?.origin}{" "}
                                                            -{" "}
                                                            {
                                                                trip.route
                                                                    ?.destination
                                                            }
                                                        </span>
                                                    </div>
                                                    <ArrowLeft className="w-4 h-4 text-gray-400" />
                                                    <div className="flex items-center space-x-2 space-x-reverse">
                                                        <Clock className="w-5 h-5 text-green-500" />
                                                        <span className="font-medium">
                                                            {formatTime(
                                                                trip.departure_time
                                                            )}
                                                        </span>
                                                    </div>
                                                </div>

                                                {/* Departure Date - Prominently Displayed */}
                                                <div className="flex items-center space-x-2 space-x-reverse mb-4">
                                                    <Calendar className="w-5 h-5 text-purple-500" />
                                                    <span className="text-sm text-gray-600">
                                                        تاریخ حرکت:
                                                    </span>
                                                    <span className="font-semibold text-lg text-purple-600">
                                                        {formatDate(
                                                            trip.departure_date
                                                        )}
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-1 gap-4 mb-4">
                                                    <div className="flex items-center space-x-2 space-x-reverse">
                                                        <Bus className="w-4 h-4 text-gray-500" />
                                                        <span className="text-sm text-gray-600">
                                                            شرکت:
                                                        </span>
                                                        <span className="font-medium">
                                                            {trip.company?.name}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center space-x-2 space-x-reverse">
                                                        <Star className="w-4 h-4 text-yellow-500" />
                                                        <span className="text-sm text-gray-600">
                                                            نوع:
                                                        </span>
                                                        <span className="font-medium">
                                                            {trip.bus_type}
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center space-x-4">
                                                    <div className="flex items-center space-x-2 space-x-reverse">
                                                        <Users className="w-4 h-4 text-gray-500" />
                                                        <span className="text-sm">
                                                            {formatNumber(
                                                                trip.available_seats
                                                            )}{" "}
                                                            صندلی خالی از{" "}
                                                            {formatNumber(
                                                                trip.total_seats
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div
                                                        className={`text-sm font-medium px-3 py-1 rounded-full ${getOccupancyColor(
                                                            trip.occupancy_percentage
                                                        )}`}
                                                    >
                                                        {formatNumber(
                                                            trip.occupancy_percentage.toFixed(
                                                                1
                                                            )
                                                        )}
                                                        % اشغال
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="text-right ml-6">
                                                <div className="text-3xl font-bold text-gray-900 mb-2">
                                                    {formatCurrency(
                                                        trip.base_price
                                                    )}
                                                </div>
                                                <Button
                                                    onClick={() =>
                                                        handleTripSelect(trip)
                                                    }
                                                    className="w-full bg-gradient-to-r from-sky-400 to-sky-600 hover:from-sky-600 hover:to-sky-700 text-white font-semibold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                                                >
                                                    انتخاب سفر
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                )}

                {trips.length === 0 && !loading && (
                    <Card className="shadow border bg-white/80 backdrop-blur-sm">
                        <CardContent className="text-center py-16">
                            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Search className="w-10 h-10 text-blue-500" />
                            </div>
                            <h3 className="text-2xl font-semibold text-gray-900 mb-3">
                                هیچ سفری در لیست نیست
                            </h3>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );

    // Render seat selection step
    const renderSeatSelection = () => (
        <div className="space-y-6">
            {/* Trip Information */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center space-x-reverse space-x-2">
                        <Bus className="w-5 h-5 mr-2" />
                        <span>جزئیات سفر </span>
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center space-x-2 space-x-reverse">
                        <MapPin className="w-4 h-4 text-gray-500" />
                        <span className="font-medium space-x-reverse space-x-2">
                            {selectedTrip.route?.origin} -{" "}
                            {selectedTrip.route?.destination}
                        </span>
                    </div>

                    <div className="flex items-center space-x-2 space-x-reverse">
                        <Calendar className="w-4 h-4 text-gray-500" />
                        <span>{formatDate(selectedTrip.departure_date)}</span>
                    </div>

                    <div className="flex items-center space-x-2 space-x-reverse">
                        <Clock className="w-4 h-4 text-gray-500" />
                        <span>
                            {formatTime(selectedTrip.departure_time)} -{" "}
                            {formatTime(selectedTrip.arrival_time)}
                        </span>
                    </div>

                    <div className="flex items-center space-x-2 space-x-reverse">
                        <Bus className="w-4 h-4 text-gray-500" />
                        <span>
                            {selectedTrip.company?.name} -{" "}
                            {selectedTrip.bus_type}
                        </span>
                    </div>

                    <div className="pt-4 border-t">
                        <div className="flex items-center space-x-reverse space-x-2">
                            <span className="text-sm text-gray-600">
                                قیمت پایه:
                            </span>
                            <span className="font-medium">
                                {formatCurrency(selectedTrip.base_price)}
                            </span>
                        </div>
                        {selectedSeats.length > 0 && (
                            <div className="space-y-2">
                                <div className="flex items-center space-x-reverse space-x-2">
                                    <span className="text-sm text-gray-600">
                                        صندلی‌های انتخاب شده:
                                    </span>
                                    <span className="font-medium">
                                        {selectedSeats.length} عدد
                                    </span>
                                </div>
                                <div className="flex flex-wrap gap-1">
                                    {selectedSeats.map((seat) => (
                                        <span key={seat.id} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                                            {seat.seat_number}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                        <div className="flex items-center font-bold text-lg space-x-reverse space-x-2">
                            <span>مجموع:</span>
                            <span>
                                {formatCurrency(
                                    selectedSeats.length > 0
                                        ? selectedSeats.reduce((total, seat) => {
                                            const seatPrice = seat.price || selectedTrip?.base_price || 0;
                                            return total + seatPrice;
                                        }, 0)
                                        : selectedTrip.base_price
                                )}
                            </span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Seat Selection */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center space-x-reverse space-x-2">
                        <Square className="w-5 h-5 mr-2" />
                        <span>انتخاب صندلی </span>
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {seats.length > 0 ? (
                        <div className="space-y-6">
                            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 shadow-lg border-2 border-blue-100">
                                <div className="text-center mb-6">
                                    <h3 className="text-xl font-bold text-gray-800 mb-2">
                                        انتخاب صندلی
                                    </h3>
                                    <p className="text-gray-600">
                                        صندلی مورد نظر خود را انتخاب کنید
                                    </p>

                                    {/* Seat count info */}
                                    <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                                        <div className="flex items-center justify-center space-x-4 space-x-reverse">
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <Square className="w-4 h-4 text-blue-600" />
                                                <span className="text-sm text-blue-800">
                                                    کل صندلی‌ها: {seats.length}
                                                </span>
                                            </div>
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <Users className="w-4 h-4 text-green-600" />
                                                <span className="text-sm text-green-800">
                                                    آزاد:{" "}
                                                    {
                                                        seats.filter(
                                                            (seat) =>
                                                                seat.status ===
                                                                "free"
                                                        ).length
                                                    }
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {selectedSeats.length > 0 && (
                                        <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                                            <div className="space-y-3">
                                            <div className="flex items-center justify-center space-x-2 space-x-reverse">
                                                    <CheckCircle className="w-5 h-5 text-blue-600" />
                                                    <span className="text-sm font-semibold text-blue-800">
                                                        صندلی‌های انتخاب شده ({selectedSeats.length})
                                                </span>
                                                </div>
                                                <div className="flex flex-wrap justify-center gap-2">
                                                    {selectedSeats.map((seat) => (
                                                        <span key={seat.id} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-sm">
                                                            {seat.seat_number}
                                                        </span>
                                                    ))}
                                                </div>
                                                <div className="text-center">
                                                    <span className="text-lg font-bold text-green-700">
                                                        مبلغ کل: {formatCurrency(
                                                            selectedSeats.reduce((total, seat) => {
                                                                const seatPrice = seat.price || selectedTrip?.base_price || 0;
                                                                return total + seatPrice;
                                                            }, 0)
                                                        )} افغانی
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <SeatMap
                                    seatList={seats}
                                    onSelectSeat={handleSeatSelect}
                                    selectedSeats={selectedSeats}
                                    className="min-h-[200px]"
                                />

                                <div className="mt-6 flex justify-center space-x-6 space-x-reverse">
                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        <div className="w-4 h-4 bg-green-100 border-2 border-green-300 rounded"></div>
                                        <span className="text-sm text-gray-600">
                                            آزاد
                                        </span>
                                    </div>
                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        <div className="w-4 h-4 bg-yellow-100 border-2 border-yellow-300 rounded"></div>
                                        <span className="text-sm text-gray-600">
                                            رزرو شده
                                        </span>
                                    </div>
                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        <div className="w-4 h-4 bg-red-100 border-2 border-red-300 rounded"></div>
                                        <span className="text-sm text-gray-600">
                                            اشغال شده
                                        </span>
                                    </div>
                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        <div className="w-4 h-4 bg-gray-100 border-2 border-gray-300 rounded"></div>
                                        <span className="text-sm text-gray-600">
                                            مسدود شده
                                        </span>
                                    </div>
                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        <div className="w-4 h-4 bg-purple-100 border-2 border-purple-300 rounded"></div>
                                        <span className="text-sm text-gray-600">
                                            وی آی پی
                                        </span>
                                    </div>
                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        <div className="w-4 h-4 bg-blue-500 rounded"></div>
                                        <span className="text-sm text-gray-600">
                                            انتخاب شده
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Next Button */}
                            <div className="flex justify-center mt-6">
                                <button
                                    type="button"
                                    onClick={() => setCurrentStep(2)}
                                    disabled={selectedSeats.length === 0}
                                    className={`px-10 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse ${
                                        selectedSeats.length === 0
                                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                            : 'bg-gradient-to-r from-sky-500 to-sky-600 text-white hover:from-sky-600 hover:to-sky-700 hover:scale-105 shadow-lg'
                                    }`}
                                >
                                    <span>ادامه ({selectedSeats.length} مسافر)</span>
                                    <span className="text-xl">←</span>
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-8">
                            <Square className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                            <p className="text-gray-500">
                                در حال بارگذاری صندلی‌ها...
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );

    // Render passenger form step
    const renderConfirmationStep = () => {
        const formatPersianDate = (date) => {
            if (!date) return "نامشخص";
            try {
                if (typeof date === "string") return date;
                return date.format
                    ? date.format("YYYY/MM/DD")
                    : date.toString();
            } catch (error) {
                return "نامشخص";
            }
        };

        // Calculate total price for all selected seats
        const totalBasePrice = selectedSeats.reduce((total, seat) => {
            const seatPrice = seat.price || selectedTrip?.base_price || 0;
            return total + seatPrice;
        }, 0);
        const discountAmount = supervisorForm.discount_amount || 0;
        const taxAmount = supervisorForm.tax_amount || 0;
        const finalAmount = totalBasePrice - discountAmount + taxAmount;

        return (
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
                <div className="bg-gradient-to-r from-purple-600 to-blue-600 px-8 py-6">
                    <h3 className="text-xl font-bold text-white flex items-center">
                        <FaCheck className="ml-3" />
                        تأیید و صدور
                    </h3>
                    <p className="text-purple-100 mt-2">
                        لطفاً اطلاعات زیر را بررسی کرده و در صورت صحیح بودن
                        تأیید نمایید
                    </p>
                </div>

                <div className="p-8 space-y-8">
                    {/* Trip Information */}
                    <div className="bg-blue-50 rounded-xl p-6">
                        <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                            <FaCog className="ml-2" />
                            اطلاعات سفر
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <span className="font-semibold text-gray-600">
                                    مبدأ:
                                </span>
                                <span className="mr-2">
                                    {selectedTrip?.route?.origin || "نامشخص"}
                                </span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">
                                    مقصد:
                                </span>
                                <span className="mr-2">
                                    {selectedTrip?.route?.destination ||
                                        "نامشخص"}
                                </span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">
                                    تاریخ حرکت:
                                </span>
                                <span className="mr-2">
                                    {formatDate(selectedTrip?.departure_date) ||
                                        "نامشخص"}
                                </span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">
                                    ساعت حرکت:
                                </span>
                                <span className="mr-2">
                                    {selectedTrip?.departure_time || "نامشخص"}
                                </span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">
                                    صندلی‌های انتخاب شده:
                                </span>
                                <div className="mr-2 mt-1">
                                    {selectedSeats.length > 0 ? (
                                        <div className="flex flex-wrap gap-1">
                                            {selectedSeats.map((seat) => (
                                                <span key={seat.id} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-sm">
                                                    {seat.seat_number}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        "نامشخص"
                                    )}
                                </div>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">
                                    تعداد مسافرین:
                                </span>
                                <span className="mr-2">{selectedSeats.length} نفر</span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">
                                    شرکت:
                                </span>
                                <span className="mr-2">
                                    {selectedTrip?.company?.name || "نامشخص"}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Supervisor Information */}
                    <div className="bg-green-50 rounded-xl p-6">
                        <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                            <FaUser className="ml-2" />
                            اطلاعات سرپرست گروه
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <span className="font-semibold text-gray-600">
                                    نام سرپرست:
                                </span>
                                <span className="mr-2">
                                    {supervisorForm.supervisor_name || "نامشخص"}
                                </span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">
                                    شماره تماس:
                                </span>
                                <span className="mr-2">
                                    {supervisorForm.supervisor_phone || "نامشخص"}
                                </span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">
                                    تذکره:
                                </span>
                                <span className="mr-2">
                                    {supervisorForm.supervisor_national_id ||
                                        "نامشخص"}
                                </span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">
                                    جنسیت:
                                </span>
                                <span className="mr-2">
                                     {supervisorForm.supervisor_gender === "male"
                                         ? "مرد"
                                         : supervisorForm.supervisor_gender ===
                                           "female"
                                         ? "زن"
                                         : supervisorForm.supervisor_gender ===
                                           "other"
                                         ? "سایر"
                                         : "نامشخص"}
                                </span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">
                                    تاریخ تولد:
                                </span>
                                <span className="mr-2">
                                    {formatPersianDate(
                                        supervisorForm.supervisor_birth_date
                                    )}
                                </span>
                            </div>
                            <div>
                                <span className="font-semibold text-gray-600">
                                    ایمیل:
                                </span>
                                <span className="mr-2">
                                    {supervisorForm.supervisor_email || "نامشخص"}
                                </span>
                            </div>
                        </div>
                        {supervisorForm.supervisor_address && (
                            <div className="mt-4">
                                <span className="font-semibold text-gray-600">
                                    آدرس:
                                </span>
                                <p className="mr-2 mt-1">
                                    {supervisorForm.supervisor_address}
                                </p>
                            </div>
                        )}
                         {(supervisorForm.emergency_contact_name ||
                             supervisorForm.emergency_contact_phone) && (
                            <div className="mt-4 pt-4 border-t border-gray-200">
                                <h5 className="font-semibold text-gray-600 mb-2">
                                    مخاطب اضطراری:
                                </h5>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {supervisorForm.emergency_contact_name && (
                                        <div>
                                            <span className="font-semibold text-gray-600">
                                                نام:
                                            </span>
                                            <span className="mr-2">
                                                {
                                                    supervisorForm.emergency_contact_name
                                                }
                                            </span>
                                        </div>
                                    )}
                                    {supervisorForm.emergency_contact_phone && (
                                        <div>
                                            <span className="font-semibold text-gray-600">
                                                شماره تماس:
                                            </span>
                                            <span className="mr-2">
                                                {
                                                    supervisorForm.emergency_contact_phone
                                                }
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Payment Information */}
                    <div className="bg-yellow-50 rounded-xl p-6">
                        <h4 className="text-lg font-bold text-gray-800 mb-4">
                            اطلاعات پرداخت
                        </h4>
                        <div className="space-y-3">
                            <div className="flex justify-between">
                                <span className="font-semibold text-gray-600">
                                    قیمت پایه:
                                </span>
                                <span>{formatCurrency(totalBasePrice)} افغانی</span>
                            </div>
                            {discountAmount > 0 && (
                                <div className="flex justify-between text-green-600">
                                    <span>تخفیف:</span>
                                    <span>
                                        -{formatCurrency(discountAmount)} افغانی
                                    </span>
                                </div>
                            )}
                            {taxAmount > 0 && (
                                <div className="flex justify-between text-blue-600">
                                    <span>مالیات:</span>
                                    <span>
                                        +{formatCurrency(taxAmount)} افغانی
                                    </span>
                                </div>
                            )}
                            <div className="border-t border-gray-300 pt-3">
                                <div className="flex justify-between text-lg font-bold">
                                    <span>مبلغ نهایی:</span>
                                    <span className="text-purple-600">
                                        {formatCurrency(finalAmount)} افغانی
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Error display */}
                    {errors.general && (
                        <div className="bg-red-50 border border-red-200 rounded-md p-4">
                            <div className="flex">
                                <FaExclamationTriangle className="w-5 h-5 text-red-400" />
                                <div className="mr-3">
                                    <p className="text-red-700">
                                        {errors.general}
                                    </p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Navigation Buttons - مطابق با استایل صفحه Register */}
                    <div className="flex justify-between pt-6 border-t border-gray-200">
                        <button
                            type="button"
                            onClick={() => setCurrentStep(2)}
                            className="px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-200 bg-gray-200 text-gray-700 hover:bg-gray-300 hover:scale-105"
                        >
                            → مرحله قبل
                        </button>

                        <button
                            type="button"
                            onClick={handleFinalBookingSubmit}
                            disabled={loading}
                            className={`px-10 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse ${
                                loading
                                    ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                    : 'bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700 hover:scale-105 shadow-lg'
                            }`}
                        >
                            {loading ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>در حال ایجاد بلیت...</span>
                                </>
                            ) : (
                                <>
                                    <span>تأیید و ایجاد بلیت</span>
                                    <span className="text-xl">✓</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    const renderSupervisorForm = () => (
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-8 shadow-lg border-2 border-green-100">
            <div className="text-center mb-8">
                <div className="flex items-center justify-center mb-4">
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                        <FaUser className="w-8 h-8 text-green-600" />
                    </div>
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">
                    اطلاعات سرپرست گروه
                </h3>
                <p className="text-gray-600">
                    اطلاعات سرپرست گروه را برای {selectedSeats.length} مسافر وارد کنید
                </p>
                <div className="mt-2 text-sm text-blue-600">
                    فیلدهای دارای ستاره (*) اجباری هستند
                </div>

                {/* Selected seats info */}
                {selectedSeats.length > 0 && (
                    <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="space-y-2">
                        <div className="flex items-center justify-center space-x-2 space-x-reverse">
                            <CheckCircle className="w-4 h-4 text-blue-600" />
                                <span className="text-sm font-semibold text-blue-800">
                                    صندلی‌های انتخاب شده ({selectedSeats.length})
                            </span>
                            </div>
                            <div className="flex flex-wrap justify-center gap-1">
                                {selectedSeats.map((seat) => (
                                    <span key={seat.id} className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                                        {seat.seat_number}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
            <form onSubmit={handleSupervisorFormSubmit} className="space-y-8">
                {errors.general && (
                    <div className="bg-red-50 border border-red-200 rounded-md p-4">
                        <div className="flex">
                            <AlertCircle className="w-5 h-5 text-red-400" />
                            <div className="ml-3">
                                <p className="text-sm text-red-800">
                                    {errors.general}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                {/* Personal Information Section */}
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                    <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                        <FaUser className="w-5 h-5 text-green-600 ml-2" />
                        اطلاعات شخصی
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label
                                htmlFor="supervisor_name"
                                className="text-sm font-medium text-gray-700"
                            >
                                نام و نام خانوادگی سرپرست *
                            </Label>
                            <Input
                                id="supervisor_name"
                                value={supervisorForm.supervisor_name}
                                onChange={(e) =>
                                    setSupervisorForm({
                                        ...supervisorForm,
                                        supervisor_name: e.target.value,
                                    })
                                }
                                required
                                className="h-12"
                                placeholder="نام و نام خانوادگی را وارد کنید"
                            />
                            {errors.passenger_name && (
                                <p className="text-sm text-red-600 flex items-center">
                                    <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                    {errors.passenger_name}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label
                                htmlFor="supervisor_phone"
                                className="text-sm font-medium text-gray-700"
                            >
                                شماره تلفن *
                            </Label>
                            <Input
                                id="supervisor_phone"
                                value={supervisorForm.supervisor_phone}
                                onChange={(e) =>
                                    setSupervisorForm({
                                        ...supervisorForm,
                                        supervisor_phone: e.target.value,
                                    })
                                }
                                required
                                className="h-12"
                                placeholder="09xxxxxxxxx"
                            />
                            {errors.passenger_phone && (
                                <p className="text-sm text-red-600 flex items-center">
                                    <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                    {errors.passenger_phone}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label
                                htmlFor="supervisor_national_id"
                                className="text-sm font-medium text-gray-700"
                            >
                                تذکره *
                            </Label>
                            <Input
                                id="supervisor_national_id"
                                value={supervisorForm.supervisor_national_id}
                                onChange={(e) =>
                                    setSupervisorForm({
                                        ...supervisorForm,
                                        supervisor_national_id: e.target.value,
                                    })
                                }
                                required
                                className="h-12"
                                placeholder="1234567890"
                                maxLength="10"
                            />
                            {errors.passenger_national_id && (
                                <p className="text-sm text-red-600 flex items-center">
                                    <FaExclamationTriangle className="w-4 h-4 ml-1" />
                                    {errors.passenger_national_id}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="supervisor_gender">جنسیت *</Label>
                            <Select
                            value={supervisorForm.supervisor_gender}
                                onValueChange={(value) =>
                                setSupervisorForm({
                                    ...supervisorForm,
                                    supervisor_gender: value,
                                    })
                                }
                            >
                                <SelectValue placeholder="جنسیت را انتخاب کنید" />
                                <SelectItem value="male">مرد</SelectItem>
                                <SelectItem value="female">زن</SelectItem>
                                <SelectItem value="other">سایر</SelectItem>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="supervisor_birth_date">
                                تاریخ تولد (اختیاری)
                            </Label>
                            <div className="relative group w-full">
                                <DatePicker
                                    portal
                                    value={supervisorForm.supervisor_birth_date}
                                    onChange={(date) => {
                                        setSupervisorForm({
                                            ...supervisorForm,
                                            supervisor_birth_date: date,
                                        });
                                    }}
                                    calendar={persian}
                                    locale={afghanPersianLocale}
                                    calendarPosition="bottom-center"
                                    className="w-full"
                                    inputClass="w-full h-12 pr-12 pl-4 py-3 border-2 border-gray-200 focus:border-purple-500 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 cursor-pointer text-right"
                                    placeholder="انتخاب تاریخ تولد"
                                    title="تاریخ تولد را انتخاب کنید"
                                    format="YYYY/MM/DD"
                                    editable={false}
                                    showOtherDays={true}
                                    highlightToday={false}
                                    maxDate={new Date()}
                                    style={{ zIndex: 99999, width: '100%' }}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="supervisor_email">ایمیل (اختیاری)</Label>
                            <Input
                                id="supervisor_email"
                                type="email"
                                className="h-12"
                                value={supervisorForm.supervisor_email}
                                onChange={(e) =>
                                    setSupervisorForm({
                                        ...supervisorForm,
                                        supervisor_email: e.target.value,
                                    })
                                }
                            />
                        </div>
                    </div>
                </div>

                {/* Contact Information Section */}
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                    <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                        <FaMapMarkerAlt className="w-5 h-5 text-blue-600 ml-2" />
                        اطلاعات تماس
                    </h4>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label
                                htmlFor="supervisor_address"
                                className="text-sm font-medium text-gray-700"
                            >
                                آدرس (اختیاری)
                            </Label>
                            <Textarea
                                id="supervisor_address"
                                value={supervisorForm.supervisor_address}
                                onChange={(e) =>
                                    setSupervisorForm({
                                        ...supervisorForm,
                                        supervisor_address: e.target.value,
                                    })
                                }
                                placeholder="آدرس کامل مسافر..."
                                className="min-h-[100px]"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label
                                    htmlFor="emergency_contact_name"
                                    className="text-sm font-medium text-gray-700"
                                >
                                    نام تماس اضطراری (اختیاری)
                                </Label>
                                <Input
                                    id="emergency_contact_name"
                                    value={supervisorForm.emergency_contact_name}
                                    onChange={(e) =>
                                        setSupervisorForm({
                                            ...supervisorForm,
                                            emergency_contact_name:
                                                e.target.value,
                                        })
                                    }
                                    className="h-12"
                                    placeholder="نام تماس اضطراری"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label
                                    htmlFor="emergency_contact_phone"
                                    className="text-sm font-medium text-gray-700"
                                >
                                    شماره تماس اضطراری (اختیاری)
                                </Label>
                                <Input
                                    id="emergency_contact_phone"
                                    value={
                                        supervisorForm.emergency_contact_phone
                                    }
                                    onChange={(e) =>
                                        setSupervisorForm({
                                            ...supervisorForm,
                                            emergency_contact_phone:
                                                e.target.value,
                                        })
                                    }
                                    className="h-12"
                                    placeholder="09xxxxxxxxx"
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Special Requirements Section */}
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                    <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                        <FaWheelchair className="w-5 h-5 text-purple-600 ml-2" />
                        نیازهای خاص
                    </h4>

                    <div className="space-y-2">
                         <Label
                             htmlFor="special_requirements"
                             className="text-sm font-medium text-gray-700"
                         >
                             نیازهای خاص یا درخواست‌های ویژه (اختیاری)
                        </Label>
                        <Textarea
                            id="special_requirements"
                             value={supervisorForm.special_requirements}
                            onChange={(e) =>
                                 setSupervisorForm({
                                     ...supervisorForm,
                                    special_requirements: e.target.value,
                                })
                            }
                            placeholder="هر نیاز خاص یا درخواستی که دارید..."
                            className="min-h-[100px]"
                        />
                        <p className="text-xs text-gray-500">
                            در صورت نیاز به صندلی چرخدار، صندلی کنار پنجره، یا
                            هر نیاز خاص دیگر، لطفاً ذکر کنید.
                        </p>
                    </div>
                </div>

                {/* Navigation Buttons - مطابق با استایل صفحه Register */}
                <div className="flex justify-between pt-6 border-t border-gray-200">
                    <button
                        type="button"
                        onClick={() => {
                            setSelectedSeats([]);
                            setCurrentStep(1);
                        }}
                        className="px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-200 bg-gray-200 text-gray-700 hover:bg-gray-300 hover:scale-105"
                    >
                        → مرحله قبل
                    </button>

                    <button
                        type="submit"
                        disabled={loading}
                        className={`px-10 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse ${
                            loading
                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                : 'bg-gradient-to-r from-sky-500 to-sky-600 text-white hover:from-sky-600 hover:to-sky-700 hover:scale-105 shadow-lg'
                        }`}
                    >
                        {loading ? (
                            <>
                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                <span>در حال پردازش...</span>
                            </>
                        ) : (
                            <>
                                <span>بعدی</span>
                                <span className="text-xl">←</span>
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );

    return (
        <AgencyLayout>
            <Head title="صدور بلیت" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">
                            صدور بلیت
                        </h1>
                        <p className="text-gray-600 mt-1">
                            اطلاعات مسافر را تکمیل کنید و صندلی انتخاب کنید
                        </p>
                    </div>
                    <BackButton
                        href="/agency/bookings"
                        label="بازگشت به بلیت‌ها"
                    />
                </div>

                {/* Progress Bar - Only show after trip selection */}
                {currentStep > 0 && selectedTrip && (
                    <ProgressBar
                        steps={progressSteps}
                        currentStep={currentStep - 1} // Adjust for removed search step
                        className="mb-8"
                    />
                )}

                {/* Step Content */}
                {currentStep === 0 && renderTripSearch()}
                {currentStep === 1 && renderSeatSelection()}
                {currentStep === 2 && renderSupervisorForm()}
                {currentStep === 3 && renderConfirmationStep()}
            </div>
        </AgencyLayout>
    );
}

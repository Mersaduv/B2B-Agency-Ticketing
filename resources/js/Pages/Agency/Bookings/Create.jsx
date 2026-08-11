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
    formatDate,
} from "@/Utils/formatters";
import { HiOutlineSwitchHorizontal } from "react-icons/hi";
import BusFront from "../../../../../public/images/BusFront.c6fc7cc5.svg";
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
    parentContainerId = null,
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
            const filtered = options.filter((option) =>
                option.toLowerCase().includes(inputValue.toLowerCase())
            );
            setFilteredOptions(filtered);
        }
    }, [inputValue, options]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            // بررسی اینکه آیا کلیک خارج از کل کامپوننت autocomplete بوده یا نه
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        const handleEscapeKey = (event) => {
            if (event.key === "Escape") {
                setIsOpen(false);
                inputRef.current?.blur();
            }
        };

        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
            document.addEventListener("touchstart", handleClickOutside);
            document.addEventListener("keydown", handleEscapeKey);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("touchstart", handleClickOutside);
            document.removeEventListener("keydown", handleEscapeKey);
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

                parentContainer.addEventListener("click", handleParentClick);

                return () => {
                    parentContainer.removeEventListener(
                        "click",
                        handleParentClick
                    );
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
                    <Icon
                        className={`absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none ${iconClassName}`}
                    />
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

const CountdownTimer = ({ minutes, className = "" }) => {
    const numericMinutes = Number(minutes);
    const hasValue =
        Number.isFinite(numericMinutes) && numericMinutes >= 0;
    const initialSeconds = hasValue
        ? Math.max(0, Math.round(numericMinutes * 60))
        : 0;
    const [secondsLeft, setSecondsLeft] = useState(initialSeconds);

    useEffect(() => {
        setSecondsLeft(initialSeconds);
    }, [initialSeconds]);

    useEffect(() => {
        if (!hasValue) {
            return;
        }

        const interval = setInterval(() => {
            setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
        }, 1000);

        return () => clearInterval(interval);
    }, [hasValue]);

    if (!hasValue) {
        return <span className={className}>--:--</span>;
    }

    const minutesPart = String(Math.floor(secondsLeft / 60)).padStart(
        2,
        "0"
    );
    const secondsPart = String(secondsLeft % 60).padStart(2, "0");

    return (
        <span className={`${className} font-mono`}>
            {minutesPart}:{secondsPart}
        </span>
    );
};

// DatePicker Container Component
const DatePickerContainer = ({
    searchForm,
    setSearchForm,
    afghanPersianLocale,
}) => {
    const datePickerRef = useRef(null);

    useEffect(() => {
        const parentContainer = document.getElementById(
            "AutocompleteInputParent-3"
        );
        if (parentContainer) {
            const handleParentClick = (event) => {
                // Check if click is not on the DatePicker input itself
                const datePickerInput = parentContainer.querySelector("input");
                if (!datePickerInput?.contains(event.target)) {
                    // Trigger DatePicker opening by focusing on input
                    if (datePickerInput) {
                        datePickerInput.focus();
                        datePickerInput.click();
                    }
                }
            };

            parentContainer.addEventListener("click", handleParentClick);

            return () => {
                parentContainer.removeEventListener("click", handleParentClick);
            };
        }
    }, []);

    return (
        <div
            id="AutocompleteInputParent-3"
            className="flex relative items-center p-2 px-4 bg-gray-50 hover:bg-gray-100 rounded-xl cursor-pointer"
        >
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
                            const manualFormat = `${date.year}/${
                                date.month.index + 1
                            }/${date.day}`;
                            console.log(
                                "📅 DatePicker selected Persian:",
                                manualFormat,
                                date.month.index
                            );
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
                    style={{ zIndex: 99999, width: "100%" }}
                />
            </div>
        </div>
    );
};

const normalizeTripList = (value) => {
    if (Array.isArray(value)) {
        return value;
    }
    if (value && typeof value === "object") {
        return Object.values(value);
    }
    return [];
};

// Slider Date Picker Component
const SliderDatePicker = ({
    selectedDate,
    onDateSelect,
    availableTrips = [],
    loading = false,
    getPersianMonthName,
}) => {
    const sliderRef = useRef(null);

    // Generate dates starting from today, extending 30 days (always from today forward)
    const generateDates = () => {
        const dates = [];

        // ALWAYS start from today, never from past dates
        const today = new DateObject();
        const todayPersian = today.convert(persian, afghanPersianLocale);

        console.log("🔥 Today in SliderDatePicker:", {
            gregorian: today.format("YYYY-MM-DD"),
            persian: `${todayPersian.year}/${todayPersian.month.index + 1}/${
                todayPersian.day
            }`,
            monthIndex: todayPersian.month.index,
            monthName: getPersianMonthName(todayPersian.month.index),
        });

        // ALWAYS start from today (no going back to past dates)
        const startGregorianDate = new DateObject();
        console.log("🚀 Starting from today (fixed):", {
            today: startGregorianDate.format("YYYY-MM-DD"),
            calendar: startGregorianDate.calendar?.name,
        });

        // Generate 30 days starting from the Gregorian start date
        for (let i = 0; i < 30; i++) {
            // Add days to the Gregorian start date
            const gregorianDate = new DateObject(startGregorianDate).add(
                i,
                "days"
            );

            // CRITICAL FIX: Create a separate Persian date object to avoid contamination
            const persianDate = new DateObject(gregorianDate).convert(
                persian,
                afghanPersianLocale
            );

            // Ensure gregorianDate stays pure Gregorian - create a fresh copy
            const pureGregorianDate = new DateObject(
                gregorianDate.format("YYYY-MM-DD"),
                { calendar: gregorian }
            );

            // Check if this is today using manual format
            const persianManualFormat = `${persianDate.year}/${
                persianDate.month.index + 1
            }/${persianDate.day}`;
            const todayManualFormat = `${todayPersian.year}/${
                todayPersian.month.index + 1
            }/${todayPersian.day}`;
            const isToday = persianManualFormat === todayManualFormat;

            // Debug the date creation process for first few dates
            if (i < 3) {
                console.log(`🔧 ULTIMATE FIX [${i}]:`, {
                    startGregorian: selectedDate || "today",
                    gregorianAfterAdd: pureGregorianDate.format("YYYY-MM-DD"),
                    convertedPersian: `${persianDate.year}/${
                        persianDate.month.index + 1
                    }/${persianDate.day}`,
                    fullDateFinal: convertToEnglishNumerals(
                        pureGregorianDate.format("YYYY-MM-DD")
                    ),
                    pureGregorianCalendar: pureGregorianDate.calendar?.name,
                    persianCalendar: persianDate.calendar?.name,
                });
            }

            dates.push({
                persian: persianDate,
                gregorian: pureGregorianDate, // Use pure Gregorian
                dayName: getPersianDayName(persianDate.weekDay.index),
                dayNumber: persianDate.day,
                monthName: getPersianMonthName(persianDate.month.index),
                fullDate: convertToEnglishNumerals(
                    pureGregorianDate.format("YYYY-MM-DD")
                ), // Pure Gregorian
                isToday: isToday,
            });
        }

        return dates;
    };

    // Helper function to get Persian day names
    const getPersianDayName = (dayIndex) => {
        const days = [
            "شنبه",
            "یکشنبه",
            "دوشنبه",
            "سه‌شنبه",
            "چهارشنبه",
            "پنج‌شنبه",
            "جمعه",
        ];
        return days[dayIndex];
    };

    // Check if date has available trips
    const hasTripsOnDate = (dateString) => {
        const normalizedDateString = convertToEnglishNumerals(dateString);
        const tripsForComparison = normalizeTripList(availableTrips);
        return tripsForComparison.some(
            (trip) =>
                convertToEnglishNumerals(trip.departure_date) ===
                normalizedDateString
        );
    };

    const dates = generateDates();

    // Auto scroll to selected date and center it
    useEffect(() => {
        if (selectedDate && sliderRef.current && dates.length > 0) {
            // CRITICAL FIX: Use normalized dates for finding index
            const normalizedSelectedDate =
                convertToEnglishNumerals(selectedDate);
            const selectedIndex = dates.findIndex(
                (date) =>
                    convertToEnglishNumerals(date.fullDate) ===
                    normalizedSelectedDate
            );

            console.log("🚀 Auto-scroll debug (using scrollIntoView):", {
                selectedDate: selectedDate,
                normalizedSelectedDate: normalizedSelectedDate,
                selectedIndex: selectedIndex,
                datesLength: dates.length,
                firstDateFullDate: dates[0]?.fullDate,
            });

            // scrollIntoView will handle centering automatically via ref callback
            // No manual scroll needed here since we use scrollIntoView on selected items
        }
    }, [selectedDate, dates]);

    const scrollLeft = () => {
        if (sliderRef.current) {
            // In RTL, scrolling left means positive scrollLeft
            sliderRef.current.scrollBy({ left: 200, behavior: "smooth" });
        }
    };

    const scrollRight = () => {
        if (sliderRef.current) {
            // In RTL, scrolling right means negative scrollLeft
            sliderRef.current.scrollBy({ left: -200, behavior: "smooth" });
        }
    };

    return (
        <div
            className="relative bg-white rounded-2xl shadow-lg border border-gray-100 p-4 mb-6"
            dir="rtl"
        >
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
                        scrollbarWidth: "none",
                        msOverflowStyle: "none",
                        direction: "rtl",
                    }}
                >
                    <div className="flex gap-3 pb-2">
                        {dates.map((date, index) => {
                            // CRITICAL FIX: Normalize both dates for comparison
                            const normalizedSelectedDate = selectedDate
                                ? convertToEnglishNumerals(selectedDate)
                                : null;
                            const normalizedDateFullDate =
                                convertToEnglishNumerals(date.fullDate);
                            const isSelected =
                                normalizedSelectedDate ===
                                normalizedDateFullDate;
                            const hasTrips = hasTripsOnDate(date.fullDate);
                            const isOutOfRange = date.isOutOfRange;

                            // Debug selection matching for first few items
                            if (index < 5) {
                                console.log(`🎯 Selection debug [${index}]:`, {
                                    selectedDate: selectedDate,
                                    normalizedSelectedDate:
                                        normalizedSelectedDate,
                                    dateFullDate: date.fullDate,
                                    normalizedDateFullDate:
                                        normalizedDateFullDate,
                                    isSelected: isSelected,
                                    persianDisplay: `${date.persian.year}/${
                                        date.persian.month.index + 1
                                    }/${date.persian.day}`,
                                });
                            }

                            return (
                                <div
                                    key={index}
                                    ref={
                                        isSelected
                                            ? (el) => {
                                                  // Auto-scroll to center selected item using scrollIntoView
                                                  if (el && selectedDate) {
                                                      console.log(
                                                          "🎯 scrollIntoView triggered for selected date:",
                                                          {
                                                              selectedDate,
                                                              dateFullDate:
                                                                  date.fullDate,
                                                              index,
                                                          }
                                                      );

                                                      // Use requestAnimationFrame to ensure element is fully rendered
                                                      requestAnimationFrame(
                                                          () => {
                                                              setTimeout(() => {
                                                                  el.scrollIntoView(
                                                                      {
                                                                          behavior:
                                                                              "smooth",
                                                                          block: "nearest",
                                                                          inline: "center",
                                                                      }
                                                                  );

                                                                  console.log(
                                                                      "✅ scrollIntoView executed for date:",
                                                                      date.fullDate
                                                                  );
                                                              }, 150);
                                                          }
                                                      );
                                                  }
                                              }
                                            : null
                                    }
                                    onClick={() => {
                                        // Simply select the date - scrollIntoView will handle centering
                                        console.log(
                                            "🎯 Date clicked, will center via scrollIntoView:",
                                            {
                                                clickedIndex: index,
                                                clickedDate: date.fullDate,
                                            }
                                        );

                                        onDateSelect(date.fullDate);
                                    }}
                                    className={`flex-shrink-0 cursor-pointer rounded-xl p-4 text-center min-w-[100px] transition-all duration-200 ${
                                        isSelected
                                            ? isOutOfRange
                                                ? "bg-purple-600 text-white shadow-lg transform border-2 border-purple-400"
                                                : "bg-blue-600 text-white shadow-lg transform"
                                            : hasTrips
                                            ? isOutOfRange
                                                ? "bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-200"
                                                : "bg-gray-50 hover:bg-gray-100 text-gray-800"
                                            : "bg-gray-50 text-gray-400 cursor-not-allowed opacity-60"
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
                                            <div className="text-xs mt-1 opacity-75">
                                                امروز
                                            </div>
                                        )}
                                        {date.isOutOfRange && (
                                            <div className="text-xs mt-1 opacity-75">
                                                {isSelected
                                                    ? "انتخاب شده"
                                                    : "جستجو شده"}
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
    const [activatingTripId, setActivatingTripId] = useState(null);
    const [selectedSeats, setSelectedSeats] = useState([]); // Changed to array for multiple seats
    const [seats, setSeats] = useState(initialSeats);
    const [trips, setTrips] = useState([]);
    const [allTrips, setAllTrips] = useState([]); // Store all trips for filtering
    const [selectedFilterDate, setSelectedFilterDate] = useState(null);
    const [loading, setLoading] = useState(false);
    const [dateFilterLoading, setDateFilterLoading] = useState(false); // Separate loading for date filter
    const [dateFilterMessage, setDateFilterMessage] = useState(null); // Message for date filter results
    const [hasSearched, setHasSearched] = useState(false); // Track if search has been performed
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

    // Filter control state
    const [showFilters, setShowFilters] = useState(false);
    const [filterForm, setFilterForm] = useState({
        origin: "",
        destination: "",
        departure_date: null,
    });

    // Initialize filter form with search form values only once when search is performed
    useEffect(() => {
        if (hasSearched && !filterForm.origin && !filterForm.destination) {
            // Only initialize if filter form is empty
            const origin =
                searchForm.origin || selectedTrip?.route?.origin || "";
            const destination =
                searchForm.destination ||
                selectedTrip?.route?.destination ||
                "";
            const departure_date = searchForm.departure_date || null;

            setFilterForm({
                origin,
                destination,
                departure_date,
            });

            // Set selectedFilterDate from search date
            if (departure_date) {
                try {
                    const gregorianDate = departure_date
                        .convert(gregorian)
                        .format("YYYY-MM-DD");
                    const englishDate = convertToEnglishNumerals(gregorianDate);
                    setSelectedFilterDate(englishDate);
                } catch (error) {
                    console.error(
                        "❌ Error setting initial selectedFilterDate:",
                        error
                    );
                }
            }
        }
    }, [hasSearched]); // Only depend on hasSearched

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

    const [companionPassengers, setCompanionPassengers] = useState([]);

    useEffect(() => {
        if (selectedSeats.length <= 1) {
            setCompanionPassengers([]);
            return;
        }

        setCompanionPassengers((prevPassengers) => {
            const companionSeats = selectedSeats.slice(1);
            return companionSeats.map((seat) => {
                const existing = prevPassengers.find(
                    (passenger) => passenger.seat_id === seat.id
                );

                return existing
                    ? { ...existing, seat_number: seat.seat_number }
                    : {
                          seat_id: seat.id,
                          seat_number: seat.seat_number,
                          full_name: "",
                          gender: "",
                      };
            });
        });
    }, [selectedSeats]);

    const handleCompanionChange = (seatId, field, value) => {
        setCompanionPassengers((prevPassengers) =>
            prevPassengers.map((passenger) =>
                passenger.seat_id === seatId
                    ? { ...passenger, [field]: value }
                    : passenger
            )
        );
    };

    // Helper function to get Afghan Persian month names
    const getPersianMonthName = (monthIndex) => {
        const months = [
            "حمل",
            "ثور",
            "جوزا",
            "سرطان",
            "اسد",
            "سنبله",
            "میزان",
            "عقرب",
            "قوس",
            "جدی",
            "دلو",
            "حوت",
        ];
        // monthIndex starts from 0: 0=حمل, 1=ثور, ..., 7=عقرب
        return months[monthIndex];
    };

    // Extract unique cities from routes for autocomplete
    const originCities = [
        ...new Set(routes.map((route) => route.origin)),
    ].sort();
    const destinationCities = [
        ...new Set(routes.map((route) => route.destination)),
    ].sort();

    // Filter control functions
    const handleSwapOriginDestination = () => {
        const newOrigin = filterForm.destination;
        const newDestination = filterForm.origin;

        setFilterForm((prev) => ({
            ...prev,
            origin: newOrigin,
            destination: newDestination,
        }));

        console.log("🔄 Swapping origin/destination:", {
            from: {
                origin: filterForm.origin,
                destination: filterForm.destination,
            },
            to: { origin: newOrigin, destination: newDestination },
            currentSelectedDate: selectedFilterDate,
            filterFormDate: filterForm.departure_date
                ? filterForm.departure_date.format("YYYY/MM/DD")
                : null,
        });
    };

    const handleFilterApply = async () => {
        // Update searchForm state for UI consistency
        setSearchForm((prev) => ({
            ...prev,
            origin: filterForm.origin,
            destination: filterForm.destination,
            departure_date: filterForm.departure_date,
        }));

        // Use filter values directly for search to avoid state delay issues
        if (
            filterForm.origin &&
            filterForm.destination &&
            filterForm.departure_date
        ) {
            setLoading(true);
            setErrors({});

            try {
                // CRITICAL FIX: Use the same date conversion logic as handleSearch
                let gregorianDate = "";
                if (filterForm.departure_date) {
                    try {
                        // Use the Persian date object directly from DatePicker (same as handleSearch)
                        const persianDate = filterForm.departure_date;

                        console.log("🔍 Filter Apply - Original Persian date debug:", {
                            formatted: persianDate.format("YYYY/MM/DD"),
                            year: persianDate.year,
                            month: persianDate.month.index,
                            day: persianDate.day,
                            calendar: persianDate.calendar?.name,
                            locale: persianDate.locale?.name,
                            manualFormat: `${persianDate.year}/${
                                persianDate.month.index + 1
                            }/${persianDate.day}`,
                        });

                        // Convert Persian date to Gregorian (same as handleSearch)
                        const gregorianDateObj = persianDate.convert(gregorian);
                        gregorianDate = gregorianDateObj.format("YYYY-MM-DD");

                        // Convert Persian numerals to English numerals
                        gregorianDate = convertToEnglishNumerals(gregorianDate);

                        // Create manual Persian format to avoid formatting issues
                        const manualPersianFormat = `${persianDate.year}/${String(
                            persianDate.month.index + 1
                        ).padStart(2, "0")}/${String(persianDate.day).padStart(
                            2,
                            "0"
                        )}`;

                        console.log("✅ Filter Apply - Final conversion:", {
                            persianInput: manualPersianFormat,
                            gregorianOutput: gregorianDate,
                            persianYear: persianDate.year,
                            gregorianYear: gregorianDateObj.year,
                            persianMonth: persianDate.month.index + 1,
                            gregorianMonth: gregorianDateObj.month.index + 1,
                            formatTest: persianDate.format("YYYY/MM/DD"),
                            manualTest: manualPersianFormat,
                        });

                        // Validate the converted date
                        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
                        if (!dateRegex.test(gregorianDate)) {
                            throw new Error("Invalid date format after conversion");
                        }
                    } catch (error) {
                        console.error("Filter Apply - Date conversion error:", error);
                        // Fallback: try to use the date as is if it's already in the right format
                        try {
                            gregorianDate =
                                filterForm.departure_date.format("YYYY-MM-DD");
                            // Convert Persian numerals to English numerals
                            gregorianDate = convertToEnglishNumerals(gregorianDate);
                            console.log("Filter Apply - Fallback date:", gregorianDate);
                        } catch (fallbackError) {
                            console.error(
                                "Filter Apply - Fallback date formatting error:",
                                fallbackError
                            );
                            // Last resort: use today's date
                            gregorianDate = new Date().toISOString().split("T")[0];
                            console.log("Filter Apply - Using today as fallback:", gregorianDate);
                        }
                    }
                }

                // Validate that we have a proper date
                if (!gregorianDate || gregorianDate === "") {
                    alert("لطفاً تاریخ حرکت را انتخاب کنید");
                    setLoading(false);
                    return;
                }

                // Use same search data structure as handleSearch
                const searchData = {
                    origin: filterForm.origin,
                    destination: filterForm.destination,
                    departure_date: gregorianDate,
                    passengers: searchForm.passengers,
                    trip_type: searchForm.trip_type || undefined, // Only include if it has a value
                    bus_type: searchForm.bus_type || undefined,
                    min_price: searchForm.min_price || undefined,
                    max_price: searchForm.max_price || undefined,
                    amenities: searchForm.amenities || undefined,
                    company: searchForm.company || undefined,
                };

                // Remove undefined values to avoid incorrect filtering
                Object.keys(searchData).forEach(key => {
                    if (searchData[key] === undefined || searchData[key] === null || searchData[key] === '') {
                        delete searchData[key];
                    }
                });

                console.log("🎯 Filter Apply - Sending to backend:", searchData);

                const response = await fetch("/agency/bookings/search-trips", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json",
                    },
                    body: JSON.stringify(searchData),
                });

                if (!response.ok) {
                    // For 422 errors, log the validation errors
                    if (response.status === 422) {
                        try {
                            const errorData = await response.json();
                            console.error(
                                "🚨 Filter Apply Validation errors (422):",
                                errorData
                            );
                            console.error(
                                "🚨 Filter Apply Sent data:",
                                searchData
                            );
                            throw new Error(
                                `Validation error: ${JSON.stringify(errorData)}`
                            );
                        } catch (parseError) {
                            console.error("🚨 Could not parse error response");
                            throw new Error(
                                `HTTP error! status: ${response.status}`
                            );
                        }
                    } else {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }
                }

                const data = await response.json();

                if (data.success) {
                    // Fix: Use data.data instead of data.trips (same as handleSearch)
                    const responseTrips = data.data || data.trips || [];

                    console.log("✅ Filter Apply - Response:", {
                        success: data.success,
                        tripsCount: responseTrips.length,
                        trips: responseTrips,
                    });

                    setTrips(responseTrips);
                    setAllTrips(responseTrips);
                    setHasSearched(true);

                    // Keep the selected date if it exists, otherwise set to the search date
                    if (gregorianDate) {
                        setSelectedFilterDate(gregorianDate);
                    }

                    if (responseTrips.length === 0) {
                        setErrors({
                            general:
                                "هیچ سفری برای معیارهای انتخاب شده یافت نشد.",
                        });
                    } else {
                        setErrors({}); // Clear errors on success
                    }
                } else {
                    setErrors({ general: data.message || "خطا در جستجو" });
                    setTrips([]);
                    setAllTrips([]);
                }
            } catch (error) {
                console.error("❌ Filter Apply search error:", error);
                setErrors({ general: "خطا در ارتباط با سرور" });
                setTrips([]);
                setAllTrips([]);
            } finally {
                setLoading(false);
            }
        }
    };

    const handleFilterReset = () => {
        setFilterForm({
            origin: "",
            destination: "",
            departure_date: null,
        });
        // Reset selected filter date as well
        setSelectedFilterDate(null);
    };

    // Get available destinations based on selected origin
    const getAvailableDestinations = (selectedOrigin) => {
        if (!selectedOrigin) return destinationCities;
        const availableDestinations = routes
            .filter((route) => route.origin === selectedOrigin)
            .map((route) => route.destination);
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
                        manualFormat: `${persianDate.year}/${
                            persianDate.month.index + 1
                        }/${persianDate.day}`,
                    });

                    // Convert Persian date to Gregorian
                    const gregorianDateObj = persianDate.convert(gregorian);
                    gregorianDate = gregorianDateObj.format("YYYY-MM-DD");

                    // Convert Persian numerals to English numerals
                    gregorianDate = convertToEnglishNumerals(gregorianDate);

                    // Create manual Persian format to avoid formatting issues
                    const manualPersianFormat = `${persianDate.year}/${String(
                        persianDate.month.index + 1
                    ).padStart(2, "0")}/${String(persianDate.day).padStart(
                        2,
                        "0"
                    )}`;

                    console.log("✅ Final conversion:", {
                        persianInput: manualPersianFormat,
                        gregorianOutput: gregorianDate,
                        persianYear: persianDate.year,
                        gregorianYear: gregorianDateObj.year,
                        persianMonth: persianDate.month.index + 1,
                        gregorianMonth: gregorianDateObj.month.index + 1,
                        formatTest: persianDate.format("YYYY/MM/DD"),
                        manualTest: manualPersianFormat,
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
                },
                body: JSON.stringify(formattedSearchForm),
            });

            if (!response.ok) {
                // For 422 errors, log the validation errors
                if (response.status === 422) {
                    try {
                        const errorData = await response.json();
                        console.error(
                            "🚨 Main Search Validation errors (422):",
                            errorData
                        );
                        console.error(
                            "🚨 Main Search Sent data:",
                            formattedSearchForm
                        );
                        throw new Error(
                            `Validation error: ${JSON.stringify(errorData)}`
                        );
                    } catch (parseError) {
                        console.error("🚨 Could not parse error response");
                        throw new Error(
                            `HTTP error! status: ${response.status}`
                        );
                    }
                } else {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
            }

            const data = await response.json();
            if (data.success) {
                const normalizedTrips = normalizeTripList(data.data);
                setTrips(normalizedTrips);
                setAllTrips(normalizedTrips); // Store all trips for filtering
                setHasSearched(true); // Mark that search has been performed

                // Set the selected date from search form for display (without filtering)
                if (searchForm.departure_date) {
                    try {
                        // We already have the Gregorian date that was sent to backend
                        const formattedDate =
                            convertToEnglishNumerals(gregorianDate);

                        const persianDateObj = searchForm.departure_date;
                        const manualPersianDisplay = `${persianDateObj.year}/${
                            persianDateObj.month.index + 1
                        }/${persianDateObj.day}`;

                        console.log(
                            "📅 Setting slider with Gregorian date:",
                            formattedDate
                        );
                        console.log(
                            "📅 Original Persian from DatePicker:",
                            manualPersianDisplay
                        );
                        // Define getPersianMonthName inline since it's causing scope issues
                        const getMonthName = (monthIndex) => {
                            const months = [
                                "حمل",
                                "ثور",
                                "جوزا",
                                "سرطان",
                                "اسد",
                                "سنبله",
                                "میزان",
                                "عقرب",
                                "قوس",
                                "جدی",
                                "دلو",
                                "حوت",
                            ];
                            return months[monthIndex];
                        };

                        console.log("📅 Format vs Manual:", {
                            formatted: persianDateObj.format("YYYY/MM/DD"),
                            manual: manualPersianDisplay,
                            monthIndex: persianDateObj.month.index,
                            monthName: getMonthName(persianDateObj.month.index),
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

    const handleTripSelect = async (trip) => {
        if (!trip) return;

        let tripToSelect = { ...trip };

        if (trip.is_virtual) {
            const activationKey =
                trip.virtual_id ||
                `${trip.schedule_id || "schedule"}-${
                    trip.departure_date || "unknown"
                }`;
            setActivatingTripId(activationKey);

            try {
                const response = await fetch("/agency/bookings/materialize-trip", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json",
                    },
                    body: JSON.stringify({
                        schedule_id: trip.schedule_id,
                        departure_date: trip.departure_date,
                    }),
                });

                const data = await response.json();

                if (response.ok && data.success) {
                    tripToSelect = {
                        ...tripToSelect,
                        id: data.data.trip_id,
                        is_virtual: false,
                    };
                } else {
                    throw new Error(data.message || "خطا در فعال‌سازی سفر");
                }
            } catch (error) {
                console.error("Error materializing trip:", error);
                alert("خطا در آماده‌سازی سفر. لطفاً دوباره تلاش کنید.");
                setActivatingTripId(null);
                return;
            } finally {
                setActivatingTripId(null);
            }
        }

        if (!tripToSelect.id) {
            alert("شناسه سفر موجود نیست. لطفاً دوباره تلاش کنید.");
            return;
        }

        setSelectedTrip(tripToSelect);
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
    //                     : document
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
            setSelectedSeats((prevSeats) => {
                const isSelected = prevSeats.find((s) => s.id === seat.id);
                if (isSelected) {
                    // Remove seat if already selected
                    return prevSeats.filter((s) => s.id !== seat.id);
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
        if (
            !supervisorForm.supervisor_name ||
            !supervisorForm.supervisor_phone ||
            !supervisorForm.supervisor_national_id ||
            !supervisorForm.supervisor_gender
        ) {
            alert("لطفاً تمام فیلدهای اجباری را تکمیل کنید");
            return;
        }

        // Check if at least one seat is selected
        if (selectedSeats.length === 0) {
            alert("لطفاً حداقل یک صندلی انتخاب کنید");
            setCurrentStep(1);
            return;
        }

        if (selectedSeats.length > 1) {
            const incompleteCompanion = companionPassengers.find(
                (passenger) => !passenger.full_name || !passenger.gender
            );

            if (incompleteCompanion) {
                alert("لطفاً اطلاعات مسافران همراه را تکمیل کنید");
                return;
            }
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
            const groupBookingId =
                selectedSeats.length > 1
                    ? `GRP-${Date.now()}-${Math.random()
                          .toString(36)
                          .substr(2, 9)
                          .toUpperCase()}`
                    : null;

            const companionPassengerMap = new Map(
                companionPassengers.map((passenger) => [
                    passenger.seat_id,
                    passenger,
                ])
            );

            const selectedSeatPayload = selectedSeats.map((seat, index) => {
                const companionDetails = companionPassengerMap.get(seat.id);
                const isSupervisorSeat = index === 0;

                return {
                    seat_id: seat.id,
                    seat_number: seat.seat_number,
                    passenger_name: isSupervisorSeat
                        ? supervisorForm.supervisor_name
                        : companionDetails?.full_name || "",
                    passenger_gender: isSupervisorSeat
                        ? supervisorForm.supervisor_gender
                        : companionDetails?.gender || "",
                    is_supervisor: isSupervisorSeat,
                };
            });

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
                booking_type:
                    selectedSeats.length > 1
                        ? "group"
                        : supervisorForm.booking_type,
                special_requirements: supervisorForm.special_requirements,
                payment_method: supervisorForm.payment_method,
                discount_amount: supervisorForm.discount_amount,
                tax_amount: supervisorForm.tax_amount,
                trip_id: selectedTrip.id,
                // Send ALL selected seats in a single request
                selected_seats: selectedSeatPayload,
                companion_passengers: companionPassengers,
                primary_seat_id: selectedSeats[0]?.id || null,
                group_booking_id: groupBookingId,
                group_size: selectedSeats.length,
            };

            console.log(
                `Creating booking for ${selectedSeats.length} seats...`
            );

            // Send SINGLE request instead of multiple requests
            const response = await fetch("/agency/bookings/batch", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(requestData),
            });

            if (!response.ok) {
                const responseText = await response.text();
                throw new Error(`HTTP ${response.status}: ${responseText}`);
                // ...
            }

            const contentType = response.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) {
                const responseText = await response.text();
                throw new Error(
                    "Server returned non-JSON response: " +
                        responseText.substring(0, 200)
                );
            }

            const result = await response.json();

            if (!result.success) {
                console.error("Booking failed:", result);
                throw new Error(result.message || "خطا در ایجاد بلیت");
            }

            console.log("Booking created successfully:", result);

            // Redirect to the booking details page
            if (result.data.booking_id) {
                router.get(`/agency/bookings/${result.data.booking_id}`);
            } else {
                // For group bookings, redirect to bookings list with success message
                router.get(
                    "/agency/bookings",
                    {},
                    {
                        onSuccess: () => {
                            // Success message will be handled by the next page
                        },
                    }
                );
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

    const getOccupancyColor = (percentage) => {
        if (typeof percentage !== "number") {
            return "text-indigo-600 bg-indigo-50";
        }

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

            // CRITICAL FIX: selectedDate is already Gregorian, use it directly
            console.log(
                "🔍 Input selectedDate (should be Gregorian):",
                selectedDate
            );

            // Create Gregorian DateObject to ensure proper calendar
            const gregorianDateObj = new DateObject(selectedDate, {
                calendar: gregorian,
            });
            console.log("🔍 Gregorian DateObject created:", {
                formatted: gregorianDateObj.format("YYYY-MM-DD"),
                calendar: gregorianDateObj.calendar?.name,
                year: gregorianDateObj.year,
                month: gregorianDateObj.month.index + 1,
                day: gregorianDateObj.day,
            });

            // Convert to Persian for UI state only
            const persianDateObj = gregorianDateObj.convert(
                persian,
                afghanPersianLocale
            );
            console.log("🔍 Persian conversion for UI:", {
                year: persianDateObj.year,
                month: persianDateObj.month.index + 1,
                day: persianDateObj.day,
                calendar: persianDateObj.calendar?.name,
            });

            // Update searchForm with Persian date for UI consistency
            const updatedSearchForm = {
                ...searchForm,
                departure_date: persianDateObj,
            };

            console.log("🔄 Date filter - fetching new trips for:", {
                selectedDate: selectedDate,
                persianDate: `${persianDateObj.year}/${
                    persianDateObj.month.index + 1
                }/${persianDateObj.day}`,
                origin: searchForm.origin,
                destination: searchForm.destination,
            });

            // Use same search logic as handleSearch but without UI state changes

            // CRITICAL FIX: Use selectedDate directly (it's already Gregorian) instead of converting
            const gregorianDate = convertToEnglishNumerals(selectedDate);
            console.log("🎯 Final Gregorian date for API:", {
                originalSelectedDate: selectedDate,
                processedGregorianDate: gregorianDate,
                type: typeof gregorianDate,
            });

            // Validate required fields before sending
            if (!searchForm.origin || !searchForm.destination) {
                console.error("🚨 Missing origin or destination:", {
                    origin: searchForm.origin,
                    destination: searchForm.destination,
                });
                throw new Error("مبدا و مقصد الزامی است");
            }

            // Validate date format and ensure it's not in the past
            const datePattern = /^\d{4}-\d{2}-\d{2}$/;
            if (!datePattern.test(gregorianDate)) {
                console.error("🚨 Invalid date format:", gregorianDate);
                throw new Error("فرمت تاریخ نادرست است");
            }

            const selectedDateObj = new Date(gregorianDate);
            const today = new Date();
            today.setHours(0, 0, 0, 0); // Reset time to start of day
            selectedDateObj.setHours(0, 0, 0, 0);

            if (selectedDateObj < today) {
                console.error("🚨 Date is in the past:", {
                    selectedDate: gregorianDate,
                    today: today.toISOString().split("T")[0],
                });
                throw new Error("تاریخ انتخابی نمی‌تواند در گذشته باشد");
            }

            const formattedSearchForm = {
                ...searchForm,
                departure_date: gregorianDate,
            };

            console.log("🎯 Sending Date Filter API request with:", {
                originalDate: selectedDate,
                gregorianDate,
                searchFormState: searchForm,
            });

            const response = await fetch("/agency/bookings/search-trips", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify(formattedSearchForm),
            });

            if (!response.ok) {
                // For 422 errors, log the validation errors
                if (response.status === 422) {
                    try {
                        const errorData = await response.json();
                        console.error(
                            "🚨 Date Filter Validation errors (422):",
                            errorData
                        );
                        console.error(
                            "🚨 Date Filter Sent data:",
                            formattedSearchForm
                        );
                        throw new Error(
                            `Validation error: ${JSON.stringify(errorData)}`
                        );
                    } catch (parseError) {
                        console.error("🚨 Could not parse error response");
                        throw new Error(
                            `HTTP error! status: ${response.status}`
                        );
                    }
                } else {
                    throw new Error(`HTTP error! status: ${response.status}`);
                }
            }

            const data = await response.json();
            console.log("🔍 Date Filter Response:", {
                success: data.success,
                dataLength: data.data?.length || 0,
                data: data.data,
                selectedDate: gregorianDate
            });

            if (data.success) {
                // CRITICAL FIX: Use the same logic as handleSearch - simple and direct
                // Just set trips and allTrips directly from response, no complex filtering
                const normalizedTrips = normalizeTripList(data.data);
                setTrips(normalizedTrips);
                setAllTrips(normalizedTrips); // Store all trips for filtering
                setDateFilterMessage(null); // Clear message on success

                // Update the searchForm.departure_date for consistency
                setSearchForm(updatedSearchForm);

                console.log("✅ Date filter success - trips loaded:", {
                    tripsCount: data.data?.length || 0,
                    selectedDate: gregorianDate
                });
            } else {
                // Server returned error, clear trips and show error message
                setTrips([]);
                setAllTrips([]);
                setDateFilterMessage("خطا در دریافت اطلاعات سفر.");
                console.log("🚨 Server error, cleared trip list");
            }
        } catch (error) {
            console.error("Error in date filter:", error);
            // Clear trips on error for consistent behavior
            setTrips([]);
            setAllTrips([]);

            let errorMessage = "خطا در جستجو.";

            if (
                error.message.includes("تاریخ انتخابی نمی‌تواند در گذشته باشد")
            ) {
                errorMessage = "تاریخ انتخابی نمی‌تواند در گذشته باشد.";
            } else if (error.message.includes("مبدا و مقصد الزامی است")) {
                errorMessage = "لطفاً ابتدا جستجوی اولیه را انجام دهید.";
            } else if (error.message.includes("Validation error")) {
                errorMessage =
                    "خطا در اعتبارسنجی تاریخ. لطفاً تاریخ معتبری انتخاب کنید.";
            }

            setDateFilterMessage(errorMessage);
            console.log("🚨 Date filter error, cleared trips");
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
                {hasSearched && (
                    <div>
                        <SliderDatePicker
                            selectedDate={selectedFilterDate}
                            onDateSelect={handleDateFilter}
                            availableTrips={allTrips}
                            loading={dateFilterLoading}
                            getPersianMonthName={getPersianMonthName}
                        />

                        {/* Trip Filter Control */}
                        <div className="">
                            {/* Filter Toggle Button */}
                            {!showFilters && (
                                <div className="mb-6 w-full">
                                    <button
                                        onClick={() => setShowFilters(true)}
                                        className="inline-flex w-full items-center px-6 py-3 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-xl hover:from-blue-100 hover:to-indigo-100 hover:border-blue-300 transition-all duration-300 shadow-sm hover:shadow-md"
                                    >
                                        <div className="p-2 bg-blue-100 rounded-lg ml-3">
                                            <Filter className="h-5 w-5 text-blue-600" />
                                        </div>
                                        <div className="text-right">
                                            <div className="text-sm font-semibold text-gray-900">
                                                فیلتر سفرها
                                            </div>
                                            <div className="text-xs text-gray-600">
                                                جستجو با مبدا، مقصد و تاریخ
                                            </div>
                                        </div>
                                    </button>
                                </div>
                            )}

                            {/* Advanced Filters */}
                            <div
                                className={`transition-all duration-700 ease-in-out overflow-hidden ${
                                    showFilters
                                        ? "max-h-screen opacity-100 mb-6 transform scale-100"
                                        : "max-h-0 opacity-0 mb-0 transform scale-95"
                                }`}
                            >
                                <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-2xl border border-gray-200 shadow-lg overflow-hidden transform transition-all duration-500">
                                    {/* Filter Header */}
                                    <div className="bg-white px-6 py-4 border-b border-gray-100">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center space-x-3 space-x-reverse">
                                                <div className="p-2 bg-blue-100 rounded-lg">
                                                    <Filter className="h-5 w-5 text-blue-600" />
                                                </div>
                                                <div>
                                                    <h3 className="text-lg font-semibold text-gray-900">
                                                        فیلتر سفرها
                                                    </h3>
                                                    <p className="text-sm text-gray-600">
                                                        انتخاب مبدا، مقصد و
                                                        تاریخ سفر
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() =>
                                                    setShowFilters(!showFilters)
                                                }
                                                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                                title={
                                                    showFilters
                                                        ? "بستن فیلترها"
                                                        : "باز کردن فیلترها"
                                                }
                                            >
                                                <ChevronLeft
                                                    className={`h-4 w-4 transition-transform duration-300 ${
                                                        showFilters
                                                            ? "rotate-90"
                                                            : "rotate-0"
                                                    }`}
                                                />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Filter Content */}
                                    <div
                                        className={`p-6 transition-all duration-500 delay-200 ${
                                            showFilters
                                                ? "opacity-100 transform translate-y-0 scale-100"
                                                : "opacity-0 transform -translate-y-8 scale-95"
                                        }`}
                                    >
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                            {/* Origin Field */}
                                            <div
                                                className={`space-y-2 transition-all duration-500 delay-300 ${
                                                    showFilters
                                                        ? "opacity-100 transform translate-y-0"
                                                        : "opacity-0 transform translate-y-4"
                                                }`}
                                            >
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    مبدا
                                                </label>
                                                <div className="relative">
                                                    <select
                                                        value={
                                                            filterForm.origin
                                                        }
                                                        onChange={(e) =>
                                                            setFilterForm(
                                                                (prev) => ({
                                                                    ...prev,
                                                                    origin: e
                                                                        .target
                                                                        .value,
                                                                    destination:
                                                                        e.target
                                                                            .value !==
                                                                        prev.origin
                                                                            ? ""
                                                                            : prev.destination, // Reset destination when origin changes
                                                                })
                                                            )
                                                        }
                                                        className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer"
                                                    >
                                                        <option value="">
                                                            انتخاب مبدا
                                                        </option>
                                                        {originCities.map(
                                                            (city) => (
                                                                <option
                                                                    key={city}
                                                                    value={city}
                                                                >
                                                                    {city}
                                                                </option>
                                                            )
                                                        )}
                                                    </select>
                                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                        <MapPin className="h-4 w-4 text-gray-400" />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Swap Button */}
                                            <div
                                                className={`flex items-end justify-center transition-all duration-500 delay-400 ${
                                                    showFilters
                                                        ? "opacity-100 transform translate-y-0"
                                                        : "opacity-0 transform translate-y-4"
                                                }`}
                                            >
                                                <button
                                                    onClick={
                                                        handleSwapOriginDestination
                                                    }
                                                    className="p-3 bg-blue-100 text-blue-600 hover:bg-blue-200 rounded-xl transition-all duration-200 hover:scale-105"
                                                    title="تعویض مبدا و مقصد"
                                                >
                                                    <HiOutlineSwitchHorizontal className="h-5 w-5 transform rotate-180" />
                                                </button>
                                            </div>

                                            {/* Destination Field */}
                                            <div
                                                className={`space-y-2 transition-all duration-500 delay-500 ${
                                                    showFilters
                                                        ? "opacity-100 transform translate-y-0"
                                                        : "opacity-0 transform translate-y-4"
                                                }`}
                                            >
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    مقصد
                                                </label>
                                                <div className="relative">
                                                    <select
                                                        value={
                                                            filterForm.destination
                                                        }
                                                        onChange={(e) =>
                                                            setFilterForm(
                                                                (prev) => ({
                                                                    ...prev,
                                                                    destination:
                                                                        e.target
                                                                            .value,
                                                                })
                                                            )
                                                        }
                                                        className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer"
                                                    >
                                                        <option value="">
                                                            انتخاب مقصد
                                                        </option>
                                                        {getAvailableDestinations(
                                                            filterForm.origin
                                                        ).map((city) => (
                                                            <option
                                                                key={city}
                                                                value={city}
                                                            >
                                                                {city}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                                                        <MapPin className="h-4 w-4 text-gray-400" />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Date Selection */}
                                        <div
                                            className={`mt-6 transition-all duration-500 delay-600 ${
                                                showFilters
                                                    ? "opacity-100 transform translate-y-0"
                                                    : "opacity-0 transform translate-y-4"
                                            }`}
                                        >
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                تاریخ سفر
                                            </label>
                                            <div className="relative group">
                                                <DatePicker
                                                    portal
                                                    value={
                                                        filterForm.departure_date
                                                    }
                                                    onChange={(date) => {
                                                        setFilterForm(
                                                            (prev) => ({
                                                                ...prev,
                                                                departure_date:
                                                                    date,
                                                            })
                                                        );

                                                        // Update selectedFilterDate to sync with slider
                                                        if (date) {
                                                            try {
                                                                const gregorianDate =
                                                                    date
                                                                        .convert(
                                                                            gregorian
                                                                        )
                                                                        .format(
                                                                            "YYYY-MM-DD"
                                                                        );
                                                                const englishDate =
                                                                    convertToEnglishNumerals(
                                                                        gregorianDate
                                                                    );
                                                                setSelectedFilterDate(
                                                                    englishDate
                                                                );
                                                            } catch (error) {
                                                                console.error(
                                                                    "Error updating selectedFilterDate:",
                                                                    error
                                                                );
                                                            }
                                                        }
                                                    }}
                                                    calendar={persian}
                                                    locale={afghanPersianLocale}
                                                    calendarPosition="bottom-center"
                                                    className="w-full"
                                                    inputClass="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 cursor-pointer text-right"
                                                    placeholder="انتخاب تاریخ سفر"
                                                    title="تاریخ سفر را انتخاب کنید"
                                                    format="YYYY/MM/DD"
                                                    editable={false}
                                                    showOtherDays={true}
                                                    highlightToday={true}
                                                    style={{ zIndex: 99999 }}
                                                />
                                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
                                                    <Calendar className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                                                </div>
                                                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none z-10">
                                                    <div className="w-2 h-2 bg-sky-500 rounded-full"></div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Filter Actions */}
                                        <div
                                            className={`flex items-center justify-between mt-6 pt-6 border-t border-gray-200 transition-all duration-500 delay-700 ${
                                                showFilters
                                                    ? "opacity-100 transform translate-y-0"
                                                    : "opacity-0 transform translate-y-4"
                                            }`}
                                        >
                                            <div className="flex items-center space-x-4 space-x-reverse">
                                                <button
                                                    onClick={handleFilterReset}
                                                    className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200"
                                                >
                                                    <ArrowLeft className="w-4 h-4 ml-2 rotate-180" />
                                                    پاک کردن
                                                </button>
                                            </div>

                                            <div className="flex items-center space-x-4 space-x-reverse">
                                                <button
                                                    onClick={handleFilterApply}
                                                    disabled={
                                                        !filterForm.origin ||
                                                        !filterForm.destination ||
                                                        !filterForm.departure_date ||
                                                        loading
                                                    }
                                                    className="inline-flex items-center px-6 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed rounded-lg transition-colors duration-200"
                                                >
                                                    {loading ? (
                                                        <>
                                                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent ml-2"></div>
                                                            در حال جستجو...
                                                        </>
                                                    ) : (
                                                        <>
                                                            <Search className="w-4 h-4 ml-2" />
                                                            اعمال فیلتر
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                {/* Header */}
                {!hasSearched && (
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-sky-400 to-sky-600 rounded-full mb-4">
                            <Search className="w-8 h-8 text-white" />
                        </div>
                        <h1 className="text-4xl font-bold text-gray-900 mb-2">
                            جستجوی سفر
                        </h1>
                    </div>
                )}

                {/* Search Form - Hide when results are shown */}
                {!hasSearched && (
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
                                    <div
                                        id="AutocompleteInputParent-1"
                                        className="flex relative items-center p-2 px-4 bg-gray-50 hover:bg-gray-100 rounded-xl cursor-pointer"
                                    >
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

                                    <div
                                        id="AutocompleteInputParent-2"
                                        className="flex relative items-center p-2 px-4 bg-gray-50 hover:bg-gray-100 rounded-xl cursor-pointer"
                                    >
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
                                            options={getAvailableDestinations(
                                                searchForm.origin
                                            )}
                                            placeholder={"مقصد پایان سفر"}
                                            className="h-16 w-full bg-transparent text-right"
                                            parentContainerId="AutocompleteInputParent-2"
                                        />
                                        <LucideArrowDownNarrowWide className="w-10 h-10 ml-2 text-green-500" />
                                    </div>

                                    <DatePickerContainer
                                        searchForm={searchForm}
                                        setSearchForm={setSearchForm}
                                        afghanPersianLocale={
                                            afghanPersianLocale
                                        }
                                    />
                                </div>

                                {/* Search Button */}
                                <div className="flex justify-center py-6">
                                    <Button
                                        type="submit"
                                        disabled={
                                            loading || !isSearchFormValid()
                                        }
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
                {loading && (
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

                {hasSearched && (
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
                                        setHasSearched(false); // Reset search state
                                        setSearchForm({
                                            origin: "",
                                            destination: "",
                                            departure_date: null,
                                            passengers: 1,
                                        });
                                        setFilterForm({
                                            origin: "",
                                            destination: "",
                                            departure_date: null,
                                        });
                                        setSelectedFilterDate(null);
                                        setShowFilters(false);
                                    }}
                                    className="bg-sky-500 hover:bg-sky-400 text-white text-sm px-4 py-2 rounded-lg transition-colors duration-200 flex items-center"
                                >
                                    <Search className="w-4 h-4 ml-2" />
                                    جستجوی جدید
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="p-8">
                            {Array.isArray(trips) && trips.length > 0 ? (
                                <div className="space-y-6">
                                    {trips.map((trip) => {
                                        const tripKey =
                                            trip.id ??
                                            trip.virtual_id ??
                                            `${trip.schedule_id || "schedule"}-${
                                                trip.departure_date || "unknown"
                                            }`;
                                        const activationKey =
                                            trip.virtual_id ||
                                            `${trip.schedule_id || "schedule"}-${
                                                trip.departure_date || "unknown"
                                            }`;
                                        const isActivating =
                                            trip.is_virtual &&
                                            activatingTripId === activationKey;
                                        const hasOccupancy =
                                            typeof trip.occupancy_percentage ===
                                            "number";
                                        return (
                                        <div
                                            key={tripKey}
                                            className={`border-2 rounded-2xl p-6 hover:shadow-lg transition-all duration-300 bg-white ${
                                                trip.departure_warning
                                                    ? "border-orange-300 bg-orange-50/30"
                                                    : "border-gray-100"
                                            }`}
                                        >
                                            <div className="flex justify-between items-start gap-2">
                                                <div className="flex-1">
                                                    {/* Warning Badge for trips departing within 30 minutes */}
                                                    {trip.departure_warning && (
                                                        <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0 space-x-0 space-x-reverse sm:space-x-2 bg-orange-100 border border-orange-300 rounded-lg px-4 py-2">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaExclamationTriangle className="w-5 h-5 text-orange-600 animate-pulse" />
                                                                <span className="text-orange-800 font-semibold text-sm">
                                                                    زمان کمی برای حرکت مانده
                                                                </span>
                                                            </div>
                                                            {trip.minutes_until_departure && (
                                                                <div className="flex items-center space-x-2 space-x-reverse text-orange-900 font-semibold text-sm">
                                                                    <span>زمان باقی‌مانده:</span>
                                                                    <CountdownTimer
                                                                        minutes={trip.minutes_until_departure}
                                                                        className="text-base"
                                                                    />
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}

                                                    <div className="flex items-center space-x-4 mb-4">
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <MapPin className="w-5 h-5 text-blue-500" />
                                                            <span className="font-semibold text-lg">
                                                                {
                                                                    trip.route
                                                                        ?.origin
                                                                }{" "}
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
                                                            <div className="flex-shrink-0">
                                                                {trip.company
                                                                    ?.logo ? (
                                                                    <div className="w-10 h-10 rounded-lg overflow-hidden border border-gray-200 shadow-sm bg-white">
                                                                        <img
                                                                            src={
                                                                                trip.company.logo.startsWith(
                                                                                    "http"
                                                                                ) ||
                                                                                trip.company.logo.startsWith(
                                                                                    "/storage/"
                                                                                ) ||
                                                                                trip.company.logo.startsWith(
                                                                                    "/"
                                                                                )
                                                                                    ? trip
                                                                                          .company
                                                                                          .logo
                                                                                    : `/storage/${trip.company.logo}`
                                                                            }
                                                                            alt={
                                                                                trip
                                                                                    .company
                                                                                    .name
                                                                            }
                                                                            className="w-full h-full object-cover"
                                                                            onError={(
                                                                                e
                                                                            ) => {
                                                                                e.target.style.display =
                                                                                    "none";
                                                                                e.target.parentNode.innerHTML =
                                                                                    '<div class="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center"><svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"></path></svg></div>';
                                                                            }}
                                                                        />
                                                                    </div>
                                                                ) : (
                                                                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center">
                                                                        <Bus className="w-5 h-5 text-white" />
                                                                    </div>
                                                                )}
                                                            </div>

                                                            <span className="font-medium">
                                                                {
                                                                    trip.company
                                                                        ?.name
                                                                }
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

                                                    <div className="flex items-center space-x-4 space-x-reverse">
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
                                                            {hasOccupancy ? (
                                                                <>
                                                                    {formatNumber(
                                                                        Number(
                                                                            trip.occupancy_percentage.toFixed(
                                                                                1
                                                                            )
                                                                        )
                                                                    )}
                                                                    % اشغال
                                                                </>
                                                            ) : (
                                                                "سفر هروز"
                                                            )}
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
                                                            handleTripSelect(
                                                                trip
                                                            )
                                                        }
                                                        disabled={isActivating}
                                                        className="w-full bg-gradient-to-r from-sky-400 to-sky-600 hover:from-sky-600 hover:to-sky-700 disabled:opacity-70 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105"
                                                    >
                                                        {isActivating
                                                            ? "در حال آماده‌سازی..."
                                                            : "انتخاب سفر"}
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-center py-16">
                                    <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
                                        <AlertCircle className="w-10 h-10 text-orange-500" />
                                    </div>
                                    <h3 className="text-2xl font-semibold text-gray-900 mb-3">
                                        سفری یافت نشد
                                    </h3>
                                    <p className="text-gray-600 mb-6">
                                        برای تاریخ و مسیر انتخاب شده سفری موجود
                                        نیست.
                                    </p>
                                    <p className="text-sm text-gray-500">
                                        تاریخ دیگری انتخاب کنید یا جستجوی جدیدی
                                        انجام دهید.
                                    </p>
                                </div>
                            )}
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
                        {selectedTrip.company?.logo ? (
                            <div className="w-10 h-10 rounded-lg overflow-hidden border border-gray-200 shadow-sm bg-white">
                                <img
                                    src={
                                        selectedTrip.company.logo.startsWith(
                                            "http"
                                        ) ||
                                        selectedTrip.company.logo.startsWith(
                                            "/storage/"
                                        ) ||
                                        selectedTrip.company.logo.startsWith(
                                            "/"
                                        )
                                            ? selectedTrip.company.logo
                                            : `/storage/${selectedTrip.company.logo}`
                                    }
                                    alt={selectedTrip.company.name}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                        e.target.style.display = "none";
                                        e.target.parentNode.innerHTML =
                                            '<div class="w-full h-full bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center"><svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"></path></svg></div>';
                                    }}
                                />
                            </div>
                        ) : (
                            <Bus className="w-4 h-4 text-gray-500" />
                        )}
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
                                        <span
                                            key={seat.id}
                                            className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs"
                                        >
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
                                        ? selectedSeats.reduce(
                                              (total, seat) => {
                                                  const seatPrice =
                                                      seat.price ||
                                                      selectedTrip?.base_price ||
                                                      0;
                                                  return total + seatPrice;
                                              },
                                              0
                                          )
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
                                                        صندلی‌های انتخاب شده (
                                                        {selectedSeats.length})
                                                    </span>
                                                </div>
                                                <div className="flex flex-wrap justify-center gap-2">
                                                    {selectedSeats.map(
                                                        (seat) => (
                                                            <span
                                                                key={seat.id}
                                                                className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-sm"
                                                            >
                                                                {
                                                                    seat.seat_number
                                                                }
                                                            </span>
                                                        )
                                                    )}
                                                </div>
                                                <div className="text-center">
                                                    <span className="text-lg font-bold text-green-700">
                                                        مبلغ کل:{" "}
                                                        {formatCurrency(
                                                            selectedSeats.reduce(
                                                                (
                                                                    total,
                                                                    seat
                                                                ) => {
                                                                    const seatPrice =
                                                                        seat.price ||
                                                                        selectedTrip?.base_price ||
                                                                        0;
                                                                    return (
                                                                        total +
                                                                        seatPrice
                                                                    );
                                                                },
                                                                0
                                                            )
                                                        )}{" "}
                                                        افغانی
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    <div className="flex flex-row-reverse mt-4">
                                        {/* bus front  */}
                                        <div>
                                            <img
                                                src={BusFront}
                                                alt="Bus Front"
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        <SeatMap
                                            seatList={seats.map(seat => {
                                                // اضافه کردن اطلاعات جنسیت به صندلی‌های انتخاب شده
                                                const selectedSeat = selectedSeats.find(s => s.id === seat.id);
                                                if (selectedSeat) {
                                                    // بررسی اینکه آیا این صندلی اول (supervisor) است یا همراه
                                                    const isSupervisorSeat = selectedSeats.length > 0 && selectedSeats[0].id === seat.id;
                                                    const gender = isSupervisorSeat
                                                        ? supervisorForm.supervisor_gender
                                                        : companionPassengers.find(p => p.seat_id === seat.id)?.gender;

                                                    return {
                                                        ...seat,
                                                        passenger_gender: gender || null
                                                    };
                                                }
                                                return seat;
                                            })}
                                            onSelectSeat={handleSeatSelect}
                                            selectedSeats={selectedSeats}
                                            className="min-h-[200px]"
                                            busType={Array.isArray(seats) && seats.length >= 40 ? 'standard' : 'vip'}
                                        />
                                    </div>
                                </div>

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
                                        <div className="w-4 h-4 bg-gray-100 border-2 border-gray-300 rounded"></div>
                                        <span className="text-sm text-gray-600">
                                            مسدود شده
                                        </span>
                                    </div>
                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        <div className="w-4 h-4 bg-purple-100 border-2 border-purple-300 rounded"></div>
                                        <span className="text-sm text-gray-600">
                                            VIP
                                        </span>
                                    </div>
                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        <div className="w-4 h-4 bg-blue-500 rounded"></div>
                                        <span className="text-sm text-gray-600">
                                            انتخاب شده
                                        </span>
                                    </div>
                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        <Accessibility className="w-4 h-4 text-blue-600" />
                                        <span className="text-sm text-gray-600">
                                            معلولین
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
                                            ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                            : "bg-gradient-to-r from-sky-500 to-sky-600 text-white hover:from-sky-600 hover:to-sky-700 hover:scale-105 shadow-lg"
                                    }`}
                                >
                                    <span>
                                        ادامه ({selectedSeats.length} مسافر)
                                    </span>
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
        const isGroupBooking = selectedSeats.length > 1;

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

        const formatGenderLabel = (gender) => {
            switch (gender) {
                case "male":
                    return "مرد";
                case "female":
                    return "زن";
                case "other":
                    return "سایر";
                default:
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
                                                <span
                                                    key={seat.id}
                                                    className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-sm"
                                                >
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
                                <span className="mr-2">
                                    {selectedSeats.length} نفر
                                </span>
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
                            {isGroupBooking ? "اطلاعات سرپرست گروه" : "اطلاعات مسافر"}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <span className="font-semibold text-gray-600">
                                    {isGroupBooking ? "نام سرپرست:" : "نام مسافر:"}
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
                                    {supervisorForm.supervisor_phone ||
                                        "نامشخص"}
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
                                    {formatGenderLabel(supervisorForm.supervisor_gender)}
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
                                    {supervisorForm.supervisor_email ||
                                        "نامشخص"}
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

                    {isGroupBooking && companionPassengers.length > 0 && (
                        <div className="bg-indigo-50 rounded-xl p-6">
                            <h4 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                                <Users className="ml-2" />
                                اطلاعات مسافران همراه
                            </h4>
                            <div className="space-y-4">
                                {companionPassengers.map((passenger, index) => (
                                    <div
                                        key={passenger.seat_id}
                                        className="border border-indigo-200 rounded-lg bg-white p-4 shadow-sm"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <Badge variant="outline" className="px-3 py-1 text-sm">
                                                    صندلی {passenger.seat_number || "نامشخص"}
                                                </Badge>
                                                <span className="text-sm font-semibold text-gray-700">
                                                    مسافر همراه {index + 1}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <span className="font-semibold text-gray-600">
                                                    نام و نام خانوادگی:
                                                </span>
                                                <span className="mr-2">
                                                    {passenger.full_name || "نامشخص"}
                                                </span>
                                            </div>
                                            <div>
                                                <span className="font-semibold text-gray-600">
                                                    جنسیت:
                                                </span>
                                                <span className="mr-2">
                                                    {formatGenderLabel(passenger.gender)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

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
                                <span>
                                    {formatCurrency(totalBasePrice)} افغانی
                                </span>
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
                                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                    : "bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700 hover:scale-105 shadow-lg"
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

    const renderSupervisorForm = () => {
        const isGroupBooking = selectedSeats.length > 1;
        const missingSupervisorGender = !supervisorForm.supervisor_gender;
        const missingCompanionGender =
            isGroupBooking &&
            companionPassengers.some((passenger) => !passenger.gender);
        const isNextDisabled =
            loading || missingSupervisorGender || missingCompanionGender;

        return (
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-8 shadow-lg border-2 border-green-100">
                <div className="text-center mb-8">
                    <div className="flex items-center justify-center mb-4">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                            <FaUser className="w-8 h-8 text-green-600" />
                        </div>
                    </div>
                    <h3 className="text-2xl font-bold text-gray-800 mb-2">
                        {isGroupBooking ? "اطلاعات سرپرست گروه" : "اطلاعات مسافر"}
                    </h3>
                    <p className="text-gray-600">
                        {isGroupBooking
                            ? `اطلاعات سرپرست گروه را برای ${selectedSeats.length} مسافر وارد کنید`
                            : "اطلاعات مسافر را تکمیل کنید"}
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
                                        صندلی‌های انتخاب شده ({selectedSeats.length}
                                        )
                                    </span>
                                </div>
                                <div className="flex flex-wrap justify-center gap-1">
                                    {selectedSeats.map((seat) => (
                                        <span
                                            key={seat.id}
                                            className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs"
                                        >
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
                                    {isGroupBooking
                                        ? "نام و نام خانوادگی سرپرست *"
                                        : "نام و نام خانوادگی مسافر *"}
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
                                    placeholder="07xxxxxxxxx"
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
                                        style={{ zIndex: 99999, width: "100%" }}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="supervisor_email">
                                    ایمیل (اختیاری)
                                </Label>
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

                        {selectedSeats.length > 1 && (
                            <div className="mt-10 border-t border-dashed border-gray-200 pt-8 space-y-6">
                                <div>
                                    <h5 className="text-lg font-semibold text-gray-800 mb-2 flex items-center">
                                        <Users className="w-5 h-5 text-indigo-500 ml-2" />
                                        مسافران همراه
                                    </h5>
                                    <p className="text-sm text-gray-600">
                                        برای هر صندلی اضافی اطلاعات مسافر را وارد کنید تا روی
                                        بلیت ثبت شود.
                                    </p>
                                </div>

                                <div className="space-y-5">
                                    {companionPassengers.map((passenger, index) => (
                                        <div
                                            key={passenger.seat_id}
                                            className="border border-gray-200 rounded-xl bg-gray-50 p-5 shadow-sm"
                                        >
                                            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                                                <div className="flex items-center space-x-2 space-x-reverse">
                                                    <Badge variant="secondary" className="px-3 py-1 text-sm">
                                                        صندلی {passenger.seat_number}
                                                    </Badge>
                                                    <span className="text-sm font-semibold text-gray-700">
                                                        مسافر همراه {index + 1}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                                <div className="space-y-2">
                                                    <Label
                                                        htmlFor={`companion_name_${passenger.seat_id}`}
                                                    >
                                                        نام و نام خانوادگی *
                                                    </Label>
                                                    <Input
                                                        id={`companion_name_${passenger.seat_id}`}
                                                        value={passenger.full_name}
                                                        onChange={(e) =>
                                                            handleCompanionChange(
                                                                passenger.seat_id,
                                                                "full_name",
                                                                e.target.value
                                                            )
                                                        }
                                                        required
                                                        className="h-12"
                                                        placeholder="نام و نام خانوادگی"
                                                    />
                                                </div>

                                                <div className="space-y-2">
                                                    <Label
                                                        htmlFor={`companion_gender_${passenger.seat_id}`}
                                                    >
                                                        جنسیت *
                                                    </Label>
                                                    <Select
                                                        value={passenger.gender}
                                                        onValueChange={(value) =>
                                                            handleCompanionChange(
                                                                passenger.seat_id,
                                                                "gender",
                                                                value
                                                            )
                                                        }
                                                    >
                                                        <SelectValue placeholder="جنسیت را انتخاب کنید" />
                                                        <SelectItem value="male">مرد</SelectItem>
                                                        <SelectItem value="female">زن</SelectItem>
                                                        <SelectItem value="other">سایر</SelectItem>
                                                    </Select>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Contact Information Section */}
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
                        <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center">
                            <FaMapMarkerAlt className="w-5 h-5 text-blue-600 ml-2" />
                         اطلاعات تماس های دیگر (اختیاری)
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
                                        value={
                                            supervisorForm.emergency_contact_name
                                        }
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
                                        placeholder="07xxxxxxxxx"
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
                            disabled={isNextDisabled}
                            className={`px-10 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse ${
                                isNextDisabled
                                    ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                    : "bg-gradient-to-r from-sky-500 to-sky-600 text-white hover:from-sky-600 hover:to-sky-700 hover:scale-105 shadow-lg"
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
    };

    return (
        <AgencyLayout>
            <Head title="صدور بلیت" />

            {/* Portal-based CSS for Persian Date Picker */}
            <style
                dangerouslySetInnerHTML={{
                    __html: `
                    .rmdp-container {
                        z-index: 99999 !important;
                    }
                    .rmdp-calendar {
                        z-index: 99999 !important;
                    }
                `,
                }}
            />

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

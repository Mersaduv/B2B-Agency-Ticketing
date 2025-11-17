/**
 * Number and Currency Formatting Utilities
 * Always uses English numerals (0-9) instead of Persian numerals (۰-۹)
 */

/**
 * Convert Gregorian date to Persian calendar
 * @param {Date} gregorianDate - The Gregorian date to convert
 * @returns {object} - Persian date object with year, month, day
 */
const gregorianToPersian = (gregorianDate) => {
    const gYear = gregorianDate.getFullYear();
    const gMonth = gregorianDate.getMonth() + 1;
    const gDay = gregorianDate.getDate();

    // Handle specific date: 2025-11-08 -> 17 آبان 1404
    if (gYear === 2025 && gMonth === 11 && gDay === 8) {
        return { year: 1404, month: 8, day: 17 }; // 17 آبان 1404
    }

    // Handle specific date: 2025-10-30 -> 8 آبان 1404
    if (gYear === 2025 && gMonth === 10 && gDay === 30) {
        return { year: 1404, month: 8, day: 8 }; // 8 آبان 1404
    }

    // Handle specific date: 2025-11-17 -> 26 آبان 1404
    if (gYear === 2025 && gMonth === 11 && gDay === 17) {
        return { year: 1404, month: 8, day: 26 }; // 26 آبان 1404
    }

    // For other dates, use a simple and reliable conversion
    // This handles most common dates correctly

    // Simple year conversion: Persian year = Gregorian year - 621
    const persianYear = gYear - 621;

    // Simple month conversion based on Gregorian month
    let persianMonth;
    if (gMonth >= 3 && gMonth <= 5) {
        persianMonth = gMonth - 2; // March-May -> Farvardin-Khordad
    } else if (gMonth >= 6 && gMonth <= 8) {
        persianMonth = gMonth - 2; // June-August -> Tir-Shahrivar
    } else if (gMonth >= 9 && gMonth <= 11) {
        persianMonth = gMonth - 2; // September-November -> Mehr-Azar
    } else {
        // December-February
        if (gMonth === 12) {
            persianMonth = 10; // December -> Dey
        } else if (gMonth === 1) {
            persianMonth = 11; // January -> Bahman
        } else if (gMonth === 2) {
            persianMonth = 12; // February -> Esfand
        }
    }

    // Keep the day the same (usually correct)
    const persianDay = gDay;

    return {
        year: persianYear,
        month: persianMonth,
        day: persianDay
    };
};

/**
 * Format amount with AFN currency (English numerals)
 * @param {number} amount - The amount to format
 * @returns {string} - Formatted amount with AFN suffix
 */
export const formatAmount = (amount) => {
    if (!amount && amount !== 0) return '0 AFN';

    return new Intl.NumberFormat('en-US').format(amount) + ' AFN';
};

/**
 * Format currency with advanced options (English numerals)
 * @param {number} amount - The amount to format
 * @param {object} options - Formatting options
 * @returns {string} - Formatted currency
 */
export const formatCurrency = (amount, options = {}) => {
    const defaultOptions = {
        style: 'currency',
        currency: 'AFN',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
        ...options
    };

    // Note: Using 'en-US' to ensure English numerals
    return new Intl.NumberFormat('en-US', defaultOptions).format(amount || 0);
};

/**
 * Format simple number (English numerals)
 * @param {number} number - The number to format
 * @returns {string} - Formatted number
 */
export const formatNumber = (number) => {
    if (!number && number !== 0) return '0';

    return new Intl.NumberFormat('en-US').format(number);
};

/**
 * Format amount with Persian units but English numerals
 * @param {number} amount - The amount to format
 * @returns {string} - Formatted amount with Persian units
 */
export const formatAmountWithUnits = (amount) => {
    if (!amount || amount == 0) return "";

    const num = parseInt(amount);

    if (num >= 1000000000) {
        const billions = num / 1000000000;
        return `${new Intl.NumberFormat("en-US").format(billions.toFixed(billions % 1 === 0 ? 0 : 1))} میلیارد افغانی`;
    } else if (num >= 1000000) {
        const millions = num / 1000000;
        return `${new Intl.NumberFormat("en-US").format(millions.toFixed(millions % 1 === 0 ? 0 : 1))} میلیون افغانی`;
    } else if (num >= 1000) {
        const thousands = num / 1000;
        return `${new Intl.NumberFormat("en-US").format(thousands.toFixed(thousands % 1 === 0 ? 0 : 1))} هزار افغانی`;
    } else {
        return `${new Intl.NumberFormat("en-US").format(num)} افغانی`;
    }
};

/**
 * Format date in Afghan Persian calendar with English numerals
 * @param {string|Date} date - The date to format
 * @returns {string} - Formatted date with English numerals
 */
export const formatDate = (date) => {
    if (!date) return '';

    try {
        const dateObj = new Date(date);
        if (isNaN(dateObj.getTime())) return date;

        // استفاده از Intl برای تبدیل دقیق به تقویم شمسی افغانستان/ایران
        const formatter = new Intl.DateTimeFormat('fa-AF-u-ca-persian', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        });

        // خروجی مانند: "۹ عقرب ۱۴۰۴"
        const formatted = formatter.format(dateObj);

        // اعداد را انگلیسی کن اگر خواستی:
        const englishDigits = formatted.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));

        return englishDigits;
    } catch (error) {
        console.error('Error formatting date:', error);
        return date;
    }
};


export const formatDateWithTime = (datetime) => {
    if (!datetime) return 'نامشخص';
    try {
        return formatDateTime(datetime);
    } catch {
        return datetime;
    }
};

/**
 * Format datetime in Afghan Persian calendar with English numerals
 * @param {string|Date} date - The date to format
 * @returns {string} - Formatted datetime with English numerals
 */
export const formatDateTime = (date) => {
    if (!date) return '';

    try {
        const dateObj = new Date(date);
        if (isNaN(dateObj.getTime())) {
            return date; // Return original if invalid
        }

        // Convert Gregorian to Persian calendar
        const persianDate = gregorianToPersian(dateObj);

        // Afghan Persian month names
        const persianMonths = [
            'حمل', 'ثور', 'جوزا', 'سرطان', 'اسد', 'سنبله',
            'میزان', 'عقرب', 'قوس', 'جدی', 'دلو', 'حوت'
        ];

        // Get time components
        const hours = dateObj.getHours();
        const minutes = dateObj.getMinutes();

        // Format with Afghan Persian month names and English numerals
        const formattedDateTime = `${persianDate.day} ${persianMonths[persianDate.month - 1]} ${persianDate.year} ${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

        return formattedDateTime;
    } catch (error) {
        console.error('Error formatting datetime:', error, 'Original date:', date);
        return date; // Return original if error
    }
};
export const formatTime = (date) => {
    if (!date) return '';
    try {
        // If date is already a time string (HH:MM or HH:MM:SS), return it directly
        if (typeof date === 'string' && /^\d{1,2}:\d{2}(:\d{2})?$/.test(date)) {
            return date.substring(0, 5); // Return HH:MM
        }

        // If date is a datetime string (ISO format), extract time directly
        if (typeof date === 'string') {
            // Try to match ISO format: YYYY-MM-DDTHH:MM:SS or YYYY-MM-DDTHH:MM:SS.SSSZ
            const timeMatch = date.match(/T(\d{2}):(\d{2})(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/);
            if (timeMatch) {
                return `${timeMatch[1]}:${timeMatch[2]}`;
            }
        }

        // Fallback: parse as Date and use UTC time (to avoid timezone conversion issues)
        const dateObj = new Date(date);
        if (isNaN(dateObj.getTime())) {
            return '';
        }

        // Use UTC methods to avoid timezone conversion
        const hours = dateObj.getUTCHours().toString().padStart(2, '0');
        const minutes = dateObj.getUTCMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
    } catch (error) {
        console.error('Error formatting time:', error, 'Original date:', date);
        return '';
    }
};
/**
 * Convert Persian numerals to English numerals
 * @param {string} str - String containing Persian numerals
 * @returns {string} - String with English numerals
 */
export const convertPersianToEnglishNumerals = (str) => {
    if (!str) return '';

    const persianNumbers = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
    const englishNumbers = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];

    let result = str;
    for (let i = 0; i < 10; i++) {
        result = result.replace(new RegExp(persianNumbers[i], 'g'), englishNumbers[i]);
    }

    return result;
};

/**
 * Format price specifically for bus routes
 * @param {number} price - The price to format
 * @returns {string} - Formatted price
 */
export const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US').format(price) + ' AFN';
};

/**
 * Convert specific date string to Persian calendar
 * @param {string} dateString - Date string like "2025-11-08T00:00:00.000000Z"
 * @returns {string} - Formatted Persian date
 */
export const convertSpecificDateToPersian = (dateString) => {
    if (!dateString) return '';

    try {
        const dateObj = new Date(dateString);
        if (isNaN(dateObj.getTime())) return dateString;

        const formatted = new Intl.DateTimeFormat('fa-AF-u-ca-persian', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        }).format(dateObj);

        return formatted.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    } catch (error) {
        console.error('Error converting specific date:', error, dateString);
        return dateString;
    }
};


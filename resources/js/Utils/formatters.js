/**
 * Number and Currency Formatting Utilities
 * Always uses English numerals (0-9) instead of Persian numerals (۰-۹)
 */

const KABUL_TZ = 'Asia/Kabul';

const AFGHAN_MONTHS = [
    'حمل', 'ثور', 'جوزا', 'سرطان', 'اسد', 'سنبله',
    'میزان', 'عقرب', 'قوس', 'جدی', 'دلو', 'حوت',
];

/**
 * Convert Persian/Arabic-Indic digits to English digits
 */
export const convertPersianToEnglishNumerals = (str) => {
    if (str === null || str === undefined) return '';

    return String(str).replace(/[۰-۹٠-٩]/g, (d) => {
        const persian = '۰۱۲۳۴۵۶۷۸۹';
        const arabic = '٠١٢٣٤٥٦٧٨٩';
        const persianIndex = persian.indexOf(d);
        if (persianIndex >= 0) return String(persianIndex);
        const arabicIndex = arabic.indexOf(d);
        return arabicIndex >= 0 ? String(arabicIndex) : d;
    });
};

/**
 * Parse date inputs safely.
 * Date-only strings (YYYY-MM-DD) are anchored at noon Asia/Kabul
 * so timezone shifts do not change the calendar day.
 */
const parseDateInput = (date) => {
    if (!date) return null;
    if (date instanceof Date) {
        return Number.isNaN(date.getTime()) ? null : date;
    }

    if (typeof date === 'string') {
        const trimmed = date.trim();
        if (!trimmed) return null;

        // Pure time values must not be treated as datetimes
        if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(trimmed)) {
            return null;
        }

        if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
            return new Date(`${trimmed}T12:00:00+04:30`);
        }

        // MySQL datetime without timezone: treat as Kabul local
        if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(trimmed)) {
            const normalized = trimmed.replace(' ', 'T');
            return new Date(`${normalized}+04:30`);
        }
    }

    const dateObj = new Date(date);
    return Number.isNaN(dateObj.getTime()) ? null : dateObj;
};

/**
 * Build Afghan Shamsi parts via Intl (fa-AF + persian calendar).
 */
const getAfghanDateParts = (dateObj) => {
    const formatter = new Intl.DateTimeFormat('fa-AF-u-ca-persian', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
        timeZone: KABUL_TZ,
    });

    const parts = formatter.formatToParts(dateObj);
    const read = (type) => {
        const value = parts.find((part) => part.type === type)?.value || '';
        return Number(convertPersianToEnglishNumerals(value));
    };

    return {
        year: read('year'),
        month: read('month'),
        day: read('day'),
    };
};

const getKabulTimeParts = (dateObj) => {
    const formatter = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: KABUL_TZ,
    });
    const parts = formatter.formatToParts(dateObj);
    const hour = parts.find((part) => part.type === 'hour')?.value || '00';
    const minute = parts.find((part) => part.type === 'minute')?.value || '00';
    return { hour, minute };
};

/**
 * Format amount with AFN currency (English numerals)
 */
export const formatAmount = (amount) => {
    if (!amount && amount !== 0) return '0 AFN';

    return new Intl.NumberFormat('en-US').format(amount) + ' AFN';
};

/**
 * Format currency with advanced options (English numerals)
 */
export const formatCurrency = (amount, options = {}) => {
    const defaultOptions = {
        style: 'currency',
        currency: 'AFN',
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
        ...options,
    };

    return new Intl.NumberFormat('en-US', defaultOptions).format(amount || 0);
};

/**
 * Format simple number (English numerals)
 */
export const formatNumber = (number) => {
    if (!number && number !== 0) return '0';

    return new Intl.NumberFormat('en-US').format(number);
};

/**
 * Format amount with Persian units but English numerals
 */
export const formatAmountWithUnits = (amount) => {
    if (!amount || amount == 0) return '';

    const num = parseInt(amount);

    if (num >= 1000000000) {
        const billions = num / 1000000000;
        return `${new Intl.NumberFormat('en-US').format(billions.toFixed(billions % 1 === 0 ? 0 : 1))} میلیارد افغانی`;
    }
    if (num >= 1000000) {
        const millions = num / 1000000;
        return `${new Intl.NumberFormat('en-US').format(millions.toFixed(millions % 1 === 0 ? 0 : 1))} میلیون افغانی`;
    }
    if (num >= 1000) {
        const thousands = num / 1000;
        return `${new Intl.NumberFormat('en-US').format(thousands.toFixed(thousands % 1 === 0 ? 0 : 1))} هزار افغانی`;
    }

    return `${new Intl.NumberFormat('en-US').format(num)} افغانی`;
};

/**
 * Format date in Afghan Persian calendar with English numerals
 * Example: "17 عقرب 1404"
 */
export const formatDate = (date) => {
    if (!date) return '';

    try {
        const dateObj = parseDateInput(date);
        if (!dateObj) return typeof date === 'string' ? date : '';

        const { year, month, day } = getAfghanDateParts(dateObj);
        if (!year || !month || !day) return '';

        const monthName = AFGHAN_MONTHS[month - 1] || '';
        return `${day} ${monthName} ${year}`;
    } catch (error) {
        console.error('Error formatting date:', error);
        return typeof date === 'string' ? date : '';
    }
};

/**
 * Format datetime in Afghan Persian calendar with English numerals
 * Example: "17 عقرب 1404 14:30"
 */
export const formatDateTime = (date) => {
    if (!date) return '';

    try {
        const dateObj = parseDateInput(date);
        if (!dateObj) return typeof date === 'string' ? date : '';

        const { year, month, day } = getAfghanDateParts(dateObj);
        if (!year || !month || !day) return '';

        const { hour, minute } = getKabulTimeParts(dateObj);
        const monthName = AFGHAN_MONTHS[month - 1] || '';

        return `${day} ${monthName} ${year} ${hour}:${minute}`;
    } catch (error) {
        console.error('Error formatting datetime:', error, 'Original date:', date);
        return typeof date === 'string' ? date : '';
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

export const formatTime = (date) => {
    if (!date) return '';
    try {
        if (typeof date === 'string' && /^\d{1,2}:\d{2}(:\d{2})?$/.test(date)) {
            return date.substring(0, 5);
        }

        if (typeof date === 'string') {
            const timeMatch = date.match(/T(\d{2}):(\d{2})(?::\d{2})?(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/);
            if (timeMatch) {
                return `${timeMatch[1]}:${timeMatch[2]}`;
            }
        }

        const dateObj = parseDateInput(date);
        if (!dateObj) return '';

        const { hour, minute } = getKabulTimeParts(dateObj);
        return `${hour}:${minute}`;
    } catch (error) {
        console.error('Error formatting time:', error, 'Original date:', date);
        return '';
    }
};

/**
 * Format price specifically for bus routes
 */
export const formatPrice = (price) => {
    return new Intl.NumberFormat('en-US').format(price) + ' AFN';
};

/**
 * Format departure date + time for lists (Afghan calendar)
 * Example: "17 عقرب 1404 — 14:30"
 */
export const formatDeparture = (date, time) => {
    const d = formatDate(date);
    const t = formatTime(time);
    if (d && t) return `${d} — ${t}`;
    return d || t || '';
};

/**
 * Convert specific date string to Persian calendar
 */
export const convertSpecificDateToPersian = (dateString) => {
    return formatDate(dateString);
};

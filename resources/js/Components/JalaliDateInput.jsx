import DatePicker from 'react-multi-date-picker';
import DateObject from 'react-date-object';
import persian from 'react-date-object/calendars/persian';
import gregorian from 'react-date-object/calendars/gregorian';

/** Afghan Shamsi month names (Solar Hijri used in Afghanistan) */
export const afghanPersianLocale = {
    name: 'afghan_persian',
    months: [
        ['حمل', 'حمل'],
        ['ثور', 'ثور'],
        ['جوزا', 'جوزا'],
        ['سرطان', 'سرطان'],
        ['اسد', 'اسد'],
        ['سنبله', 'سنبله'],
        ['میزان', 'میزان'],
        ['عقرب', 'عقرب'],
        ['قوس', 'قوس'],
        ['جدی', 'جدی'],
        ['دلو', 'دلو'],
        ['حوت', 'حوت'],
    ],
    weekDays: [
        ['شنبه', 'ش'],
        ['یکشنبه', 'ی'],
        ['دوشنبه', 'د'],
        ['سه‌شنبه', 'س'],
        ['چهارشنبه', 'چ'],
        ['پنجشنبه', 'پ'],
        ['جمعه', 'ج'],
    ],
    digits: ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
    meridiems: [
        ['قبل از ظهر', 'ق.ظ'],
        ['بعد از ظهر', 'ب.ظ'],
    ],
};

const DEFAULT_INPUT_CLASS =
    'w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm text-right ' +
    'focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent ' +
    'hover:border-gray-400 cursor-pointer';

/**
 * Convert picker value → Gregorian YYYY-MM-DD for backend.
 */
export function toGregorianDateString(value) {
    if (!value) return '';
    try {
        let obj = value;
        if (!(obj instanceof DateObject)) {
            if (value instanceof Date) {
                obj = new DateObject(value);
            } else if (typeof value === 'object' && typeof value.toDate === 'function') {
                obj = new DateObject(value.toDate());
            } else {
                return '';
            }
        }
        const g = obj.convert(gregorian);
        const y = g.year;
        const m = String(g.month.number).padStart(2, '0');
        const d = String(g.day).padStart(2, '0');
        return `${y}-${m}-${d}`;
    } catch {
        return '';
    }
}

/**
 * Parse Gregorian YYYY-MM-DD → Persian DateObject for the picker.
 */
export function fromGregorianDateString(str) {
    if (!str || typeof str !== 'string') return null;
    const trimmed = str.trim();
    if (!/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return null;
    try {
        const dateOnly = trimmed.slice(0, 10);
        return new DateObject({
            date: dateOnly,
            format: 'YYYY-MM-DD',
            calendar: gregorian,
        }).convert(persian, afghanPersianLocale);
    } catch {
        return null;
    }
}

/**
 * Shamsi date input — UI Jalali, value/onChange Gregorian YYYY-MM-DD.
 */
export default function JalaliDateInput({
    value = '',
    onChange,
    placeholder = 'انتخاب تاریخ',
    minDate = null,
    maxDate = null,
    disabled = false,
    className = 'w-full',
    inputClass = DEFAULT_INPUT_CLASS,
    portal = true,
    id,
    title,
}) {
    const handleChange = (date) => {
        if (!onChange) return;
        onChange(date ? toGregorianDateString(date) : '');
    };

    return (
        <DatePicker
            id={id}
            portal={portal}
            value={fromGregorianDateString(value)}
            onChange={handleChange}
            calendar={persian}
            locale={afghanPersianLocale}
            calendarPosition="bottom-center"
            className={className}
            inputClass={inputClass}
            placeholder={placeholder}
            title={title || placeholder}
            format="YYYY/MM/DD"
            editable={false}
            disabled={disabled}
            showOtherDays
            highlightToday
            minDate={minDate ? fromGregorianDateString(minDate) : undefined}
            maxDate={maxDate ? fromGregorianDateString(maxDate) : undefined}
            containerStyle={{ width: '100%' }}
            style={{ width: '100%', zIndex: 99999 }}
        />
    );
}

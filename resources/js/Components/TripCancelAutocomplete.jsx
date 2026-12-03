import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { FaBus, FaCalendarAlt, FaClock, FaSearch, FaTimes, FaUsers } from 'react-icons/fa';
import { formatDate, formatTime } from '@/Utils/formatters';
import { csrfHeaders } from '@/Utils/csrf';

function buildTripLabel(trip) {
    if (!trip) return '';
    if (trip.label) return trip.label;
    const origin = trip.route?.origin_city?.name || trip.route?.originCity?.name;
    const destination = trip.route?.destination_city?.name || trip.route?.destinationCity?.name;
    return [
        origin && destination ? `${origin} ← ${destination}` : null,
        trip.departure_date ? formatDate(trip.departure_date) : null,
        trip.departure_time ? formatTime(trip.departure_time) : null,
        trip.bus_number ? `اتوبوس ${trip.bus_number}` : null,
        trip.trip_code,
    ].filter(Boolean).join(' | ');
}

function normalizeTrip(trip) {
    if (!trip) return null;
    return {
        ...trip,
        label: buildTripLabel(trip),
        route: {
            ...trip.route,
            origin_city: trip.route?.origin_city || trip.route?.originCity || null,
            destination_city: trip.route?.destination_city || trip.route?.destinationCity || null,
        },
    };
}

/**
 * Autocomplete حرفه‌ای انتخاب سفر برای لغو — جستجوی debounce + abort + کیبورد.
 */
export default function TripCancelAutocomplete({
    initialOptions = [],
    value = null,
    onChange,
    disabled = false,
    placeholder = 'جستجوی مسیر، تاریخ، کد سفر، اتوبوس...',
}) {
    const listboxId = useId();
    const containerRef = useRef(null);
    const inputRef = useRef(null);
    const optionRefs = useRef([]);
    const abortRef = useRef(null);
    const debounceRef = useRef(null);
    const requestSeq = useRef(0);

    const seedOptions = useMemo(
        () => (initialOptions || []).map(normalizeTrip).filter(Boolean),
        [initialOptions]
    );

    const [query, setQuery] = useState(() => (value ? buildTripLabel(value) : ''));
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [options, setOptions] = useState(seedOptions);
    const [highlight, setHighlight] = useState(0);
    const [selected, setSelected] = useState(() => normalizeTrip(value));

    useEffect(() => {
        setOptions(seedOptions);
    }, [seedOptions]);

    useEffect(() => {
        const next = normalizeTrip(value);
        setSelected(next);
        if (next) {
            setQuery(buildTripLabel(next));
        } else if (!open) {
            setQuery('');
        }
    }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

    const runSearch = useCallback(async (term) => {
        const seq = ++requestSeq.current;
        if (abortRef.current) {
            abortRef.current.abort();
        }
        const controller = new AbortController();
        abortRef.current = controller;

        const trimmed = term.trim();
        if (!trimmed) {
            setOptions(seedOptions);
            setLoading(false);
            setHighlight(0);
            return;
        }

        // فیلتر محلی فوری روی seed برای حس سرعت
        const localNeedle = trimmed.toLowerCase();
        const localHits = seedOptions.filter((trip) => {
            const blob = (trip.search_blob || buildTripLabel(trip)).toLowerCase();
            return localNeedle.split(/\s+/).every((token) => blob.includes(token));
        });
        if (localHits.length > 0) {
            setOptions(localHits.slice(0, 20));
        }

        setLoading(true);
        try {
            const url = route('transport.trips.cancel.search', { q: trimmed, limit: 25 });
            const response = await fetch(url, {
                method: 'GET',
                headers: csrfHeaders({
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                }),
                credentials: 'same-origin',
                signal: controller.signal,
            });

            if (!response.ok) {
                throw new Error('search failed');
            }

            const payload = await response.json();
            if (seq !== requestSeq.current) return;

            const remote = (payload.data || []).map(normalizeTrip).filter(Boolean);
            setOptions(remote.length > 0 ? remote : localHits);
            setHighlight(0);
        } catch (error) {
            if (error?.name === 'AbortError') return;
            if (seq !== requestSeq.current) return;
            setOptions(localHits);
        } finally {
            if (seq === requestSeq.current) {
                setLoading(false);
            }
        }
    }, [seedOptions]);

    const scheduleSearch = useCallback((term) => {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
        }
        debounceRef.current = setTimeout(() => {
            runSearch(term);
        }, 180);
    }, [runSearch]);

    useEffect(() => () => {
        if (debounceRef.current) clearTimeout(debounceRef.current);
        if (abortRef.current) abortRef.current.abort();
    }, []);

    useEffect(() => {
        const onPointerDown = (event) => {
            if (!containerRef.current?.contains(event.target)) {
                setOpen(false);
                if (selected) {
                    setQuery(buildTripLabel(selected));
                }
            }
        };
        document.addEventListener('mousedown', onPointerDown);
        return () => document.removeEventListener('mousedown', onPointerDown);
    }, [selected]);

    useEffect(() => {
        if (highlight >= 0 && optionRefs.current[highlight]) {
            optionRefs.current[highlight].scrollIntoView({ block: 'nearest' });
        }
    }, [highlight]);

    const selectTrip = (trip) => {
        const normalized = normalizeTrip(trip);
        setSelected(normalized);
        setQuery(buildTripLabel(normalized));
        setOpen(false);
        setHighlight(0);
        onChange?.(normalized);
        inputRef.current?.blur();
    };

    const clearSelection = () => {
        setSelected(null);
        setQuery('');
        setOptions(seedOptions);
        setOpen(true);
        setHighlight(0);
        onChange?.(null);
        inputRef.current?.focus();
    };

    const handleInputChange = (event) => {
        const next = event.target.value;
        setQuery(next);
        setOpen(true);
        if (selected && buildTripLabel(selected) !== next) {
            setSelected(null);
            onChange?.(null);
        }
        scheduleSearch(next);
    };

    const handleKeyDown = (event) => {
        if (disabled) return;

        if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
            event.preventDefault();
            setOpen(true);
            scheduleSearch(query);
            return;
        }

        if (!open) {
            if (event.key === 'Enter') {
                event.preventDefault();
                setOpen(true);
                scheduleSearch(query);
            }
            return;
        }

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setHighlight((prev) => (prev + 1) % Math.max(options.length, 1));
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setHighlight((prev) => (prev <= 0 ? Math.max(options.length - 1, 0) : prev - 1));
        } else if (event.key === 'Enter') {
            event.preventDefault();
            if (options[highlight]) {
                selectTrip(options[highlight]);
            }
        } else if (event.key === 'Escape') {
            event.preventDefault();
            setOpen(false);
            if (selected) {
                setQuery(buildTripLabel(selected));
            }
        }
    };

    return (
        <div ref={containerRef} className="relative" dir="rtl">
            <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-gray-400">
                    <FaSearch className="h-4 w-4" />
                </div>
                <input
                    ref={inputRef}
                    type="text"
                    role="combobox"
                    aria-expanded={open}
                    aria-controls={listboxId}
                    aria-autocomplete="list"
                    aria-activedescendant={open && options[highlight] ? `${listboxId}-opt-${highlight}` : undefined}
                    value={query}
                    disabled={disabled}
                    placeholder={placeholder}
                    onChange={handleInputChange}
                    onFocus={() => {
                        setOpen(true);
                        if (!query.trim()) {
                            setOptions(seedOptions);
                        } else {
                            scheduleSearch(query);
                        }
                    }}
                    onKeyDown={handleKeyDown}
                    className={`w-full rounded-xl border bg-white py-3.5 pr-11 text-sm text-gray-900 shadow-sm transition
                        placeholder:text-gray-400
                        focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/30
                        ${disabled ? 'cursor-not-allowed bg-gray-50 text-gray-500' : 'hover:border-gray-400'}
                        ${selected || query ? 'pl-11' : 'pl-4'}
                        ${open ? 'border-red-400' : 'border-gray-300'}`}
                    autoComplete="off"
                    spellCheck={false}
                />
                {(selected || query) && !disabled && (
                    <button
                        type="button"
                        onClick={clearSelection}
                        className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-gray-400 hover:text-gray-700"
                        aria-label="پاک کردن انتخاب"
                    >
                        <FaTimes className="h-4 w-4" />
                    </button>
                )}
            </div>

            {open && (
                <div
                    id={listboxId}
                    role="listbox"
                    className="absolute z-[10000] mt-1.5 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl"
                >
                    <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-3 py-2 text-[11px] text-gray-500">
                        <span>
                            {loading ? 'در حال جستجو...' : `${options.length} نتیجه`}
                        </span>
                        <span>↑↓ حرکت · Enter انتخاب · Esc بستن</span>
                    </div>

                    <div className="max-h-80 overflow-y-auto overscroll-contain">
                        {loading && options.length === 0 ? (
                            <div className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-gray-500">
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-red-600" />
                                در حال بارگذاری سفرها...
                            </div>
                        ) : options.length === 0 ? (
                            <div className="px-4 py-8 text-center text-sm text-gray-500">
                                سفری پیدا نشد. مسیر، تاریخ، کد سفر یا شماره اتوبوس را امتحان کنید.
                            </div>
                        ) : (
                            options.map((trip, index) => {
                                const origin = trip.route?.origin_city?.name;
                                const destination = trip.route?.destination_city?.name;
                                const active = index === highlight;
                                const isSelected = selected?.id === trip.id;

                                return (
                                    <button
                                        key={trip.id}
                                        id={`${listboxId}-opt-${index}`}
                                        ref={(el) => { optionRefs.current[index] = el; }}
                                        type="button"
                                        role="option"
                                        aria-selected={isSelected}
                                        onMouseEnter={() => setHighlight(index)}
                                        onClick={() => selectTrip(trip)}
                                        className={`w-full border-b border-gray-50 px-3.5 py-3 text-right transition-colors last:border-0
                                            ${active ? 'bg-red-50' : 'bg-white hover:bg-gray-50'}
                                            ${isSelected ? 'ring-1 ring-inset ring-red-200' : ''}`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="truncate text-sm font-semibold text-gray-900">
                                                        {origin || '—'} ← {destination || '—'}
                                                    </span>
                                                    {trip.is_recurring && (
                                                        <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-purple-700">
                                                            همیشگی
                                                        </span>
                                                    )}
                                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                                                        {trip.status_label || trip.status}
                                                    </span>
                                                </div>
                                                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500">
                                                    <span className="inline-flex items-center gap-1">
                                                        <FaCalendarAlt className="h-3 w-3" />
                                                        {trip.departure_date ? formatDate(trip.departure_date) : '—'}
                                                    </span>
                                                    <span className="inline-flex items-center gap-1">
                                                        <FaClock className="h-3 w-3" />
                                                        {trip.departure_time ? formatTime(trip.departure_time) : '—'}
                                                        {trip.arrival_time ? ` – ${formatTime(trip.arrival_time)}` : ''}
                                                    </span>
                                                    <span className="inline-flex items-center gap-1">
                                                        <FaBus className="h-3 w-3" />
                                                        {trip.bus_number || '—'}
                                                        {trip.bus_type ? ` · ${trip.bus_type}` : ''}
                                                    </span>
                                                    <span className="inline-flex items-center gap-1">
                                                        <FaUsers className="h-3 w-3" />
                                                        {trip.available_seats ?? 0}/{trip.total_seats ?? 0}
                                                        {typeof trip.occupancy_rate === 'number' ? ` · ${trip.occupancy_rate}%` : ''}
                                                    </span>
                                                </div>
                                                <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-gray-400">
                                                    {trip.trip_code && <span className="font-mono">{trip.trip_code}</span>}
                                                    {trip.bookings_count > 0 ? (
                                                        <span className="font-medium text-amber-700">
                                                            {trip.bookings_count} رزرو فعال
                                                        </span>
                                                    ) : (
                                                        <span>بدون رزرو فعال</span>
                                                    )}
                                                </div>
                                            </div>
                                            {isSelected && (
                                                <span className="mt-0.5 text-xs font-bold text-red-600">✓</span>
                                            )}
                                        </div>
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

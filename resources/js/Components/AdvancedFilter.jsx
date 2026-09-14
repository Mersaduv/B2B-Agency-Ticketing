import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FaFilter, FaSearch, FaTimes } from 'react-icons/fa';

/**
 * نوار جستجو + دکمه فیلتر با پنل کشویی هوشمند (مشابه لیست آژانس‌ها)
 *
 * @param {Object} props
 * @param {string} [props.searchValue] - مقدار جستجو (اگر تعریف شود، input جستجو نمایش داده می‌شود)
 * @param {Function} [props.onSearchChange] - تغییر جستجو؛ هم event و هم string را می‌پذیرد
 * @param {string} [props.searchPlaceholder]
 * @param {boolean} [props.showSearch] - اجبار به نمایش/مخفی کردن جستجو
 * @param {React.ReactNode} props.children - فیلدهای فیلتر داخل پنل
 * @param {Function} props.onReset - پاک کردن فیلترها (جستجو معمولاً جداگانه خالی می‌شود)
 * @param {number} [props.resultCount]
 * @param {number} [props.activeCount] - تعداد فیلترهای فعال (غیر از جستجو)
 * @param {string} [props.className]
 * @param {string} [props.resetLabel]
 */
export default function AdvancedFilter({
    searchValue,
    onSearchChange,
    searchPlaceholder = 'جستجو...',
    showSearch,
    children,
    onReset,
    resultCount = 0,
    activeCount = 0,
    className = '',
    resetLabel = 'پاک کردن',
}) {
    const [open, setOpen] = useState(false);
    const [panelStyle, setPanelStyle] = useState({});
    const buttonRef = useRef(null);
    const panelRef = useRef(null);

    const hasSearch =
        typeof showSearch === 'boolean'
            ? showSearch
            : searchValue !== undefined && typeof onSearchChange === 'function';

    const handleSearchChange = (e) => {
        if (!onSearchChange) return;
        onSearchChange(e.target.value);
    };

    const calculatePosition = () => {
        const button = buttonRef.current;
        if (!button) return;

        const rect = button.getBoundingClientRect();
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const margin = 12;
        const gap = 8;
        const isMobile = viewportWidth < 640;
        const preferredWidth = isMobile
            ? Math.min(viewportWidth - margin * 2, viewportWidth - 24)
            : 340;

        const panel = panelRef.current;
        const measuredHeight = panel?.scrollHeight || 320;
        const estimatedHeight = Math.min(measuredHeight, viewportHeight - margin * 2);

        let width = preferredWidth;
        let left;

        if (isMobile) {
            left = Math.max(margin, (viewportWidth - width) / 2);
        } else {
            left = rect.right - width;
            if (left < margin) left = margin;
            if (left + width > viewportWidth - margin) {
                left = Math.max(margin, viewportWidth - margin - width);
            }
        }

        const spaceBelow = viewportHeight - rect.bottom - gap - margin;
        const spaceAbove = rect.top - gap - margin;
        const openAbove = spaceBelow < estimatedHeight && spaceAbove > spaceBelow;

        let top;
        let maxHeight;

        if (openAbove) {
            maxHeight = Math.max(140, Math.min(estimatedHeight, spaceAbove));
            top = Math.max(margin, rect.top - gap - maxHeight);
        } else {
            maxHeight = Math.max(140, Math.min(estimatedHeight, spaceBelow));
            top = rect.bottom + gap;
            if (top + maxHeight > viewportHeight - margin) {
                maxHeight = Math.max(140, viewportHeight - margin - top);
            }
        }

        setPanelStyle({
            position: 'fixed',
            top: `${top}px`,
            left: `${left}px`,
            width: `${width}px`,
            maxHeight: `${maxHeight}px`,
            zIndex: 9998,
        });
    };

    useEffect(() => {
        if (!open) return;

        calculatePosition();
        const raf = requestAnimationFrame(() => calculatePosition());

        const handleReposition = () => calculatePosition();
        window.addEventListener('resize', handleReposition);
        window.addEventListener('scroll', handleReposition, true);

        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', handleReposition);
            window.removeEventListener('scroll', handleReposition, true);
        };
    }, [open, children, activeCount, resultCount]);

    useEffect(() => {
        if (!open) return;

        const handleClickOutside = (event) => {
            if (
                panelRef.current &&
                !panelRef.current.contains(event.target) &&
                buttonRef.current &&
                !buttonRef.current.contains(event.target)
            ) {
                setOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === 'Escape') setOpen(false);
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [open]);

    return (
        <div className={`mb-6 ${className}`}>
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
                {hasSearch && (
                    <div className="relative flex-1 group">
                        <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                            <FaSearch className="h-5 w-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                        </div>
                        <input
                            type="text"
                            value={searchValue ?? ''}
                            onChange={handleSearchChange}
                            placeholder={searchPlaceholder}
                            className="w-full pr-12 pl-4 py-4 text-base border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 shadow-sm"
                        />
                    </div>
                )}

                <div className={`shrink-0 ${hasSearch ? '' : 'w-full sm:w-auto'}`}>
                    <button
                        ref={buttonRef}
                        type="button"
                        onClick={() => setOpen((prev) => !prev)}
                        className={`inline-flex w-full sm:w-auto items-center justify-center gap-2 px-5 py-4 rounded-xl border transition-all duration-200 shadow-sm ${
                            open || activeCount > 0
                                ? 'bg-blue-50 border-blue-300 text-blue-700'
                                : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400'
                        }`}
                    >
                        <FaFilter className="h-4 w-4" />
                        <span className="font-medium">فیلترها</span>
                        {activeCount > 0 && (
                            <span className="inline-flex items-center justify-center min-w-[1.25rem] h-5 px-1.5 text-xs font-semibold text-white bg-blue-600 rounded-full">
                                {activeCount}
                            </span>
                        )}
                    </button>
                </div>
            </div>

            {open &&
                createPortal(
                    <div
                        ref={panelRef}
                        dir="rtl"
                        style={panelStyle}
                        className="bg-white rounded-xl shadow-xl border border-gray-200 overflow-y-auto overscroll-contain"
                    >
                        <div className="p-4">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-sm font-semibold text-gray-900">فیلترها</h3>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                                    title="بستن"
                                >
                                    <FaTimes className="h-3.5 w-3.5" />
                                </button>
                            </div>

                            <div className="space-y-4 advanced-filter-panel">{children}</div>

                            <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={onReset}
                                    className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
                                >
                                    {resetLabel}
                                </button>
                                <span className="text-xs text-gray-500">{resultCount || 0} نتیجه</span>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </div>
    );
}

import { useEffect, useRef } from 'react';

/**
 * Custom hook برای اعمال فیلترها با debounce و جلوگیری از اعمال در اولین رندر
 *
 * @param {Function} callback - تابعی که باید با debounce اجرا شود
 * @param {Array} dependencies - آرایه dependency ها
 * @param {number} delay - تاخیر debounce به میلی‌ثانیه (پیش‌فرض: 500)
 */
export default function useFilterDebounce(callback, dependencies, delay = 500) {
    const isFirstRender = useRef(true);

    useEffect(() => {
        // Skip first render to prevent applying empty filters on page load
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timeoutId = setTimeout(() => {
            callback();
        }, delay);

        return () => clearTimeout(timeoutId);
    }, dependencies);
}


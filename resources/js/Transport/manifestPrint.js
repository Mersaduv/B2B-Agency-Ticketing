import { formatDateWithTime, formatDate, formatTime } from '@/Utils/formatters';

document.addEventListener('DOMContentLoaded', () => {
    const wrapper = document.querySelector('[data-manifest-meta]');
    if (!wrapper) {
        return;
    }

    const generatedAt = wrapper.getAttribute('data-generated-at');
    const departureDate = wrapper.getAttribute('data-departure-date');
    const departureTime = wrapper.getAttribute('data-departure-time');

    const generatedEl = document.querySelector('[data-manifest-field="generated_at"]');
    if (generatedEl) {
        generatedEl.textContent = generatedAt ? formatDateWithTime(generatedAt) : 'نامشخص';
    }

    const departureDateEl = document.querySelector('[data-manifest-field="departure_date"]');
    if (departureDateEl) {
        departureDateEl.textContent = departureDate ? formatDate(departureDate) : 'نامشخص';
    }

    const departureTimeEl = document.querySelector('[data-manifest-field="departure_time"]');
    if (departureTimeEl) {
        if (departureDate && departureTime) {
            const timeIncludesDate = /(\d{4}-\d{2}-\d{2}|T\d{2}:\d{2})/.test(departureTime);
            const combined = timeIncludesDate ? departureTime.trim() : `${departureDate} ${departureTime}`.trim();
            const fullFormatted = formatDateWithTime(combined);
            const parts = fullFormatted.split(' ');
            departureTimeEl.textContent = parts[parts.length - 1] ?? fullFormatted;
        } else if (departureTime) {
            departureTimeEl.textContent = formatTime(departureTime);
        } else if (departureDate) {
            const fullFormatted = formatDateWithTime(departureDate);
            const parts = fullFormatted.split(' ');
            departureTimeEl.textContent = parts[parts.length - 1] ?? fullFormatted;
        } else {
            departureTimeEl.textContent = 'نامشخص';
        }
    }
});

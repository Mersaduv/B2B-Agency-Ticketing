export const CHART_COLORS = [
    '#0369a1',
    '#059669',
    '#d97706',
    '#e11d48',
    '#7c3aed',
    '#0f766e',
    '#64748b',
    '#b45309',
];

export const SERIES = {
    revenue: '#0369a1',
    tickets: '#059669',
    pending: '#d97706',
    cancelled: '#e11d48',
    hold: '#7c3aed',
    free: '#64748b',
    blocked: '#b91c1c',
    paid: '#0f766e',
};

export const PIE_STATUS_COLORS = {
    confirmed: '#059669',
    completed: '#0f766e',
    pending: '#d97706',
    cancelled: '#e11d48',
    paid: '#0f766e',
    booked: '#0369a1',
    hold: '#7c3aed',
    free: '#94a3b8',
    blocked: '#b91c1c',
    approved: '#059669',
    under_review: '#d97706',
    rejected: '#e11d48',
};

export function colorFor(key, index = 0) {
    return PIE_STATUS_COLORS[key] || CHART_COLORS[index % CHART_COLORS.length];
}

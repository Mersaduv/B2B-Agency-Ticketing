export const TICKET_STATUS_LABELS = {
    open: 'باز',
    in_progress: 'در حال بررسی',
    answered: 'پاسخ‌داده‌شده',
    closed: 'بسته‌شده',
};

export const TICKET_STATUS_VARIANTS = {
    open: 'warning',
    in_progress: 'default',
    answered: 'success',
    closed: 'secondary',
};

export const TICKET_PRIORITY_LABELS = {
    low: 'کم',
    normal: 'معمولی',
    high: 'فوری',
};

export const TICKET_CATEGORY_LABELS = {
    general: 'عمومی',
    booking: 'رزرو و بلیت',
    wallet: 'کیف پول',
    settlement: 'تسویه',
    inventory: 'موجودی',
    technical: 'فنی',
    other: 'سایر',
};

export const TICKET_PANEL_LABELS = {
    agency: 'آژانس',
    transport: 'حمل‌ونقل',
};

export function getTicketStatusLabel(status) {
    return TICKET_STATUS_LABELS[status] || status;
}

export function getTicketPriorityLabel(priority) {
    return TICKET_PRIORITY_LABELS[priority] || priority;
}

export function getTicketCategoryLabel(category) {
    return TICKET_CATEGORY_LABELS[category] || category;
}

export function getTicketPanelLabel(panel) {
    return TICKET_PANEL_LABELS[panel] || panel;
}

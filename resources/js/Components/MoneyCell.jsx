import { formatCurrency } from '@/Utils/formatters';

/** Shared class for monetary <td> cells in RTL tables */
export const MONEY_TD_CLASS = 'p-3 text-right tabular-nums whitespace-nowrap';

/**
 * Amount cell for data tables — RTL direction, right-aligned, tabular figures.
 */
export default function MoneyCell({
    value,
    children,
    className = '',
    as: Tag = 'td',
    strong = false,
    title,
}) {
    const padding = Tag === 'td' || Tag === 'th' ? '' : '';
    const classes = [
        Tag === 'td' ? 'p-3' : '',
        Tag === 'th' ? 'p-3 font-semibold text-gray-700' : '',
        'text-right tabular-nums whitespace-nowrap',
        strong ? 'font-semibold' : '',
        className,
        padding,
    ]
        .filter(Boolean)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();

    return (
        <Tag dir="rtl" className={classes} title={title}>
            {children ?? formatCurrency(value ?? 0)}
        </Tag>
    );
}

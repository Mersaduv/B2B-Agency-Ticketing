import { Link } from '@inertiajs/react';

const VARIANTS = {
    default: 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100',
    primary: 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100',
    danger: 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100',
    warning: 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100',
};

const BASE =
    'inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed';

export function RowAction({
    href,
    onClick,
    icon: Icon,
    label,
    variant = 'default',
    title,
    type = 'button',
    className = '',
    ...props
}) {
    const classes = `${BASE} ${VARIANTS[variant] || VARIANTS.default} ${className}`;
    const content = (
        <>
            {Icon ? <Icon className="h-3.5 w-3.5 shrink-0" /> : null}
            {label ? <span>{label}</span> : null}
        </>
    );

    if (href) {
        return (
            <Link href={href} className={classes} title={title || label} {...props}>
                {content}
            </Link>
        );
    }

    return (
        <button type={type} onClick={onClick} className={classes} title={title || label} {...props}>
            {content}
        </button>
    );
}

export default function TableRowActions({ children, className = '' }) {
    return (
        <div className={`inline-flex items-center gap-1.5 flex-wrap justify-start ${className}`}>
            {children}
        </div>
    );
}

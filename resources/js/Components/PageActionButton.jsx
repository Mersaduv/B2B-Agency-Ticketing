import { Link } from '@inertiajs/react';

const VARIANTS = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
    secondary: 'bg-sky-600 text-white hover:bg-sky-700 focus:ring-sky-500',
    outline: 'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:ring-blue-500',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
};

const BASE = 'inline-flex items-center justify-center px-4 py-2 rounded-lg text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';

export default function PageActionButton({
    href,
    onClick,
    icon: Icon,
    variant = 'primary',
    type = 'button',
    native = false,
    className = '',
    children,
    ...props
}) {
    const classes = `${BASE} ${VARIANTS[variant] || VARIANTS.primary} ${className}`;

    const content = (
        <>
            {Icon && <Icon className="w-4 h-4 ml-2 shrink-0" />}
            {children}
        </>
    );

    if (href) {
        if (native) {
            return (
                <a href={href} className={classes} {...props}>
                    {content}
                </a>
            );
        }

        return (
            <Link href={href} className={classes} {...props}>
                {content}
            </Link>
        );
    }

    return (
        <button type={type} onClick={onClick} className={classes} {...props}>
            {content}
        </button>
    );
}

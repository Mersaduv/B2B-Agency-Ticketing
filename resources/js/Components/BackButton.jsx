import { Link } from "@inertiajs/react";
import { FaArrowRight } from "react-icons/fa";

export default function BackButton({
    href,
    label = "بازگشت",
    className = "",
    showIcon = true,
    variant = "default" // default, primary, secondary
}) {
    const baseClasses = `
        group inline-flex items-center gap-2 px-5 py-2.5
        text-sm font-semibold
        border rounded-xl shadow-sm
        transition-all duration-300 ease-in-out
        hover:shadow-md active:scale-95
    `;

    const variantClasses = {
        default: `
            text-gray-700
            bg-gradient-to-r from-gray-50 to-white
            border-gray-200
            hover:from-gray-100 hover:to-gray-50
            hover:text-gray-900
        `,
        primary: `
            text-white
            bg-gradient-to-r from-blue-600 to-blue-700
            border-blue-600
            hover:from-blue-700 hover:to-blue-800
            hover:text-white
        `,
        secondary: `
            text-gray-600
            bg-gradient-to-r from-gray-100 to-gray-200
            border-gray-300
            hover:from-gray-200 hover:to-gray-300
            hover:text-gray-800
        `
    };

    const iconClasses = `
        w-4 h-4
        transition-transform duration-300
        group-hover:translate-x-1
        ${variant === 'default' ? 'text-gray-500 group-hover:text-gray-700' : ''}
        ${variant === 'primary' ? 'text-white' : ''}
        ${variant === 'secondary' ? 'text-gray-500 group-hover:text-gray-700' : ''}
    `;

    return (
        <Link
            href={href}
            className={`${baseClasses} ${variantClasses[variant]} ${className}`}
        >
            {showIcon && (
                <FaArrowRight className={iconClasses} />
            )}
            <span>{label}</span>
        </Link>
    );
}

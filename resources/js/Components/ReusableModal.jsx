import { Fragment, useEffect } from 'react';
import { createPortal } from 'react-dom';

const ReusableModal = ({
    isOpen,
    onClose,
    title,
    children,
    type = 'default', // 'success', 'error', 'warning', 'info', 'default'
    size = 'md', // 'sm', 'md', 'lg', 'xl'
    showCloseButton = true,
    closeOnBackdrop = true,
    className = '',
    showHeader = true,
}) => {
    useEffect(() => {
        const handleEscape = (event) => {
            if (event.key === 'Escape' && isOpen) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = '';
        };
    }, [isOpen, onClose]);

    if (!isOpen) {
        return null;
    }

    const getTypeStyles = () => {
        switch (type) {
            case 'success':
                return {
                    icon: (
                        <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    ),
                    iconBg: 'bg-green-100',
                    borderColor: 'border-green-200',
                    titleColor: 'text-green-800',
                };
            case 'error':
                return {
                    icon: (
                        <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    ),
                    iconBg: 'bg-red-100',
                    borderColor: 'border-red-200',
                    titleColor: 'text-red-800',
                };
            case 'warning':
                return {
                    icon: (
                        <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                    ),
                    iconBg: 'bg-yellow-100',
                    borderColor: 'border-yellow-200',
                    titleColor: 'text-yellow-800',
                };
            case 'info':
                return {
                    icon: (
                        <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    ),
                    iconBg: 'bg-blue-100',
                    borderColor: 'border-blue-200',
                    titleColor: 'text-blue-800',
                };
            default:
                return {
                    icon: null,
                    iconBg: 'bg-gray-100',
                    borderColor: 'border-gray-200',
                    titleColor: 'text-gray-800',
                };
        }
    };

    const getSizeStyles = () => {
        switch (size) {
            case 'sm':
                return 'max-w-md';
            case 'md':
                return 'max-w-xl';
            case 'lg':
                return 'max-w-3xl';
            case 'xl':
                return 'max-w-5xl';
            default:
                return 'max-w-xl';
        }
    };

    const typeStyles = getTypeStyles();
    const sizeStyles = getSizeStyles();

    const handleBackdropClick = (event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) {
            onClose();
        }
    };

    const modalContent = (
        <div className="fixed inset-0 z-[1000]" role="dialog" aria-modal="true">
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-[1px]"
                onClick={handleBackdropClick}
            />
            <div className="absolute inset-0 flex items-center justify-center">
                <div
                    className={`relative mx-4 sm:mx-6 my-6 sm:my-10 w-full ${sizeStyles} ${className}`}
                >
                    <div className={`flex h-full max-h-[92vh] flex-col overflow-hidden rounded-2xl border bg-white shadow-2xl`}>
                        {showHeader && (
                            <div className={`flex items-start justify-between gap-4 border-b px-6 py-5 ${typeStyles.borderColor}`}>
                            <div className="flex items-center gap-3">
                                {typeStyles.icon && (
                                    <div className={`p-2 rounded-full ${typeStyles.iconBg}`}>
                                        {typeStyles.icon}
                                    </div>
                                )}
                                <h3 className={`text-lg font-semibold ${typeStyles.titleColor}`}>
                                    {title}
                                </h3>
                            </div>
                            {showCloseButton && (
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="rounded-full p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
                                >
                                    <span className="sr-only">بستن</span>
                                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            )}
                        </div>
                       )}

                        {/* content */}
                        <div className="overflow-y-auto px-6 py-5">
                            {children}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    return createPortal(<Fragment>{modalContent}</Fragment>, document.body);
};

export default ReusableModal;

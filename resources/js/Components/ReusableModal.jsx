import { useEffect } from 'react';

const ReusableModal = ({
    isOpen,
    onClose,
    title,
    children,
    type = 'default', // 'success', 'error', 'warning', 'info', 'default'
    size = 'md', // 'sm', 'md', 'lg', 'xl'
    showCloseButton = true,
    closeOnBackdrop = true,
    className = ''
}) => {
    // Handle escape key
    useEffect(() => {
        const handleEscape = (e) => {
            if (e.key === 'Escape' && isOpen) {
                onClose();
            }
        };

        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
            document.body.style.overflow = 'hidden';
        }

        return () => {
            document.removeEventListener('keydown', handleEscape);
            document.body.style.overflow = 'unset';
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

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
                    titleColor: 'text-green-800'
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
                    titleColor: 'text-red-800'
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
                    titleColor: 'text-yellow-800'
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
                    titleColor: 'text-blue-800'
                };
            default:
                return {
                    icon: null,
                    iconBg: 'bg-gray-100',
                    borderColor: 'border-gray-200',
                    titleColor: 'text-gray-800'
                };
        }
    };

    const getSizeStyles = () => {
        switch (size) {
            case 'sm':
                return 'max-w-md';
            case 'md':
                return 'max-w-lg';
            case 'lg':
                return 'max-w-2xl';
            case 'xl':
                return 'max-w-4xl';
            default:
                return 'max-w-lg';
        }
    };

    const typeStyles = getTypeStyles();
    const sizeStyles = getSizeStyles();

    const handleBackdropClick = (e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
            onClose();
        }
    };

    return (
        <div
            className="fixed inset-0 bg-black bg-opacity-50 overflow-y-auto h-full w-full z-50 flex items-center justify-center p-4"
            onClick={handleBackdropClick}
        >
            <div className={`relative bg-white rounded-lg shadow-xl w-full ${sizeStyles} ${className}`}>
                {/* Header */}
                <div className={`flex items-center justify-between p-6 border-b ${typeStyles.borderColor}`}>
                    <div className="flex items-center space-x-3 space-x-reverse">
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
                            onClick={onClose}
                            className="text-gray-400 hover:text-gray-600 transition-colors"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    )}
                </div>

                {/* Content */}
                <div className="p-6">
                    {children}
                </div>
            </div>
        </div>
    );
};

export default ReusableModal;

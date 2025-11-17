import { useState, useEffect } from 'react';
import { FaCheckCircle, FaExclamationTriangle, FaInfoCircle, FaTimes, FaTimesCircle } from 'react-icons/fa';

const Alert = ({
    type = 'info',
    title,
    message,
    isVisible = false,
    onClose,
    duration = 5000,
    position = 'top-right',
    showIcon = true,
    showCloseButton = true,
    className = '',
    variant = 'toast' // 'toast' or 'modal'
}) => {
    const [isAlertVisible, setIsAlertVisible] = useState(isVisible);

    useEffect(() => {
        setIsAlertVisible(isVisible);

        if (isVisible && duration > 0) {
            const timer = setTimeout(() => {
                handleClose();
            }, duration);

            return () => clearTimeout(timer);
        }
    }, [isVisible, duration]);

    const handleClose = () => {
        setIsAlertVisible(false);
        if (onClose) {
            setTimeout(onClose, 300); // Wait for animation to complete
        }
    };

    const getAlertStyles = () => {
        if (variant === 'modal') {
            const baseStyles = 'bg-white rounded-2xl shadow-2xl border border-gray-200 transition-all duration-300 ease-in-out transform max-w-md w-full mx-4';
            return `${baseStyles} ${className}`;
        } else {
            const baseStyles = 'relative overflow-hidden rounded-xl shadow-lg border transition-all duration-300 ease-in-out transform';

            const typeStyles = {
                success: 'bg-green-50 border-green-200 text-green-800',
                error: 'bg-red-50 border-red-200 text-red-800',
                warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
                info: 'bg-blue-50 border-blue-200 text-blue-800'
            };

            const positionStyles = {
                'top-right': 'fixed top-4 right-4 z-[10001]',
                'top-left': 'fixed top-4 left-4 z-[10001]',
                'top-center': 'fixed top-4 left-1/2 transform -translate-x-1/2 z-[10001]',
                'bottom-right': 'fixed bottom-4 right-4 z-[10001]',
                'bottom-left': 'fixed bottom-4 left-4 z-[10001]',
                'bottom-center': 'fixed bottom-4 left-1/2 transform -translate-x-1/2 z-[10001]'
            };

            return `${baseStyles} ${typeStyles[type]} ${positionStyles[position]} ${className}`;
        }
    };

    const getIcon = () => {
        const iconClass = 'w-5 h-5 flex-shrink-0';

        switch (type) {
            case 'success':
                return <FaCheckCircle className={`${iconClass} text-green-600`} />;
            case 'error':
                return <FaTimesCircle className={`${iconClass} text-red-600`} />;
            case 'warning':
                return <FaExclamationTriangle className={`${iconClass} text-yellow-600`} />;
            case 'info':
            default:
                return <FaInfoCircle className={`${iconClass} text-blue-600`} />;
        }
    };

    const getTitleStyles = () => {
        if (variant === 'modal') {
            return 'font-semibold text-lg text-gray-900';
        } else {
            const titleStyles = {
                success: 'text-green-900',
                error: 'text-red-900',
                warning: 'text-yellow-900',
                info: 'text-blue-900'
            };

            return `font-semibold text-sm ${titleStyles[type]}`;
        }
    };

    const getMessageStyles = () => {
        if (variant === 'modal') {
            return 'text-sm text-gray-600 mt-1';
        } else {
            const messageStyles = {
                success: 'text-green-700',
                error: 'text-red-700',
                warning: 'text-yellow-700',
                info: 'text-blue-700'
            };

            return `text-sm mt-1 ${messageStyles[type]}`;
        }
    };

    if (!isAlertVisible) return null;

    if (variant === 'modal') {
        const handleBackdropClick = (e) => {
            if (e.target === e.currentTarget && duration === 0) {
                // Only close on backdrop click if duration is 0 (manual close only)
                handleClose();
            }
        };

        return (
            <div
                className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[10000] p-4"
                onClick={handleBackdropClick}
            >
                <div
                    dir="rtl"
                    className={`${getAlertStyles()} ${
                        isAlertVisible
                            ? 'opacity-100 translate-y-0 scale-100'
                            : 'opacity-0 -translate-y-2 scale-95'
                    }`}
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="p-6">
                        <div className="flex items-center gap-2 mb-4">
                            {/* Icon */}
                            {showIcon && (
                                <div className="flex-shrink-0">
                                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                                        type === 'success' ? 'bg-green-100' :
                                        type === 'error' ? 'bg-red-100' :
                                        type === 'warning' ? 'bg-yellow-100' :
                                        'bg-blue-100'
                                    }`}>
                                        {getIcon()}
                                    </div>
                                </div>
                            )}

                            {/* Content */}
                            <div className="flex-1">
                                {title && (
                                    <h3 className={getTitleStyles()}>
                                        {title}
                                    </h3>
                                )}
                                {message && (
                                    <p className={getMessageStyles()}>
                                        {message}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex items-center justify-end space-x-3 space-x-reverse">
                            <button
                                onClick={handleClose}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors duration-200"
                            >
                                بستن
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div
            dir="rtl"
            className={`${getAlertStyles()} ${
                isAlertVisible
                    ? 'opacity-100 translate-y-0 scale-100'
                    : 'opacity-0 -translate-y-2 scale-95'
            }`}
            style={{ minWidth: '320px', maxWidth: '480px' }}
        >
            {/* Progress Bar */}
            {duration > 0 && (
                <div className="absolute bottom-0 left-0 h-1 bg-current opacity-30 animate-progress-bar"
                     style={{
                         animation: `progress-bar ${duration}ms linear forwards`,
                         width: '100%'
                     }}>
                </div>
            )}

            <div className="p-4">
                <div className="flex items-start gap-3">
                    {/* Icon */}
                    {showIcon && (
                        <div className="flex-shrink-0 mt-0.5">
                            {getIcon()}
                        </div>
                    )}

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                        {title && (
                            <h4 className={getTitleStyles()}>
                                {title}
                            </h4>
                        )}
                        {message && (
                            <p className={getMessageStyles()}>
                                {message}
                            </p>
                        )}
                    </div>

                    {/* Close Button */}
                    {showCloseButton && (
                        <button
                            onClick={handleClose}
                            className="flex-shrink-0 p-1 rounded-lg hover:bg-black hover:bg-opacity-10 transition-colors duration-200"
                            aria-label="بستن"
                        >
                            <FaTimes className="w-4 h-4" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};

// Alert Manager Hook
export const useAlert = () => {
    const [alerts, setAlerts] = useState([]);

    const showAlert = (alertData) => {
        const id = Date.now() + Math.random();
        const newAlert = {
            id,
            ...alertData,
            isVisible: true
        };

        setAlerts(prev => [...prev, newAlert]);
        return id;
    };

    const hideAlert = (id) => {
        setAlerts(prev => prev.filter(alert => alert.id !== id));
    };

    const showSuccess = (title, message, options = {}) => {
        return showAlert({ type: 'success', title, message, ...options });
    };

    const showError = (title, message, options = {}) => {
        return showAlert({ type: 'error', title, message, ...options });
    };

    const showWarning = (title, message, options = {}) => {
        return showAlert({ type: 'warning', title, message, ...options });
    };

    const showInfo = (title, message, options = {}) => {
        return showAlert({ type: 'info', title, message, ...options });
    };

    // Modal variants
    const showSuccessModal = (title, message, options = {}) => {
        return showAlert({ type: 'success', title, message, variant: 'modal', ...options });
    };

    const showErrorModal = (title, message, options = {}) => {
        return showAlert({ type: 'error', title, message, variant: 'modal', ...options });
    };

    const showWarningModal = (title, message, options = {}) => {
        return showAlert({ type: 'warning', title, message, variant: 'modal', ...options });
    };

    const showInfoModal = (title, message, options = {}) => {
        return showAlert({ type: 'info', title, message, variant: 'modal', ...options });
    };

    const clearAll = () => {
        setAlerts([]);
    };

    return {
        alerts,
        showAlert,
        hideAlert,
        showSuccess,
        showError,
        showWarning,
        showInfo,
        showSuccessModal,
        showErrorModal,
        showWarningModal,
        showInfoModal,
        clearAll
    };
};

// Alert Container Component
export const AlertContainer = ({ alerts, onClose }) => {
    return (
        <>
            {alerts.map((alert) => (
                <Alert
                    key={alert.id}
                    {...alert}
                    onClose={() => onClose(alert.id)}
                />
            ))}
        </>
    );
};

export default Alert;

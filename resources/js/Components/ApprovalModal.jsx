import { useState, useEffect } from 'react';
import ReusableModal from './ReusableModal';

const ApprovalModal = ({
    isOpen,
    onClose,
    onConfirm,
    type = 'approve', // 'approve', 'reject', 'suspend'
    title = '',
    description = '',
    confirmButtonText = '',
    cancelButtonText = 'انصراف',
    isLoading = false,
    requireReason = false,
    reasonLabel = 'دلیل',
    reasonPlaceholder = 'لطفاً دلیل را وارد کنید...',
    maxLength = 1000,
    className = ''
}) => {
    const [reason, setReason] = useState('');
    const [errors, setErrors] = useState({});

    // Reset form when modal opens
    useEffect(() => {
        if (isOpen) {
            setReason('');
            setErrors({});
        }
    }, [isOpen]);

    const handleSubmit = (e) => {
        e.preventDefault();

        // Clear previous errors
        setErrors({});

        // Validate reason if required
        if (requireReason) {
            if (!reason.trim()) {
                setErrors({ reason: `${reasonLabel} الزامی است` });
                return;
            }
            if (reason.length > maxLength) {
                setErrors({ reason: `${reasonLabel} نباید بیش از ${maxLength} کاراکتر باشد` });
                return;
            }
        }

        // Call the confirm handler with reason
        onConfirm(reason.trim());
    };

    const handleClose = () => {
        setReason('');
        setErrors({});
        onClose();
    };

    const getTypeStyles = () => {
        switch (type) {
            case 'approve':
                return {
                    icon: (
                        <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    ),
                    iconBg: 'bg-green-100',
                    borderColor: 'border-green-200',
                    titleColor: 'text-green-800',
                    buttonColor: 'bg-green-600 hover:bg-green-700 focus:ring-green-500',
                    buttonText: confirmButtonText || 'تایید'
                };
            case 'reject':
                return {
                    icon: (
                        <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    ),
                    iconBg: 'bg-red-100',
                    borderColor: 'border-red-200',
                    titleColor: 'text-red-800',
                    buttonColor: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
                    buttonText: confirmButtonText || 'رد'
                };
            case 'suspend':
                return {
                    icon: (
                        <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                    ),
                    iconBg: 'bg-yellow-100',
                    borderColor: 'border-yellow-200',
                    titleColor: 'text-yellow-800',
                    buttonColor: 'bg-yellow-600 hover:bg-yellow-700 focus:ring-yellow-500',
                    buttonText: confirmButtonText || 'تعلیق'
                };
            default:
                return {
                    icon: null,
                    iconBg: 'bg-gray-100',
                    borderColor: 'border-gray-200',
                    titleColor: 'text-gray-800',
                    buttonColor: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500',
                    buttonText: confirmButtonText || 'تایید'
                };
        }
    };

    const typeStyles = getTypeStyles();

    return (
        <ReusableModal
            isOpen={isOpen}
            onClose={handleClose}
            title={title}
            type={type === 'approve' ? 'success' : type === 'reject' ? 'error' : 'warning'}
            size="md"
            className={className}
        >
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Description */}
                {description && (
                    <div className="text-center">
                        <p className="text-gray-700 text-lg leading-relaxed">
                            {description}
                        </p>
                    </div>
                )}

                {/* Reason Input (if required) */}
                {requireReason && (
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            {reasonLabel} *
                        </label>
                        <textarea
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                errors.reason ? 'border-red-300' : 'border-gray-300'
                            }`}
                            rows="4"
                            placeholder={reasonPlaceholder}
                            maxLength={maxLength}
                            required
                        />
                        {errors.reason && (
                            <p className="text-red-500 text-sm mt-1">{errors.reason}</p>
                        )}
                        <p className="text-gray-500 text-sm mt-1">
                            {reason.length}/{maxLength} کاراکتر
                        </p>
                    </div>
                )}

                {/* Warning Message for Reject/Suspend */}
                {(type === 'reject' || type === 'suspend') && (
                    <div className={`p-4 rounded-lg border ${typeStyles.borderColor} ${typeStyles.iconBg}`}>
                        <div className="flex items-start">
                            <div className="flex-shrink-0">
                                {typeStyles.icon}
                            </div>
                            <div className="mr-3">
                                <h3 className={`text-sm font-medium ${typeStyles.titleColor}`}>
                                    {type === 'reject' ? 'توجه' : 'هشدار'}
                                </h3>
                                <div className={`mt-2 text-sm ${typeStyles.titleColor}`}>
                                    <p>
                                        {type === 'reject'
                                            ? 'این عمل قابل بازگشت نیست. لطفاً قبل از ادامه، مطمئن شوید که تصمیم درستی گرفته‌اید.'
                                            : 'این آژانس تا زمان لغو تعلیق، امکان فعالیت نخواهد داشت.'
                                        }
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Action Buttons */}
                <div className="flex justify-end space-x-3 space-x-reverse">
                    <button
                        type="button"
                        onClick={handleClose}
                        className="px-4 py-2 text-gray-700 bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
                        disabled={isLoading}
                    >
                        {cancelButtonText}
                    </button>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className={`px-6 py-2 text-white rounded-md focus:outline-none focus:ring-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${typeStyles.buttonColor}`}
                    >
                        {isLoading ? (
                            <div className="flex items-center">
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white ml-2"></div>
                                در حال پردازش...
                            </div>
                        ) : (
                            typeStyles.buttonText
                        )}
                    </button>
                </div>
            </form>
        </ReusableModal>
    );
};

export default ApprovalModal;

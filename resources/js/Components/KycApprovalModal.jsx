import { useState } from 'react';
import ReusableModal from './ReusableModal';

const KycApprovalModal = ({
    isOpen,
    onClose,
    onConfirm,
    type = 'approve', // 'approve', 'reject'
    agencyName = '',
    isLoading = false,
    className = ''
}) => {
    const [notes, setNotes] = useState('');
    const [errors, setErrors] = useState({});

    const handleSubmit = (e) => {
        e.preventDefault();

        // Clear previous errors
        setErrors({});

        // Validate notes for rejection
        if (type === 'reject') {
            if (!notes.trim()) {
                setErrors({ notes: 'دلیل رد الزامی است' });
                return;
            }
            if (notes.length > 1000) {
                setErrors({ notes: 'دلیل رد نباید بیش از 1000 کاراکتر باشد' });
                return;
            }
        }

        // Call the confirm handler with notes
        onConfirm(notes.trim());
    };

    const handleClose = () => {
        setNotes('');
        setErrors({});
        onClose();
    };

    const getTypeConfig = () => {
        if (type === 'approve') {
            return {
                title: 'تایید احراز هویت',
                description: `آیا از تایید احراز هویت آژانس "${agencyName}" اطمینان دارید؟`,
                icon: (
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                ),
                iconBg: 'bg-green-100',
                borderColor: 'border-green-200',
                titleColor: 'text-green-800',
                buttonColor: 'bg-green-600 hover:bg-green-700 focus:ring-green-500',
                buttonText: 'تایید احراز هویت'
            };
        } else {
            return {
                title: 'رد احراز هویت',
                description: `آیا از رد احراز هویت آژانس "${agencyName}" اطمینان دارید؟`,
                icon: (
                    <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                ),
                iconBg: 'bg-red-100',
                borderColor: 'border-red-200',
                titleColor: 'text-red-800',
                buttonColor: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
                buttonText: 'رد احراز هویت'
            };
        }
    };

    const config = getTypeConfig();

    return (
        <ReusableModal
            isOpen={isOpen}
            onClose={handleClose}
            title={config.title}
            type={type === 'approve' ? 'success' : 'error'}
            size="md"
            className={className}
        >
            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Description */}
                <div className="text-center">
                    <p className="text-gray-700 text-lg leading-relaxed">
                        {config.description}
                    </p>
                </div>

                {/* Notes Input */}
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                        {type === 'approve' ? 'یادداشت (اختیاری)' : 'دلیل رد *'}
                    </label>
                    <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                            errors.notes ? 'border-red-300' : 'border-gray-300'
                        }`}
                        rows="4"
                        placeholder={
                            type === 'approve'
                                ? 'یادداشت یا توضیحات اضافی (اختیاری)...'
                                : 'لطفاً دلیل رد احراز هویت را به تفصیل توضیح دهید...'
                        }
                        maxLength={1000}
                        required={type === 'reject'}
                    />
                    {errors.notes && (
                        <p className="text-red-500 text-sm mt-1">{errors.notes}</p>
                    )}
                    <p className="text-gray-500 text-sm mt-1">
                        {notes.length}/1000 کاراکتر
                    </p>
                </div>

                {/* Warning Message for Rejection */}
                {type === 'reject' && (
                    <div className={`p-4 rounded-lg border ${config.borderColor} ${config.iconBg}`}>
                        <div className="flex items-start">
                            <div className="flex-shrink-0">
                                {config.icon}
                            </div>
                            <div className="mr-3">
                                <h3 className={`text-sm font-medium ${config.titleColor}`}>
                                    توجه مهم
                                </h3>
                                <div className={`mt-2 text-sm ${config.titleColor}`}>
                                    <ul className="list-disc list-inside space-y-1">
                                        <li>آژانس باید مدارک جدید ارسال کند</li>
                                        <li>فرایند احراز هویت از ابتدا شروع می‌شود</li>
                                        <li>دلیل رد به آژانس اطلاع داده خواهد شد</li>
                                    </ul>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Success Message for Approval */}
                {type === 'approve' && (
                    <div className="p-4 rounded-lg border border-green-200 bg-green-50">
                        <div className="flex items-start">
                            <div className="flex-shrink-0">
                                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            </div>
                            <div className="mr-3">
                                <h3 className="text-sm font-medium text-green-800">
                                    پس از تایید
                                </h3>
                                <div className="mt-2 text-sm text-green-700">
                                    <ul className="list-disc list-inside space-y-1">
                                        <li>آژانس می‌تواند فعالیت تجاری خود را آغاز کند</li>
                                        <li>دسترسی کامل به تمام امکانات سیستم</li>
                                        <li>اطلاع‌رسانی خودکار به آژانس</li>
                                    </ul>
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
                        انصراف
                    </button>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className={`px-6 py-2 text-white rounded-md focus:outline-none focus:ring-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${config.buttonColor}`}
                    >
                        {isLoading ? (
                            <div className="flex items-center">
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white ml-2"></div>
                                در حال پردازش...
                            </div>
                        ) : (
                            config.buttonText
                        )}
                    </button>
                </div>
            </form>
        </ReusableModal>
    );
};

export default KycApprovalModal;

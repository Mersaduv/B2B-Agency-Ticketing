import { Link } from '@inertiajs/react';
import { FaExclamationTriangle, FaClock, FaFileAlt, FaShieldAlt, FaCheckCircle } from 'react-icons/fa';

export default function VerificationStatusBanner({ agency, className = '' }) {
    if (!agency) return null;

    const getKycStatus = () => {
        return agency.kyc_status || 'pending';
    };

    const isKycApproved = () => {
        return getKycStatus() === 'approved';
    };

    const isKycPending = () => {
        return getKycStatus() === 'pending';
    };

    const isKycRejected = () => {
        return getKycStatus() === 'rejected';
    };

    const isKycUnderReview = () => {
        return getKycStatus() === 'under_review';
    };

    const getKycStatusMessage = () => {
        const status = getKycStatus();
        switch (status) {
            case 'approved':
                return 'احراز هویت تایید شده';
            case 'pending':
                return 'در انتظار احراز هویت';
            case 'rejected':
                return 'احراز هویت رد شده';
            case 'under_review':
                return 'در حال بررسی';
            default:
                return 'لطفاً مدارک احراز هویت خود را ارسال کنید';
        }
    };

    // Don't show banner if KYC is approved
    if (isKycApproved()) {
        return (
            <div className={`bg-green-50 border-l-4 border-green-500 p-4 rounded-lg ${className}`}>
                <div className="flex items-center space-x-3 space-x-reverse">
                    <div className="p-2 rounded-lg bg-green-100">
                        <FaShieldAlt className="h-5 w-5 text-green-600" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-green-800">
                            احراز هویت تایید شده
                        </h3>
                        <p className="text-xs text-green-600">
                            آژانس شما تایید شده و می‌توانید از تمام امکانات سیستم استفاده کنید
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className={`border-l-4 p-4 rounded-lg ${
            isKycRejected()
                ? 'bg-red-50 border-red-500'
                : isKycPending()
                    ? 'bg-yellow-50 border-yellow-500'
                    : isKycUnderReview()
                        ? 'bg-blue-50 border-blue-500'
                        : 'bg-gray-50 border-gray-500'
        } ${className}`}>
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 space-x-reverse">
                    <div className={`p-2 rounded-lg ${
                        isKycRejected()
                            ? 'bg-red-100'
                            : isKycPending()
                                ? 'bg-yellow-100'
                                : isKycUnderReview()
                                    ? 'bg-blue-100'
                                    : 'bg-gray-100'
                    }`}>
                        {isKycRejected() ? (
                            <FaExclamationTriangle className="h-5 w-5 text-red-600" />
                        ) : isKycPending() ? (
                            <FaClock className="h-5 w-5 text-yellow-600" />
                        ) : isKycUnderReview() ? (
                            <FaFileAlt className="h-5 w-5 text-blue-600" />
                        ) : (
                            <FaFileAlt className="h-5 w-5 text-gray-600" />
                        )}
                    </div>
                    <div>
                        <h3 className={`text-sm font-semibold ${
                            isKycRejected()
                                ? 'text-red-800'
                                : isKycPending()
                                    ? 'text-yellow-800'
                                    : isKycUnderReview()
                                        ? 'text-blue-800'
                                        : 'text-gray-800'
                        }`}>
                            {getKycStatusMessage()}
                        </h3>
                        <p className={`text-xs ${
                            isKycRejected()
                                ? 'text-red-600'
                                : isKycPending()
                                    ? 'text-yellow-600'
                                    : isKycUnderReview()
                                        ? 'text-blue-600'
                                        : 'text-gray-600'
                        }`}>
                            {isKycRejected()
                                ? 'لطفاً مدارک خود را مجدداً ارسال کنید'
                                : isKycPending()
                                    ? 'مدارک شما در انتظار بررسی است'
                                    : isKycUnderReview()
                                        ? 'مدارک شما در حال بررسی است'
                                        : 'برای دسترسی کامل به سیستم، مدارک احراز هویت خود را ارسال کنید'
                            }
                        </p>
                        {agency.kyc_notes && isKycRejected() && (
                            <p className="text-xs text-red-500 mt-1">
                                دلیل رد: {agency.kyc_notes}
                            </p>
                        )}
                    </div>
                </div>
                <Link
                    href="/agency/kyc"
                    className={`px-4 py-2 text-xs font-medium rounded-md transition-colors ${
                        isKycRejected()
                            ? 'bg-red-600 text-white hover:bg-red-700'
                            : isKycPending()
                                ? 'bg-yellow-600 text-white hover:bg-yellow-700'
                                : isKycUnderReview()
                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                    : 'bg-gray-600 text-white hover:bg-gray-700'
                    }`}
                >
                    {isKycRejected() ? 'ارسال مجدد' : 'احراز هویت'}
                </Link>
            </div>
        </div>
    );
}

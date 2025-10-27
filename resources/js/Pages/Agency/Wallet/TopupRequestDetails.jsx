import React, { useState, useEffect } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { FaClock, FaCheckCircle, FaTimesCircle, FaExclamationTriangle, FaTrash, FaCreditCard, FaCalendarAlt, FaInfoCircle, FaStickyNote } from 'react-icons/fa';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Alert, AlertDescription } from '@/Components/ui/alert';
import AgencyLayout from '@/Layouts/AgencyLayout';
import BackButton from '@/Components/BackButton';
import { useAlert, AlertContainer } from '@/Components/Alert';
import { formatAmount, formatDate, formatDateTime } from '@/Utils/formatters';

export default function TopupRequestDetails({ topup_request }) {
    const { flash } = usePage().props;
    const { alerts, showSuccessModal, showErrorModal, hideAlert } = useAlert();
    const [showCancelModal, setShowCancelModal] = useState(false);
    const [isCancelling, setIsCancelling] = useState(false);

    // Handle flash messages
    useEffect(() => {
        if (flash?.success) {
            showSuccessModal('عملیات موفق', flash.success, { duration: 5000 });
        }
        if (flash?.error) {
            showErrorModal('خطا', flash.error, { duration: 0 });
        }
    }, [flash]);

    const handleCancel = () => {
        setIsCancelling(true);
        router.delete(route('agency.wallet.topup-requests.cancel', topup_request.id), {
            onFinish: () => {
                setIsCancelling(false);
                setShowCancelModal(false);
            },
        });
    };
    const getStatusIcon = (status) => {
        switch (status) {
            case 'approved':
                return <FaCheckCircle className="text-green-500" />;
            case 'rejected':
                return <FaTimesCircle className="text-red-500" />;
            case 'pending':
                return <FaClock className="text-yellow-500" />;
            case 'processing':
                return <FaExclamationTriangle className="text-blue-500" />;
            default:
                return <FaClock className="text-gray-500" />;
        }
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            'pending': { label: 'در انتظار', variant: 'warning' },
            'approved': { label: 'تایید شده', variant: 'success' },
            'rejected': { label: 'رد شده', variant: 'destructive' },
            'processing': { label: 'در حال پردازش', variant: 'default' },
            'cancelled': { label: 'لغو شده', variant: 'secondary' },
        };

        const config = statusConfig[status] || { label: status, variant: 'default' };
        return <Badge variant={config.variant}>{config.label}</Badge>;
    };

    const getPriorityBadge = (priority) => {
        const priorityConfig = {
            'low': { label: 'کم', variant: 'secondary' },
            'normal': { label: 'عادی', variant: 'default' },
            'high': { label: 'بالا', variant: 'warning' },
            'urgent': { label: 'فوری', variant: 'destructive' },
        };

        const config = priorityConfig[priority] || { label: priority, variant: 'default' };
        return <Badge variant={config.variant}>{config.label}</Badge>;
    };

    // formatAmount, formatDate, and formatDateTime are now imported from Utils/formatters

    return (
        <AgencyLayout>
            <Head title={`جزئیات درخواست #${topup_request.id}`} />

            <div className="min-h-screen bg-gray-50">
                <div className="container mx-auto px-4 py-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center space-x-4 space-x-reverse">
                                <BackButton
                                    href="/agency/wallet/topup-requests"
                                    label="بازگشت به لیست"
                                />
                                <div className={`p-3 rounded-xl shadow-lg ${
                                    topup_request.status === 'approved' ? 'bg-gradient-to-r from-green-500 to-emerald-600' :
                                    topup_request.status === 'rejected' ? 'bg-gradient-to-r from-red-500 to-rose-600' :
                                    topup_request.status === 'processing' ? 'bg-gradient-to-r from-blue-500 to-indigo-600' :
                                    'bg-gradient-to-r from-yellow-500 to-amber-600'
                                }`}>
                                    <FaCreditCard className="w-8 h-8 text-white" />
                                </div>
                                <div>
                                    <div className="flex items-center space-x-3 space-x-reverse">
                                        <h1 className="text-3xl font-bold text-gray-900">درخواست #{topup_request.id}</h1>
                                        {getStatusBadge(topup_request.status)}
                                    </div>
                                    <p className="text-gray-600 mt-1">جزئیات کامل درخواست شارژ کیف پول</p>
                                </div>
                            </div>
                            {topup_request.status === 'pending' && !topup_request.is_expired && (
                                <Button
                                    variant="destructive"
                                    onClick={() => setShowCancelModal(true)}
                                    className="shadow-lg"
                                >
                                    لغو درخواست
                                </Button>
                            )}
                        </div>
                    </div>

                    {/* Status Alert */}
                    {topup_request.is_expired && (
                        <Alert variant="destructive" className="mb-6">
                            <FaExclamationTriangle className="h-4 w-4" />
                            <AlertDescription>
                                این درخواست منقضی شده است و قابل پردازش نیست.
                            </AlertDescription>
                        </Alert>
                    )}

                    {/* Amount Card - Prominent */}
                    <Card className="mb-6 border-t-4 border-t-green-500">
                        <CardContent className="p-8">
                            <div className="text-center">
                                <p className="text-sm font-medium text-gray-600 mb-2">مبلغ درخواستی</p>
                                <p className="text-5xl font-bold text-green-600">
                                    {formatAmount(topup_request.amount)}
                                </p>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Main Information */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                        {/* Priority */}
                        <Card>
                            <CardContent className="p-6">
                                <div className="flex items-center space-x-3 space-x-reverse">
                                    <div className={`p-3 rounded-lg ${
                                        topup_request.priority === 'urgent' ? 'bg-red-100' :
                                        topup_request.priority === 'high' ? 'bg-orange-100' :
                                        'bg-blue-100'
                                    }`}>
                                        <FaExclamationTriangle className={`w-6 h-6 ${
                                            topup_request.priority === 'urgent' ? 'text-red-600' :
                                            topup_request.priority === 'high' ? 'text-orange-600' :
                                            'text-blue-600'
                                        }`} />
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">اولویت</p>
                                        <div className="mt-1">{getPriorityBadge(topup_request.priority)}</div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Created Date */}
                        <Card>
                            <CardContent className="p-6">
                                <div className="flex items-center space-x-3 space-x-reverse">
                                    <div className="p-3 bg-purple-100 rounded-lg">
                                        <FaCalendarAlt className="w-6 h-6 text-purple-600" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">تاریخ ایجاد</p>
                                        <p className="text-base font-semibold text-gray-900 mt-1">
                                            {formatDate(topup_request.created_at)}
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Requires Approval */}
                        {topup_request.requires_dual_approval && (
                            <Card>
                                <CardContent className="p-6">
                                    <div className="flex items-center space-x-3 space-x-reverse">
                                        <div className="p-3 bg-amber-100 rounded-lg">
                                            <FaInfoCircle className="w-6 h-6 text-amber-600" />
                                        </div>
                                        <div>
                                            <p className="text-sm text-gray-600">نیاز به تایید دوگانه</p>
                                            <p className="text-base font-semibold text-amber-700 mt-1">بله</p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Timeline */}
                    <Card className="mb-6">
                        <CardHeader>
                            <CardTitle className="flex items-center space-x-2 space-x-reverse">
                                <FaClock className="w-5 h-5 text-blue-600" />
                                <span>جدول زمانی درخواست</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="relative">
                                {/* Timeline Line */}
                                <div className="absolute right-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>

                                {/* Timeline Items */}
                                <div className="space-y-6">
                                    {/* Created */}
                                    <div className="relative flex items-start space-x-4 space-x-reverse">
                                        <div className="flex-shrink-0">
                                            <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center relative z-10">
                                                <FaCheckCircle className="w-4 h-4 text-white" />
                                            </div>
                                        </div>
                                        <div className="flex-1 bg-green-50 p-4 rounded-lg border border-green-200">
                                            <p className="font-semibold text-green-900">درخواست ایجاد شد</p>
                                            <p className="text-sm text-green-700 mt-1">{formatDateTime(topup_request.created_at)}</p>
                                        </div>
                                    </div>

                                    {/* Processing/Processed */}
                                    {topup_request.processed_at && (
                                        <div className="relative flex items-start space-x-4 space-x-reverse">
                                            <div className="flex-shrink-0">
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center relative z-10 ${
                                                    topup_request.status === 'approved' ? 'bg-green-500' :
                                                    topup_request.status === 'rejected' ? 'bg-red-500' :
                                                    topup_request.status === 'cancelled' ? 'bg-gray-500' :
                                                    'bg-blue-500'
                                                }`}>
                                                    {getStatusIcon(topup_request.status)}
                                                </div>
                                            </div>
                                            <div className={`flex-1 p-4 rounded-lg border ${
                                                topup_request.status === 'approved' ? 'bg-green-50 border-green-200' :
                                                topup_request.status === 'rejected' ? 'bg-red-50 border-red-200' :
                                                topup_request.status === 'cancelled' ? 'bg-gray-50 border-gray-200' :
                                                'bg-blue-50 border-blue-200'
                                            }`}>
                                                <p className={`font-semibold ${
                                                    topup_request.status === 'approved' ? 'text-green-900' :
                                                    topup_request.status === 'rejected' ? 'text-red-900' :
                                                    topup_request.status === 'cancelled' ? 'text-gray-900' :
                                                    'text-blue-900'
                                                }`}>
                                                    {topup_request.status === 'approved' ? 'درخواست تایید شد' :
                                                     topup_request.status === 'rejected' ? 'درخواست رد شد' :
                                                     topup_request.status === 'cancelled' ? 'درخواست لغو شد' :
                                                     'در حال پردازش'}
                                                </p>
                                                <p className={`text-sm mt-1 ${
                                                    topup_request.status === 'approved' ? 'text-green-700' :
                                                    topup_request.status === 'rejected' ? 'text-red-700' :
                                                    topup_request.status === 'cancelled' ? 'text-gray-700' :
                                                    'text-blue-700'
                                                }`}>
                                                    {formatDateTime(topup_request.processed_at)}
                                                </p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Pending */}
                                    {topup_request.status === 'pending' && (
                                        <div className="relative flex items-start space-x-4 space-x-reverse">
                                            <div className="flex-shrink-0">
                                                <div className="w-8 h-8 bg-yellow-500 rounded-full flex items-center justify-center relative z-10">
                                                    <FaClock className="w-4 h-4 text-white" />
                                                </div>
                                            </div>
                                            <div className="flex-1 bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                                                <p className="font-semibold text-yellow-900">در انتظار بررسی</p>
                                                <p className="text-sm text-yellow-700 mt-1">درخواست شما در صف پردازش قرار دارد</p>
                                            </div>
                                        </div>
                                    )}

                                    {/* Expiry */}
                                    {topup_request.expires_at && (
                                        <div className="relative flex items-start space-x-4 space-x-reverse">
                                            <div className="flex-shrink-0">
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center relative z-10 ${
                                                    topup_request.is_expired ? 'bg-red-500' : 'bg-gray-300'
                                                }`}>
                                                    <FaExclamationTriangle className="w-4 h-4 text-white" />
                                                </div>
                                            </div>
                                            <div className={`flex-1 p-4 rounded-lg border ${
                                                topup_request.is_expired ? 'bg-red-50 border-red-200' : 'bg-gray-50 border-gray-200'
                                            }`}>
                                                <p className={`font-semibold ${
                                                    topup_request.is_expired ? 'text-red-900' : 'text-gray-900'
                                                }`}>
                                                    {topup_request.is_expired ? 'درخواست منقضی شد' : 'تاریخ انقضا'}
                                                </p>
                                                <p className={`text-sm mt-1 ${
                                                    topup_request.is_expired ? 'text-red-700' : 'text-gray-700'
                                                }`}>
                                                    {formatDateTime(topup_request.expires_at)}
                                                </p>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Notes & Rejection Reason */}
                    {(topup_request.notes || topup_request.rejection_reason) && (
                        <div className="grid grid-cols-1 gap-6 mb-6">
                            {topup_request.notes && (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center space-x-2 space-x-reverse">
                                            <FaStickyNote className="w-5 h-5 text-blue-600" />
                                            <span>یادداشت</span>
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-gray-900 bg-blue-50 p-4 rounded-lg border border-blue-200">
                                            {topup_request.notes}
                                        </p>
                                    </CardContent>
                                </Card>
                            )}
                            {topup_request.rejection_reason && (
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center space-x-2 space-x-reverse">
                                            <FaTimesCircle className="w-5 h-5 text-red-600" />
                                            <span>دلیل رد درخواست</span>
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <p className="text-red-900 bg-red-50 p-4 rounded-lg border border-red-200">
                                            {topup_request.rejection_reason}
                                        </p>
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    )}

                </div>
            </div>

            {/* Cancel Confirmation Modal */}
            {showCancelModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[10000] p-4">
                    <div dir="rtl" className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4">
                        <div className="p-6">
                            <div className="flex items-center gap-3 mb-4">
                                <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                                    <FaTrash className="w-6 h-6 text-red-600" />
                                </div>
                                <div>
                                    <h3 className="text-lg font-semibold text-gray-900">لغو درخواست</h3>
                                    <p className="text-sm text-gray-600 mt-1">
                                        آیا از لغو این درخواست اطمینان دارید؟
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center justify-end space-x-3 space-x-reverse mt-6">
                                <Button
                                    variant="outline"
                                    onClick={() => setShowCancelModal(false)}
                                    disabled={isCancelling}
                                >
                                    انصراف
                                </Button>
                                <Button
                                    variant="destructive"
                                    onClick={handleCancel}
                                    disabled={isCancelling}
                                >
                                    {isCancelling ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent ml-2"></div>
                                            <span>در حال لغو...</span>
                                        </>
                                    ) : (
                                        <>
                                            <FaTrash className="w-4 h-4 ml-2" />
                                            <span>لغو درخواست</span>
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Alert Container */}
            <AlertContainer
                alerts={alerts}
                onClose={hideAlert}
            />
        </AgencyLayout>
    );
}

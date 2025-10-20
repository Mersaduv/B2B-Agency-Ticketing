import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { FaArrowLeft, FaClock, FaCheckCircle, FaTimesCircle, FaExclamationTriangle, FaTrash, FaEdit } from 'react-icons/fa';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Alert, AlertDescription } from '@/Components/ui/alert';
import AgencyLayout from '@/Layouts/AgencyLayout';

export default function TopupRequestDetails({ topup_request }) {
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

    const formatAmount = (amount) => {
        return new Intl.NumberFormat('fa-IR').format(amount) + ' AFN';
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString('fa-IR');
    };

    const formatDateTime = (date) => {
        return new Date(date).toLocaleString('fa-IR');
    };

    return (
        <AgencyLayout>
            <Head title={`جزئیات درخواست کریدیت #${topup_request.id}`} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4 space-x-reverse">
                        <Link href="/agency/wallet/topup-requests">
                            <Button variant="ghost" size="sm">
                                <FaArrowLeft className="w-4 h-4" />
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">
                                جزئیات درخواست کریدیت #{topup_request.id}
                            </h1>
                            <p className="text-gray-600">مشاهده جزئیات کامل درخواست کریدیت</p>
                        </div>
                    </div>
                    <div className="flex items-center space-x-2 space-x-reverse">
                        {topup_request.status === 'pending' && (
                            <>
                                <Button variant="outline" size="sm">
                                    <FaEdit className="w-4 h-4 ml-2" />
                                    ویرایش
                                </Button>
                                <Button variant="destructive" size="sm">
                                    <FaTrash className="w-4 h-4 ml-2" />
                                    لغو درخواست
                                </Button>
                            </>
                        )}
                    </div>
                </div>

                {/* Status Alert */}
                {topup_request.is_expired && (
                    <Alert variant="destructive">
                        <FaExclamationTriangle className="h-4 w-4" />
                        <AlertDescription>
                            این درخواست منقضی شده است و قابل پردازش نیست.
                        </AlertDescription>
                    </Alert>
                )}

                {/* Main Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Basic Information */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center space-x-2 space-x-reverse">
                                {getStatusIcon(topup_request.status)}
                                <span>اطلاعات اصلی</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-600">مبلغ درخواستی:</span>
                                <span className="font-bold text-green-600 text-lg">
                                    {formatAmount(topup_request.amount)}
                                </span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-600">وضعیت:</span>
                                {getStatusBadge(topup_request.status)}
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-600">اولویت:</span>
                                {getPriorityBadge(topup_request.priority)}
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-gray-600">تاریخ ایجاد:</span>
                                <span>{formatDateTime(topup_request.created_at)}</span>
                            </div>
                            {topup_request.processed_at && (
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-600">تاریخ پردازش:</span>
                                    <span>{formatDateTime(topup_request.processed_at)}</span>
                                </div>
                            )}
                            {topup_request.expires_at && (
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-600">تاریخ انقضا:</span>
                                    <span className={topup_request.is_expired ? 'text-red-600' : 'text-gray-900'}>
                                        {formatDateTime(topup_request.expires_at)}
                                    </span>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Additional Information */}
                    <Card>
                        <CardHeader>
                            <CardTitle>اطلاعات تکمیلی</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {topup_request.notes && (
                                <div>
                                    <span className="text-gray-600 block mb-2">یادداشت:</span>
                                    <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">
                                        {topup_request.notes}
                                    </p>
                                </div>
                            )}
                            {topup_request.rejection_reason && (
                                <div>
                                    <span className="text-gray-600 block mb-2">دلیل رد:</span>
                                    <p className="text-red-600 bg-red-50 p-3 rounded-lg">
                                        {topup_request.rejection_reason}
                                    </p>
                                </div>
                            )}
                            {topup_request.requires_dual_approval && (
                                <div className="flex items-center space-x-2 space-x-reverse">
                                    <FaExclamationTriangle className="text-yellow-500" />
                                    <span className="text-yellow-700">این درخواست نیاز به تایید دوگانه دارد</span>
                                </div>
                            )}
                            <div className="flex items-center space-x-2 space-x-reverse">
                                <span className="text-gray-600">قابل پردازش:</span>
                                <Badge variant={topup_request.can_be_processed ? 'success' : 'destructive'}>
                                    {topup_request.can_be_processed ? 'بله' : 'خیر'}
                                </Badge>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Actions */}
                <Card>
                    <CardHeader>
                        <CardTitle>عملیات</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <Link href="/agency/wallet/topup-requests">
                                <Button variant="outline">
                                    بازگشت به لیست
                                </Button>
                            </Link>
                            {topup_request.status === 'pending' && (
                                <Button variant="destructive">
                                    لغو درخواست
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AgencyLayout>
    );
}

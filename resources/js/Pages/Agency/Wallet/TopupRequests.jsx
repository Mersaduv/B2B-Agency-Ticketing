import React, { useEffect, useState } from 'react';
import { Head, Link, usePage, router } from '@inertiajs/react';
import {
    FaPlus,
    FaClock,
    FaCheckCircle,
    FaTimesCircle,
    FaExclamationTriangle,
    FaEye,
    FaCreditCard,
    FaSpinner,
    FaMoneyBillWave,
    FaBan,
} from 'react-icons/fa';

import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Input } from '@/Components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import AgencyLayout from '@/Layouts/AgencyLayout';
import BackButton from '@/Components/BackButton';
import { useAlert, AlertContainer } from '@/Components/Alert';
import { formatAmount, formatDate } from '@/Utils/formatters';
import ModernPagination from '@/Components/ModernPagination';

export default function TopupRequests({ topup_requests, stats, pagination, filters }) {
    const { flash } = usePage().props;
    const { alerts, showSuccessModal, showErrorModal, hideAlert } = useAlert();
    const [statusFilter, setStatusFilter] = useState('all');

    // Handle flash messages
    useEffect(() => {
        if (flash?.success) {
            showSuccessModal('عملیات موفق', flash.success, { duration: 0 });
        }
        if (flash?.error) {
            showErrorModal('خطا', flash.error, { duration: 0 });
        }
    }, [flash]);

    // Get requests data (Laravel pagination object has 'data' property)
    const requests = Array.isArray(topup_requests) ? topup_requests : (topup_requests?.data || []);

    // Filter requests based on status
    const filteredRequests = requests?.filter(request => {
        return statusFilter === 'all' || request.status === statusFilter;
    });

    const getStatusIcon = (status) => {
        switch (status) {
            case 'approved':
                return <FaCheckCircle className="text-green-500" />;
            case 'rejected':
                return <FaTimesCircle className="text-red-500" />;
            case 'pending':
                return <FaClock className="text-yellow-500" />;
            case 'cancelled':
                return <FaBan className="text-gray-500" />;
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
            'cancelled': { label: 'لغو شده', variant: 'secondary' },
            'processing': { label: 'در حال بررسی', variant: 'default' },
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

    // formatAmount and formatDate are now imported from Utils/formatters

    return (
        <AgencyLayout>
            <Head title="درخواست‌های کریدیت" />

            <div className="min-h-screen bg-gray-50">
                <div className="container mx-auto px-4 py-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center space-x-4 space-x-reverse">
                                <BackButton
                                    href="/agency/wallet"
                                    label="بازگشت به کیف پول"
                                />
                                <div className="p-3 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl shadow-lg">
                                    <FaCreditCard className="w-8 h-8 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-3xl font-bold text-gray-900">درخواست‌های کریدیت</h1>
                                    <p className="text-gray-600 mt-1">مدیریت و پیگیری درخواست‌های شارژ کیف پول</p>
                                </div>
                            </div>
                            <Link href="/agency/wallet/topup-requests/create">
                                <Button className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-lg hover:shadow-xl transition-all">
                                    <FaPlus className="w-4 h-4 ml-2" />
                                    درخواست جدید
                                </Button>
                            </Link>
                        </div>

                        {/* Stats Cards */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                            <Card className="border-l-4 border-l-blue-500">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-gray-600">کل درخواست‌ها</p>
                                            <p className="text-3xl font-bold text-gray-900 mt-2">{stats.total}</p>
                                        </div>
                                        <div className="p-3 bg-blue-100 rounded-lg">
                                            <FaCreditCard className="w-6 h-6 text-blue-600" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-l-4 border-l-yellow-500">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-gray-600">در انتظار</p>
                                            <p className="text-3xl font-bold text-yellow-600 mt-2">{stats.pending}</p>
                                        </div>
                                        <div className="p-3 bg-yellow-100 rounded-lg">
                                            <FaClock className="w-6 h-6 text-yellow-600" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-l-4 border-l-green-500">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-gray-600">تایید شده</p>
                                            <p className="text-3xl font-bold text-green-600 mt-2">{stats.approved}</p>
                                        </div>
                                        <div className="p-3 bg-green-100 rounded-lg">
                                            <FaCheckCircle className="w-6 h-6 text-green-600" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="border-l-4 border-l-emerald-500">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-gray-600">مجموع تایید شده</p>
                                            <p className="text-2xl font-bold text-emerald-600 mt-2">{formatAmount(stats.totalAmount)}</p>
                                        </div>
                                        <div className="p-3 bg-emerald-100 rounded-lg">
                                            <FaMoneyBillWave className="w-6 h-6 text-emerald-600" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>

                    {/* Quick Filters */}
                    <div className="flex items-center space-x-3 space-x-reverse mb-6">
                        <span className="text-sm font-medium text-gray-700">فیلتر سریع:</span>
                        <div className="flex items-center space-x-2 space-x-reverse">
                            <Button
                                variant={statusFilter === 'all' ? 'default' : 'outline'}
                                size=""
                                onClick={() => setStatusFilter('all')}
                                className="transition-all"
                            >
                                همه ({stats.total})
                            </Button>
                            <Button
                                variant={statusFilter === 'pending' ? 'default' : 'outline'}
                                size=""
                                onClick={() => setStatusFilter('pending')}
                                className="transition-all"
                            >
                                <FaClock className="w-3 h-3 ml-1" />
                                در انتظار ({stats.pending})
                            </Button>
                            <Button
                                variant={statusFilter === 'approved' ? 'default' : 'outline'}
                                size=""
                                onClick={() => setStatusFilter('approved')}
                                className="transition-all"
                            >
                                <FaCheckCircle className="w-3 h-3 ml-1" />
                                تایید شده ({stats.approved})
                            </Button>
                            <Button
                                variant={statusFilter === 'rejected' ? 'default' : 'outline'}
                                size=""
                                onClick={() => setStatusFilter('rejected')}
                                className="transition-all"
                            >
                                <FaTimesCircle className="w-3 h-3 ml-1" />
                                رد شده ({stats.rejected})
                            </Button>
                            <Button
                                variant={statusFilter === 'cancelled' ? 'default' : 'outline'}
                                size=""
                                onClick={() => setStatusFilter('cancelled')}
                                className="transition-all"
                            >
                                <FaBan className="w-3 h-3 ml-1" />
                                لغو شده ({stats.cancelled || 0})
                            </Button>
                        </div>
                    </div>

                    {/* Topup Requests List */}
                    <Card className="border-t-4 border-t-green-500">
                        <CardHeader>
                            <CardTitle className="flex items-center justify-between">
                                <div className="flex items-center space-x-2 space-x-reverse">
                                    <FaCreditCard className="w-5 h-5 text-green-600" />
                                    <span>
                                        درخواست‌های{' '}
                                        {statusFilter === 'all' && 'همه'}
                                        {statusFilter === 'pending' && 'در انتظار'}
                                        {statusFilter === 'approved' && 'تایید شده'}
                                        {statusFilter === 'rejected' && 'رد شده'}
                                        {statusFilter === 'cancelled' && 'لغو شده'}
                                        {!['all', 'pending', 'approved', 'rejected', 'cancelled'].includes(statusFilter) && 'همه'}
                                    </span>
                                </div>
                                <span className="text-sm font-normal text-gray-500">
                                    {filteredRequests?.length || 0} درخواست
                                </span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {filteredRequests && filteredRequests.length > 0 ? (
                                <div className="space-y-3">
                                    {filteredRequests.map((request) => (
                                        <Link
                                            key={request.id}
                                            href={`/agency/wallet/topup-requests/${request.id}`}
                                            className="block"
                                        >
                                            <div className="flex items-center justify-between p-5 bg-gradient-to-l from-gray-50 to-white border border-gray-200 rounded-xl hover:shadow-lg hover:border-green-300 transition-all duration-200 cursor-pointer group">
                                                <div className="flex items-center space-x-4 space-x-reverse flex-1">
                                                    <div className={`flex items-center justify-center w-14 h-14 rounded-xl ${
                                                        request.status === 'approved' ? 'bg-green-100 group-hover:bg-green-200' :
                                                        request.status === 'rejected' ? 'bg-red-100 group-hover:bg-red-200' :
                                                        request.status === 'processing' ? 'bg-blue-100 group-hover:bg-blue-200' :
                                                        'bg-yellow-100 group-hover:bg-yellow-200'
                                                    } transition-colors`}>
                                                        {getStatusIcon(request.status)}
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="flex items-center space-x-2 space-x-reverse">
                                                            <p className="font-semibold text-gray-900 group-hover:text-green-600 transition-colors">
                                                                #{request.id}
                                                            </p>
                                                            {getStatusBadge(request.status)}
                                                            {request.priority !== 'normal' && getPriorityBadge(request.priority)}
                                                        </div>
                                                        <p className="text-sm text-gray-500 mt-1">
                                                            {formatDate(request.created_at)}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center space-x-4 space-x-reverse">
                                                    <div className="text-left">
                                                        <p className="font-bold text-green-600 text-xl group-hover:text-green-700 transition-colors">
                                                            {formatAmount(request.amount)}
                                                        </p>
                                                    </div>
                                                    <div className="p-2 bg-gray-100 rounded-lg group-hover:bg-green-100 transition-colors">
                                                        <FaEye className="w-5 h-5 text-gray-600 group-hover:text-green-600 transition-colors" />
                                                    </div>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-16">
                                    <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-2xl mb-6">
                                        <FaCreditCard className="w-12 h-12 text-gray-400" />
                                    </div>
                                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                                        {statusFilter === 'all' ? 'هیچ درخواستی یافت نشد' : `هیچ درخواست ${statusFilter === 'pending' ? 'در انتظار' : statusFilter === 'approved' ? 'تایید شده' : 'رد شده'}ای وجود ندارد`}
                                    </h3>
                                    <p className="text-gray-500 mb-6">برای شارژ کیف پول خود یک درخواست کریدیت ایجاد کنید</p>
                                    <Link href="/agency/wallet/topup-requests/create">
                                        <Button className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-lg">
                                            <FaPlus className="w-4 h-4 ml-2" />
                                            ایجاد درخواست جدید
                                        </Button>
                                    </Link>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Modern Pagination */}
                    <ModernPagination
                        links={topup_requests?.links}
                        meta={topup_requests}
                        onPageChange={() => console.log('Page changed')}
                    />
                </div>
            </div>

            {/* Alert Container */}
            <AlertContainer
                alerts={alerts}
                onClose={hideAlert}
            />
        </AgencyLayout>
    );
}

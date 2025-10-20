import React from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    FaArrowLeft,
    FaPlus,
    FaClock,
    FaCheckCircle,
    FaTimesCircle,
    FaExclamationTriangle,
    FaEye,
    FaFilter,
    FaSearch,
    FaDownload,
    FaCreditCard,
    FaHistory
} from 'react-icons/fa';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Input } from '@/Components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import AgencyLayout from '@/Layouts/AgencyLayout';
import BackButton from '@/Components/BackButton';

export default function TopupRequests({ topup_requests, pagination }) {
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

    return (
        <AgencyLayout>
            <Head title="درخواست‌های کریدیت" />

            <div className="min-h-screen">
                <div className="container mx-auto px-4 py-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4 space-x-reverse">
                            <BackButton
                                href="/agency/wallet"
                                label="بازگشت"
                            />
                                <div className="p-3 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl shadow-lg">
                                    <FaCreditCard className="w-8 h-8 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-3xl font-bold text-gray-900">درخواست‌های کریدیت</h1>
                                    <p className="text-gray-600 mt-1">مدیریت درخواست‌های کریدیت کیف پول</p>
                                </div>
                            </div>
                            <div className="flex items-center space-x-3 space-x-reverse">
                                <Button variant="outline">
                                    <FaDownload className="w-4 h-4 ml-2" />
                                    دانلود گزارش
                                </Button>
                                <Link href="/agency/wallet/topup-requests/create">
                                    <Button className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700">
                                        <FaPlus className="w-4 h-4 ml-2" />
                                        درخواست کریدیت جدید
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Filters */}
                    <Card className="mb-6">
                        <CardContent className="p-6">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">جستجو</label>
                                    <div className="relative">
                                        <FaSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                                        <Input placeholder="جستجو در درخواست‌ها..." className="pr-10" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">وضعیت</label>
                                    <Select>
                                        <SelectTrigger>
                                            <SelectValue placeholder="همه وضعیت‌ها" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">همه وضعیت‌ها</SelectItem>
                                            <SelectItem value="pending">در انتظار</SelectItem>
                                            <SelectItem value="approved">تایید شده</SelectItem>
                                            <SelectItem value="rejected">رد شده</SelectItem>
                                            <SelectItem value="processing">در حال پردازش</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">اولویت</label>
                                    <Select>
                                        <SelectTrigger>
                                            <SelectValue placeholder="همه اولویت‌ها" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">همه اولویت‌ها</SelectItem>
                                            <SelectItem value="low">کم</SelectItem>
                                            <SelectItem value="normal">عادی</SelectItem>
                                            <SelectItem value="high">بالا</SelectItem>
                                            <SelectItem value="urgent">فوری</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">بازه زمانی</label>
                                    <Select>
                                        <SelectTrigger>
                                            <SelectValue placeholder="همه زمان‌ها" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">همه زمان‌ها</SelectItem>
                                            <SelectItem value="today">امروز</SelectItem>
                                            <SelectItem value="week">این هفته</SelectItem>
                                            <SelectItem value="month">این ماه</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Topup Requests List */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center space-x-2 space-x-reverse">
                                <FaCreditCard className="w-5 h-5 text-green-600" />
                                <span>لیست درخواست‌های کریدیت</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {topup_requests && topup_requests.length > 0 ? (
                                <div className="space-y-3">
                                    {topup_requests.map((request) => (
                                        <div
                                            key={request.id}
                                            className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-xl hover:shadow-md transition-shadow"
                                        >
                                            <div className="flex items-center space-x-4 space-x-reverse">
                                                <div className={`flex items-center justify-center w-12 h-12 rounded-full ${
                                                    request.status === 'approved' ? 'bg-green-100' :
                                                    request.status === 'rejected' ? 'bg-red-100' :
                                                    'bg-yellow-100'
                                                }`}>
                                                    {getStatusIcon(request.status)}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-gray-900">
                                                        درخواست کریدیت #{request.id}
                                                    </p>
                                                    <p className="text-sm text-gray-500">
                                                        {formatDate(request.created_at)}
                                                    </p>
                                                    {request.notes && (
                                                        <p className="text-sm text-gray-600 mt-1 line-clamp-1">
                                                            {request.notes}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex items-center space-x-4 space-x-reverse">
                                                <div className="text-left">
                                                    <p className="font-bold text-green-600 text-lg">
                                                        {formatAmount(request.amount)}
                                                    </p>
                                                    <div className="flex items-center space-x-2 space-x-reverse mt-1">
                                                        {getStatusBadge(request.status)}
                                                        {getPriorityBadge(request.priority)}
                                                    </div>
                                                </div>
                                                <Link href={`/agency/wallet/topup-requests/${request.id}`}>
                                                    <Button variant="outline" size="sm">
                                                        <FaEye className="w-4 h-4" />
                                                    </Button>
                                                </Link>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12">
                                    <div className="p-4 bg-gray-100 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                                        <FaCreditCard className="w-8 h-8 text-gray-400" />
                                    </div>
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">هیچ درخواست کریدیت نشد</h3>
                                    <p className="text-gray-500 mb-4">هنوز درخواست کریدیت ثبت نشده است</p>
                                    <Link href="/agency/wallet/topup-requests/create">
                                        <Button className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700">
                                            <FaPlus className="w-4 h-4 ml-2" />
                                            ایجاد درخواست کریدیت جدید
                                        </Button>
                                    </Link>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Pagination */}
                    {pagination && (
                        <div className="flex justify-center mt-8">
                            <div className="flex items-center space-x-2 space-x-reverse bg-white p-2 rounded-lg shadow-sm">
                                <Button variant="outline" size="sm" disabled>
                                    قبلی
                                </Button>
                                <span className="text-sm text-gray-600 px-4">
                                    صفحه 1 از 1
                                </span>
                                <Button variant="outline" size="sm" disabled>
                                    بعدی
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AgencyLayout>
    );
}

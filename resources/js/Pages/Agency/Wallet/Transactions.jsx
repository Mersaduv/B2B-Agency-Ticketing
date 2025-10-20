import React from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    FaArrowLeft,
    FaArrowUp,
    FaArrowDown,
    FaClock,
    FaCheckCircle,
    FaTimesCircle,
    FaExclamationTriangle,
    FaHistory,
    FaWallet,
    FaFilter,
    FaSearch,
    FaDownload
} from 'react-icons/fa';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Input } from '@/Components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import AgencyLayout from '@/Layouts/AgencyLayout';
import BackButton from '@/Components/BackButton';

export default function Transactions({ transactions, pagination }) {
    const getStatusIcon = (type) => {
        switch (type) {
            case 'credit':
                return <FaArrowUp className="text-green-500" />;
            case 'debit':
                return <FaArrowDown className="text-red-500" />;
            default:
                return <FaClock className="text-gray-500" />;
        }
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            'completed': { label: 'تکمیل شده', variant: 'success' },
            'pending': { label: 'در انتظار', variant: 'warning' },
            'failed': { label: 'ناموفق', variant: 'destructive' },
            'cancelled': { label: 'لغو شده', variant: 'secondary' },
        };

        const config = statusConfig[status] || { label: status, variant: 'default' };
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
            <Head title="تاریخچه تراکنش‌ها" />

            <div className="min-h-screen ">
                <div className="container mx-auto px-4 py-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4 space-x-reverse">
                            <BackButton
                                href="/agency/wallet"
                                label="بازگشت"
                            />
                                <div className="p-3 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                                    <FaHistory className="w-8 h-8 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-3xl font-bold text-gray-900">تاریخچه تراکنش‌ها</h1>
                                    <p className="text-gray-600 mt-1">تمام تراکنش‌های کیف پول شما</p>
                                </div>
                            </div>
                            <Button variant="outline">
                                <FaDownload className="w-4 h-4 ml-2" />
                                دانلود گزارش
                            </Button>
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
                                        <Input placeholder="جستجو در تراکنش‌ها..." className="pr-10" />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">نوع تراکنش</label>
                                    <Select>
                                        <SelectTrigger>
                                            <SelectValue placeholder="همه انواع" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">همه انواع</SelectItem>
                                            <SelectItem value="credit">واریز</SelectItem>
                                            <SelectItem value="debit">برداشت</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">وضعیت</label>
                                    <Select>
                                        <SelectTrigger>
                                            <SelectValue placeholder="همه وضعیت‌ها" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">همه وضعیت‌ها</SelectItem>
                                            <SelectItem value="completed">تکمیل شده</SelectItem>
                                            <SelectItem value="pending">در انتظار</SelectItem>
                                            <SelectItem value="failed">ناموفق</SelectItem>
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

                    {/* Transactions List */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center space-x-2 space-x-reverse">
                                <FaWallet className="w-5 h-5 text-blue-600" />
                                <span>لیست تراکنش‌ها</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {transactions && transactions.length > 0 ? (
                                <div className="space-y-3">
                                    {transactions.map((transaction) => (
                                        <div
                                            key={transaction.id}
                                            className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-xl hover:shadow-md transition-shadow"
                                        >
                                            <div className="flex items-center space-x-4 space-x-reverse">
                                                <div className={`flex items-center justify-center w-12 h-12 rounded-full ${
                                                    transaction.type === 'credit' ? 'bg-green-100' : 'bg-red-100'
                                                }`}>
                                                    {getStatusIcon(transaction.type)}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-gray-900">
                                                        {transaction.description || 'تراکنش کیف پول'}
                                                    </p>
                                                    <p className="text-sm text-gray-500">
                                                        {formatDate(transaction.created_at)}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-left">
                                                <p className={`font-bold text-lg ${
                                                    transaction.type === 'credit' ? 'text-green-600' : 'text-red-600'
                                                }`}>
                                                    {transaction.type === 'credit' ? '+' : '-'}{formatAmount(transaction.amount)}
                                                </p>
                                                {getStatusBadge(transaction.status)}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-12">
                                    <div className="p-4 bg-gray-100 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
                                        <FaHistory className="w-8 h-8 text-gray-400" />
                                    </div>
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">هیچ تراکنشی یافت نشد</h3>
                                    <p className="text-gray-500 mb-4">هنوز تراکنشی در حساب شما ثبت نشده است</p>
                                    <Link href="/agency/wallet">
                                        <Button variant="outline">
                                            <FaArrowLeft className="w-4 h-4 ml-2" />
                                            بازگشت به کیف پول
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

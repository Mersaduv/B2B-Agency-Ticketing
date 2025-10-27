import React from 'react';
import { Head, Link } from '@inertiajs/react';
import {
    FaWallet,
    FaPlus,
    FaArrowUp,
    FaArrowDown,
    FaClock,
    FaCheckCircle,
    FaTimesCircle,
    FaExclamationTriangle,
    FaEye,
    FaSync,
    FaHistory,
    FaCreditCard,
    FaChartLine,
    FaShieldAlt,
    FaBell,
    FaInfoCircle,
    FaArrowLeft,
    FaCoins
} from 'react-icons/fa';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Alert, AlertDescription } from '@/Components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/Components/ui/tabs';
import { formatAmount, formatDate } from '@/Utils/formatters';
import ModernPagination from '@/Components/ModernPagination';
import AgencyLayout from '@/Layouts/AgencyLayout';

export default function WalletIndex({ balance, wallet_stats, topup_stats, agency, recent_transactions, recent_requests }) {

    const getStatusIcon = (status) => {
        switch (status) {
            case 'approved':
            case 'completed':
                return <FaCheckCircle className="text-green-500" />;
            case 'rejected':
                return <FaTimesCircle className="text-red-500" />;
            case 'pending':
                return <FaClock className="text-yellow-500" />;
            case 'processing':
                return <FaSync className="text-blue-500 animate-spin" />;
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
            'completed': { label: 'تکمیل شده', variant: 'success' },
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

    return (
        <AgencyLayout>
            <Head title="کیف پول آژانس" />

            <div className="min-h-screen">
                <div className="container mx-auto px-4 py-8">
                    {/* Header Section */}
                    <div className="mb-8">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-4 space-x-reverse">
                                <div className="p-3 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                                    <FaWallet className="w-8 h-8 text-white" />
                                </div>
                                <div>
                                    <h1 className="text-3xl font-bold text-gray-900">کیف پول آژانس</h1>
                                    <p className="text-gray-600 mt-1">مدیریت مالی و درخواست‌های کریدیت</p>
                                </div>
                            </div>
                            <Link href="/agency/wallet/topup-requests/create">
                                <Button size="lg" className="bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-lg">
                                    <FaPlus className="w-5 h-5 ml-2" />
                                    درخواست کریدیت جدید
                                </Button>
                            </Link>
                        </div>
                    </div>

                    {/* Balance Card */}
                    <div className="mb-8">
                        <Card className="bg-gradient-to-r from-blue-600 to-indigo-700 border-0 shadow-2xl">
                            <CardContent className="p-8">
                                <div className="flex items-center justify-between text-white">
                                    <div>
                                        <h2 className="text-2xl font-semibold mb-2">موجودی فعلی</h2>
                                        <p className="text-4xl font-bold mb-2">{formatAmount(balance)}</p>
                                    </div>
                                    <div className="text-right">
                                        <div className="p-4 bg-white/20 rounded-xl backdrop-blur-sm">
                                            <FaCoins className="w-12 h-12 text-yellow-300" />
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                        <Card className="hover:shadow-lg transition-shadow">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-gray-600">درخواست‌های فعال</p>
                                        <p className="text-2xl font-bold text-blue-600">{topup_stats?.pending || 0}</p>
                                    </div>
                                    <div className="p-3 bg-blue-100 rounded-full">
                                        <FaClock className="w-6 h-6 text-blue-600" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="hover:shadow-lg transition-shadow">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-gray-600">درخواست‌های تایید شده</p>
                                        <p className="text-2xl font-bold text-green-600">{topup_stats?.approved || 0}</p>
                                    </div>
                                    <div className="p-3 bg-green-100 rounded-full">
                                        <FaCheckCircle className="w-6 h-6 textGreen-600" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="hover:shadow-lg transition-shadow">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-gray-600">کل تراکنش‌ها</p>
                                        <p className="text-2xl font-bold text-purple-600">{wallet_stats?.total_transactions || 0}</p>
                                    </div>
                                    <div className="p-3 bg-purple-100 rounded-full">
                                        <FaHistory className="w-6 h-6 text-purple-600" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="hover:shadow-lg transition-shadow">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium text-gray-600">کل کریدیتها</p>
                                        <p className="text-2xl font-bold text-orange-600">{formatAmount(wallet_stats?.total_credits || 0)}</p>
                                    </div>
                                    <div className="p-3 bg-orange-100 rounded-full">
                                        {/* جایگزین FaTrendingUp با FaArrowUp */}
                                        <FaArrowUp className="w-6 h-6 text-orange-600" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Quick Actions */}
                    <div className="mb-8">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center space-x-2 space-x-reverse">
                                    <FaCreditCard className="w-5 h-5 text-blue-600" />
                                    <span>عملیات سریع</span>
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <Link href="/agency/wallet/topup-requests/create">
                                        <Button variant="outline" className="w-full h-20 flex flex-col items-center justify-center space-y-2 hover:bg-green-50 hover:border-green-300">
                                            <FaPlus className="w-6 h-6 text-green-600" />
                                            <span className="font-medium">درخواست کریدیت جدید</span>
                                        </Button>
                                    </Link>
                                    <Link href="/agency/wallet/transactions">
                                        <Button variant="outline" className="w-full h-20 flex flex-col items-center justify-center space-y-2 hover:bg-blue-50 hover:border-blue-300">
                                            <FaHistory className="w-6 h-6 text-blue-600" />
                                            <span className="font-medium">تاریخچه تراکنش‌ها</span>
                                        </Button>
                                    </Link>
                                    <Link href="/agency/wallet/topup-requests">
                                        <Button variant="outline" className="w-full h-20 flex flex-col items-center justify-center space-y-2 hover:bg-purple-50 hover:border-purple-300">
                                            <FaEye className="w-6 h-6 text-purple-600" />
                                            <span className="font-medium">درخواست‌های کریدیت</span>
                                        </Button>
                                    </Link>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Main Content Tabs */}
                    <Tabs defaultValue="recent" className="space-y-6">
                        <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="recent" className="flex items-center space-x-2 space-x-reverse">
                                <FaHistory className="w-4 h-4" />
                                <span>تراکنش‌های اخیر</span>
                            </TabsTrigger>
                            <TabsTrigger value="requests" className="flex items-center space-x-2 space-x-reverse">
                                <FaClock className="w-4 h-4" />
                                <span>درخواست‌های کریدیت</span>
                            </TabsTrigger>
                        </TabsList>


                        <TabsContent value="recent" className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>تراکنش‌های اخیر</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {recent_transactions && recent_transactions.length > 0 ? (
                                        <div className="space-y-3">
                                            {recent_transactions.map((transaction) => (
                                                <div
                                                    key={transaction.id}
                                                    className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl hover:bg-gray-100 transition-colors"
                                                >
                                                    <div className="flex items-center space-x-3 space-x-reverse">
                                                        <div className={`flex items-center justify-center w-10 h-10 rounded-full ${
                                                            transaction.type === 'credit' ? 'bg-green-100' : 'bg-red-100'
                                                        }`}>
                                                            {transaction.type === 'credit' ? 
                                                                <FaArrowUp className="w-4 h-4 text-green-600" /> : 
                                                                <FaArrowDown className="w-4 h-4 text-red-600" />
                                                            }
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
                                                        <p className={`font-bold ${
                                                            transaction.type === 'credit' ? 'text-green-600' : 'text-red-600'
                                                        }`}>
                                                            {transaction.type === 'credit' ? '+' : '-'}{formatAmount(transaction.amount)}
                                                        </p>
                                                        {getStatusBadge(transaction.status)}
                                                    </div>
                                                </div>
                                            ))}
                                            <div className="pt-4 border-t">
                                                <Link href="/agency/wallet/transactions">
                                                    <Button variant="outline" className="w-full">
                                                        <FaArrowLeft className="w-4 h-4 ml-2" />
                                                        مشاهده تمام تراکنش‌ها
                                                    </Button>
                                                </Link>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center py-8">
                                            <FaHistory className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                            <p className="text-gray-500 mb-4">هیچ تراکنشی یافت نشد</p>
                                            <Link href="/agency/wallet/transactions">
                                                <Button variant="outline">
                                                    <FaArrowLeft className="w-4 h-4 ml-2" />
                                                    مشاهده تمام تراکنش‌ها
                                                </Button>
                                            </Link>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="requests" className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>درخواست‌های کریدیت اخیر</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {recent_requests && recent_requests.length > 0 ? (
                                        <div className="space-y-3">
                                            {recent_requests.map((request) => (
                                                <div
                                                    key={request.id}
                                                    className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl hover:bg-gray-100 transition-colors"
                                                >
                                                    <div className="flex items-center space-x-3 space-x-reverse">
                                                        <div className="flex items-center justify-center w-10 h-10 bg-blue-100 rounded-full">
                                                            {getStatusIcon(request.status)}
                                                        </div>
                                                        <div>
                                                            <p className="font-medium text-gray-900">
                                                                درخواست کریدیت #{request.id}
                                                            </p>
                                                            <p className="text-sm text-gray-500">
                                                                {formatDate(request.created_at)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="text-left">
                                                        <p className="font-bold text-blue-600">
                                                            {formatAmount(request.amount)}
                                                        </p>
                                                        {getStatusBadge(request.status)}
                                                    </div>
                                                </div>
                                            ))}
                                            <div className="pt-4 border-t">
                                                <Link href="/agency/wallet/topup-requests">
                                                    <Button variant="outline" className="w-full">
                                                        <FaEye className="w-4 h-4 ml-2" />
                                                        مشاهده تمام درخواست‌ها
                                                    </Button>
                                                </Link>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-center py-8">
                                            <FaClock className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                                            <p className="text-gray-500 mb-4">هیچ درخواست کریدیتی یافت نشد</p>
                                            <Link href="/agency/wallet/topup-requests">
                                                <Button variant="outline">
                                                    <FaEye className="w-4 h-4 ml-2" />
                                                    مشاهده تمام درخواست‌ها
                                                </Button>
                                            </Link>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </AgencyLayout>
    );
}

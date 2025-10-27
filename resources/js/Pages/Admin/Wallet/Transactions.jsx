import React, { useState, useEffect, useRef } from 'react';
import { Head, Link, router } from '@inertiajs/react';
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
    FaDownload,
    FaSync,
    FaCog,
    FaMoneyBillWave,
    FaChartLine,
    FaBuilding,
    FaUser,
    FaEye,
    FaUndo
} from 'react-icons/fa';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Input } from '@/Components/ui/input';
import AdminLayout from '@/Layouts/AdminLayout';
import AdvancedFilter from '@/Components/AdvancedFilter';
import Autocomplete from '@/Components/ui/autocomplete';
import { formatAmount, formatDate } from '@/Utils/formatters';
import ModernPagination from '@/Components/ModernPagination';

export default function Transactions({ auth, transactions, filters, stats, agencies }) {
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [typeFilter, setTypeFilter] = useState(filters?.type || '');
    const [statusFilter, setStatusFilter] = useState(filters?.status || '');
    const [agencyFilter, setAgencyFilter] = useState(filters?.agency_id || '');
    const [dateRangeFilter, setDateRangeFilter] = useState(filters?.date_range || '');
    const [loading, setLoading] = useState(false);
    const isFirstRender = useRef(true);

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

    // Apply filters function
    const applyFilters = () => {
        setLoading(true);
        const params = new URLSearchParams();

        if (searchTerm) params.set('search', searchTerm);
        if (typeFilter) params.set('type', typeFilter);
        if (statusFilter) params.set('status', statusFilter);
        if (agencyFilter) params.set('agency_id', agencyFilter);
        if (dateRangeFilter) params.set('date_range', dateRangeFilter);

        // Reset to first page when applying filters
        if (params.toString()) {
            params.set('page', '1');
        }

        router.get("/admin/wallet/transactions", Object.fromEntries(params), {
            preserveState: true,
            replace: true,
            onFinish: () => setLoading(false)
        });
    };

    const resetFilters = () => {
        setSearchTerm('');
        setTypeFilter('');
        setStatusFilter('');
        setAgencyFilter('');
        setDateRangeFilter('');

        router.get("/admin/wallet/transactions", {}, {
            preserveState: true,
            replace: true,
        });
    };

    // Auto-apply filters with debounce
    useEffect(() => {
        // Skip first render
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timeoutId = setTimeout(() => {
            applyFilters();
        }, 500); // 500ms debounce

        return () => clearTimeout(timeoutId);
    }, [searchTerm, typeFilter, statusFilter, agencyFilter, dateRangeFilter]);

    return (
        <AdminLayout user={auth.user}>
            <Head title="تراکنش‌های کیف پول" />

            <div className="min-h-screen bg-gray-50">
                <div className="container mx-auto px-4 py-8">
                    {/* Header */}
                    <div className="mb-8">
                        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center space-x-4 space-x-reverse">
                                    <div className="p-3 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl shadow-lg">
                                        <FaHistory className="w-8 h-8 text-white" />
                                    </div>
                                    <div>
                                        <h1 className="text-3xl font-bold text-gray-900">تراکنش‌های کیف پول</h1>
                                        <p className="text-gray-600 mt-1">مدیریت و نظارت بر تمام تراکنش‌های سیستم</p>
                                    </div>
                                </div>
                                <div className="flex items-center space-x-3 space-x-reverse">
                                    <Button
                                        onClick={() => router.reload({ only: ['transactions'] })}
                                        disabled={loading}
                                        variant="outline"
                                        className="flex items-center hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-all duration-200"
                                    >
                                        <FaSync className={`w-4 h-4 ml-2 ${loading ? "animate-spin" : ""}`} />
                                        بروزرسانی
                                    </Button>
                                    <Button variant="outline">
                                        <FaDownload className="w-4 h-4 ml-2" />
                                        دانلود گزارش
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Stats Cards */}
                    {stats && (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
                            <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-blue-700 mb-1">کل تراکنش‌ها</p>
                                            <p className="text-3xl font-bold text-blue-900">{stats.total || 0}</p>
                                            <p className="text-xs text-blue-600 mt-1">کل تراکنش‌های انجام شده</p>
                                        </div>
                                        <div className="p-3 bg-blue-200 rounded-full group-hover:bg-blue-300 transition-colors">
                                            <FaChartLine className="w-6 h-6 text-blue-700" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-green-50 to-green-100 hover:from-green-100 hover:to-green-200">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-green-700 mb-1">واریزها</p>
                                            <p className="text-3xl font-bold text-green-900">{stats.credits || 0}</p>
                                            <p className="text-xs text-green-600 mt-1">تراکنش‌های واریز</p>
                                        </div>
                                        <div className="p-3 bg-green-200 rounded-full group-hover:bg-green-300 transition-colors">
                                            <FaArrowUp className="w-6 h-6 text-green-700" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-red-50 to-red-100 hover:from-red-100 hover:to-red-200">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-red-700 mb-1">برداشت‌ها</p>
                                            <p className="text-3xl font-bold text-red-900">{stats.debits || 0}</p>
                                            <p className="text-xs text-red-600 mt-1">تراکنش‌های برداشت</p>
                                        </div>
                                        <div className="p-3 bg-red-200 rounded-full group-hover:bg-red-300 transition-colors">
                                            <FaArrowDown className="w-6 h-6 text-red-700" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-amber-50 to-amber-100 hover:from-amber-100 hover:to-amber-200">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-amber-700 mb-1">در انتظار</p>
                                            <p className="text-3xl font-bold text-amber-900">{stats.pending || 0}</p>
                                            <p className="text-xs text-amber-600 mt-1">تراکنش‌های در انتظار</p>
                                        </div>
                                        <div className="p-3 bg-amber-200 rounded-full group-hover:bg-amber-300 transition-colors">
                                            <FaClock className="w-6 h-6 text-amber-700" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="group hover:shadow-xl transition-all duration-300 border-0 bg-gradient-to-br from-purple-50 to-purple-100 hover:from-purple-100 hover:to-purple-200">
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-medium text-purple-700 mb-1">کل مبلغ</p>
                                            <p className="text-2xl font-bold text-purple-900">{formatAmount(stats.total_amount || 0)}</p>
                                            <p className="text-xs text-purple-600 mt-1">افغانی</p>
                                        </div>
                                        <div className="p-3 bg-purple-200 rounded-full group-hover:bg-purple-300 transition-colors">
                                            <FaMoneyBillWave className="w-6 h-6 text-purple-700" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {/* Advanced Filters */}
                    <AdvancedFilter
                        onReset={resetFilters}
                        resultCount={transactions?.total || 0}
                        defaultOpen={false}
                    >
                        <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">
                                    جستجو
                                </label>
                                <div className="relative">
                                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                                    <Input
                                        placeholder="جستجو در تراکنش‌ها..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="pl-10 py-3.5 rounded-xl border-gray-300 focus:border-blue-500 focus:ring-blue-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">
                                    نوع تراکنش
                                </label>
                                <select
                                    value={typeFilter}
                                    onChange={(e) => setTypeFilter(e.target.value)}
                                    className="block w-full px-3 py-3.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                >
                                    <option value="">همه انواع</option>
                                    <option value="credit">واریز</option>
                                    <option value="debit">برداشت</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">
                                    وضعیت
                                </label>
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="block w-full px-3 py-3.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                >
                                    <option value="">همه وضعیت‌ها</option>
                                    <option value="completed">تکمیل شده</option>
                                    <option value="pending">در انتظار</option>
                                    <option value="failed">ناموفق</option>
                                    <option value="cancelled">لغو شده</option>
                                </select>
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">
                                    آژانس
                                </label>
                                <Autocomplete
                                    options={agencies || []}
                                    value={agencyFilter}
                                    onSelect={(agency) => {
                                        setAgencyFilter(agency ? agency.id.toString() : "");
                                    }}
                                    placeholder="جستجو و انتخاب آژانس..."
                                    displayKey="name"
                                    valueKey="id"
                                    searchKeys={["name", "license_number"]}
                                    clearable={true}
                                    className="w-full"
                                    noResultsText="هیچ آژانسی یافت نشد"
                                    disabled={loading}
                                    dir="rtl"
                                    maxHeight="300px"
                                />
                            </div>

                            <div>
                                <label className="text-sm font-medium text-gray-700 mb-2 block">
                                    بازه زمانی
                                </label>
                                <select
                                    value={dateRangeFilter}
                                    onChange={(e) => setDateRangeFilter(e.target.value)}
                                    className="block w-full px-3 py-3.5 border border-gray-300 rounded-xl shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                                >
                                    <option value="">همه زمان‌ها</option>
                                    <option value="today">امروز</option>
                                    <option value="week">این هفته</option>
                                    <option value="month">این ماه</option>
                                    <option value="quarter">این فصل</option>
                                    <option value="year">امسال</option>
                                </select>
                            </div>
                        </div>
                    </AdvancedFilter>

                    {/* Transactions List */}
                    <Card className="bg-white rounded-2xl shadow-lg border border-gray-100">
                        <CardHeader>
                            <CardTitle className="flex items-center space-x-2 space-x-reverse">
                                <FaWallet className="w-5 h-5 text-blue-600" />
                                <span>لیست تراکنش‌ها</span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            {loading ? (
                                <div className="p-6">
                                    <div className="flex items-center justify-center py-12">
                                        <div className="flex flex-col items-center space-y-4">
                                            <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
                                            <p className="text-sm font-medium text-gray-600">در حال بارگذاری...</p>
                                        </div>
                                    </div>
                                </div>
                            ) : (() => {
                                const transactionData = Array.isArray(transactions) ? transactions : (transactions?.data || []);
                                return transactionData && transactionData.length > 0;
                            })() ? (
                                <>
                                    {/* Desktop Table View */}
                                    <div className="hidden lg:block">
                                        <div className="overflow-x-auto">
                                            <table className="min-w-full divide-y divide-gray-200">
                                                <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                                                    <tr>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaWallet className="w-4 h-4 text-gray-500" />
                                                                <span>تراکنش</span>
                                                            </div>
                                                        </th>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaBuilding className="w-4 h-4 text-gray-500" />
                                                                <span>آژانس</span>
                                                            </div>
                                                        </th>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaMoneyBillWave className="w-4 h-4 text-gray-500" />
                                                                <span>مبلغ</span>
                                                            </div>
                                                        </th>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaCheckCircle className="w-4 h-4 text-gray-500" />
                                                                <span>وضعیت</span>
                                                            </div>
                                                        </th>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaUser className="w-4 h-4 text-gray-500" />
                                                                <span>پردازش شده توسط</span>
                                                            </div>
                                                        </th>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider border-l border-gray-200">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaClock className="w-4 h-4 text-gray-500" />
                                                                <span>تاریخ</span>
                                                            </div>
                                                        </th>
                                                        <th className="px-6 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                                <FaCog className="w-4 h-4 text-gray-500" />
                                                                <span>عملیات</span>
                                                            </div>
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody className="bg-white divide-y divide-gray-100">
                                                    {(() => {
                                                        const transactionData = Array.isArray(transactions) ? transactions : (transactions?.data || []);
                                                        return transactionData.map((transaction) => (
                                                            <tr key={transaction.id} className="hover:bg-gray-50 transition-colors">
                                                                <td className="px-6 py-5 border-l border-gray-100">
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
                                                                                #{transaction.id}
                                                                            </p>
                                                                            {transaction.reference && (
                                                                                <p className="text-xs text-gray-400">
                                                                                    مرجع: {transaction.reference}
                                                                                </p>
                                                                            )}
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-5 border-l border-gray-100">
                                                                    <div className="space-y-1">
                                                                        <div className="text-sm font-medium text-gray-900">
                                                                            {transaction.agency?.name}
                                                                        </div>
                                                                        <div className="text-sm text-gray-600">
                                                                            {transaction.agency?.license_number}
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-5 border-l border-gray-100">
                                                                    <div className="text-lg font-bold text-blue-600">
                                                                        {formatAmount(transaction.amount)}
                                                                    </div>
                                                                    {transaction.balance_after && (
                                                                        <div className="text-sm text-gray-500 whitespace-nowrap">
                                                                            موجودی: {formatAmount(transaction.balance_after)}
                                                                        </div>
                                                                    )}
                                                                </td>
                                                                <td className="px-6 py-5 border-l border-gray-100 whitespace-nowrap">
                                                                    {getStatusBadge(transaction.status)}
                                                                </td>
                                                                <td className="px-6 py-5 border-l border-gray-100">
                                                                    <div className="text-sm text-gray-600 whitespace-nowrap">
                                                                        {transaction.processed_by?.name || 'سیستم'}
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-5 border-l border-gray-100">
                                                                    <div className="text-sm text-gray-600 whitespace-nowrap">
                                                                        {formatDate(transaction.created_at)}
                                                                    </div>
                                                                </td>
                                                                <td className="px-6 py-5">
                                                                    <div className="flex items-center space-x-3 space-x-reverse">
                                                                        <button
                                                                            className="inline-flex items-center px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-all duration-200 hover:scale-105"
                                                                            title="مشاهده"
                                                                        >
                                                                            <FaEye className="w-4 h-4 ml-2" />
                                                                            مشاهده
                                                                        </button>
                                                                        {transaction.status === 'completed' && (
                                                                            <button
                                                                                className="inline-flex items-center px-3 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-all duration-200 hover:scale-105"
                                                                                title="برگرداندن"
                                                                            >
                                                                                <FaUndo className="w-4 h-4 ml-2" />
                                                                                برگرداندن
                                                                            </button>
                                                                        )}
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ));
                                                    })()}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>

                                    {/* Mobile Card View */}
                                    <div className="lg:hidden divide-y divide-gray-200">
                                        {(() => {
                                            const transactionData = Array.isArray(transactions) ? transactions : (transactions?.data || []);
                                            return transactionData.map((transaction) => (
                                                <div key={transaction.id} className="p-4 hover:bg-gray-50 transition-colors">
                                                    <div className="flex items-start justify-between">
                                                        <div className="flex items-center space-x-3 space-x-reverse">
                                                            <div className={`flex items-center justify-center w-12 h-12 rounded-full ${
                                                                transaction.type === 'credit' ? 'bg-green-100' : 'bg-red-100'
                                                            }`}>
                                                                {getStatusIcon(transaction.type)}
                                                            </div>
                                                            <div className="flex-1 min-w-0">
                                                                <h3 className="text-base font-semibold text-gray-900">
                                                                    {transaction.description || 'تراکنش کیف پول'}
                                                                </h3>
                                                                <p className="text-sm text-gray-600 mt-1">
                                                                    #{transaction.id} - {transaction.agency?.name}
                                                                </p>
                                                                <p className="text-xs text-gray-500 mt-1">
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
                                                </div>
                                            ));
                                        })()}
                                    </div>
                                </>
                            ) : (
                                <div className="text-center py-16 px-6 text-gray-500">
                                    <FaHistory className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">هیچ تراکنشی یافت نشد</h3>
                                    <p className="text-gray-500 mb-4">تراکنش‌های کیف پول بر اساس فیلترهای اعمال شده یافت نشد</p>
                                    <Button
                                        onClick={resetFilters}
                                        variant="outline"
                                        className="mt-4"
                                    >
                                        پاک کردن فیلترها
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Modern Pagination */}
                    {transactions && (
                        <ModernPagination
                            links={transactions.links}
                            meta={transactions}
                            onPageChange={() => {
                                // Scroll to top when page changes
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                        />
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}

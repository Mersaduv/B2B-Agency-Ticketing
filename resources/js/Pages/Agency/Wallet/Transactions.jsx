import React, { useState, useEffect, useRef } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import {
    FaArrowLeft,
    FaArrowUp,
    FaArrowDown,
    FaClock,
    FaCheckCircle,
    FaHistory,
    FaWallet,
    FaDownload,
    FaSync,
    FaMoneyBillWave,
    FaChartLine
} from 'react-icons/fa';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import AgencyLayout from '@/Layouts/AgencyLayout';
import BackButton from '@/Components/BackButton';
import AdvancedFilter from '@/Components/AdvancedFilter';
import FilterSelect from '@/Components/FilterSelect';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import PageActionButton from '@/Components/PageActionButton';
import { formatAmount, formatDate } from '@/Utils/formatters';
import ModernPagination from '@/Components/ModernPagination';

export default function Transactions({ transactions, filters, stats }) {
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [typeFilter, setTypeFilter] = useState(filters?.type || '');
    const [statusFilter, setStatusFilter] = useState(filters?.status || '');
    const [dateRangeFilter, setDateRangeFilter] = useState(filters?.date_range || '');
    const [loading, setLoading] = useState(false);
    const isFirstRender = useRef(true);

    const activeFilterCount = [typeFilter, statusFilter, dateRangeFilter].filter(Boolean).length;

    const typeOptions = [
        { value: 'credit', label: 'واریز' },
        { value: 'debit', label: 'برداشت' },
    ];

    const statusOptions = [
        { value: 'completed', label: 'تکمیل شده' },
        { value: 'pending', label: 'در انتظار' },
        { value: 'failed', label: 'ناموفق' },
        { value: 'cancelled', label: 'لغو شده' },
    ];

    const dateRangeOptions = [
        { value: 'today', label: 'امروز' },
        { value: 'week', label: 'این هفته' },
        { value: 'month', label: 'این ماه' },
        { value: 'quarter', label: 'این فصل' },
        { value: 'year', label: 'امسال' },
    ];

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
        if (dateRangeFilter) params.set('date_range', dateRangeFilter);

        // Reset to first page when applying filters
        if (params.toString()) {
            params.set('page', '1');
        }

        router.get("/agency/wallet/transactions", Object.fromEntries(params), {
            preserveState: true,
            replace: true,
            onFinish: () => setLoading(false)
        });
    };

    const resetFilters = () => {
        setTypeFilter('');
        setStatusFilter('');
        setDateRangeFilter('');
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
    }, [searchTerm, typeFilter, statusFilter, dateRangeFilter]);

    return (
        <AgencyLayout>
            <Head title="تاریخچه تراکنش‌ها" />

            <ListPage>
                <ListPageHeader
                    title="تاریخچه تراکنش‌ها"
                    description="تمام تراکنش‌های کیف پول شما"
                    actions={
                        <>
                            <BackButton href="/agency/wallet" label="بازگشت" />
                            <PageActionButton
                                onClick={() => router.reload({ only: ['transactions'] })}
                                icon={FaSync}
                                variant="outline"
                                disabled={loading}
                                className={loading ? '[&_svg]:animate-spin' : ''}
                            >
                                بروزرسانی
                            </PageActionButton>
                            <PageActionButton
                                href={`${route('agency.wallet.transactions.export')}${typeof window !== 'undefined' ? window.location.search : ''}`}
                                icon={FaDownload}
                                variant="outline"
                                native
                            >
                                دانلود گزارش
                            </PageActionButton>
                        </>
                    }
                />

                {stats && (
                    <StatsGrid>
                        <StatCard title="کل تراکنش‌ها" value={stats.total || 0} icon={FaChartLine} color="blue" />
                        <StatCard title="واریزها" value={stats.credits || 0} icon={FaArrowUp} color="green" />
                        <StatCard title="برداشت‌ها" value={stats.debits || 0} icon={FaArrowDown} color="red" />
                        <StatCard title="در انتظار" value={stats.pending || 0} icon={FaClock} color="yellow" />
                    </StatsGrid>
                )}

                    {/* Advanced Filters */}
                    <AdvancedFilter
                        searchValue={searchTerm}
                        onSearchChange={setSearchTerm}
                        searchPlaceholder="جستجو در تراکنش‌ها..."
                        onReset={resetFilters}
                        resultCount={transactions?.total || 0}
                        activeCount={activeFilterCount}
                    >
                        <FilterSelect
                            label="نوع تراکنش"
                            value={typeFilter}
                            onChange={(e) => setTypeFilter(e.target.value)}
                            options={typeOptions}
                            placeholder="همه انواع"
                            icon={FaMoneyBillWave}
                        />
                        <FilterSelect
                            label="وضعیت"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            options={statusOptions}
                            placeholder="همه وضعیت‌ها"
                            icon={FaCheckCircle}
                        />
                        <FilterSelect
                            label="بازه زمانی"
                            value={dateRangeFilter}
                            onChange={(e) => setDateRangeFilter(e.target.value)}
                            options={dateRangeOptions}
                            placeholder="همه زمان‌ها"
                            icon={FaClock}
                        />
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
                                                                <FaClock className="w-4 h-4 text-gray-500" />
                                                                <span>تاریخ</span>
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
                                                                                {transaction.reference && `مرجع: ${transaction.reference}`}
                                                                            </p>
                                                                        </div>
                                                                    </div>
                                                                </td>
                                                                <td dir="rtl" className="px-6 py-5 border-l border-gray-100 text-right tabular-nums">
                                                                    <div className="text-lg font-bold text-blue-600">
                                                                        {formatAmount(transaction.amount)}
                                                                    </div>
                                                                    {transaction.balance_after && (
                                                                        <div className="text-sm text-gray-500">
                                                                            موجودی: {formatAmount(transaction.balance_after)}
                                                                        </div>
                                                                    )}
                                                                </td>
                                                                <td className="px-6 py-5 border-l border-gray-100">
                                                                    {getStatusBadge(transaction.status)}
                                                                </td>
                                                                <td className="px-6 py-5 border-l border-gray-100">
                                                                    <div className="text-sm text-gray-600">
                                                                        {formatDate(transaction.created_at)}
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
                                                                    {formatDate(transaction.created_at)}
                                                                </p>
                                                                {transaction.reference && (
                                                                    <p className="text-xs text-gray-500 mt-1">
                                                                        مرجع: {transaction.reference}
                                                                    </p>
                                                                )}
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
            </ListPage>
        </AgencyLayout>
    );
}

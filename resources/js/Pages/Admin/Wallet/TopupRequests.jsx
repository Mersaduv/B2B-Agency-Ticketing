import React, { useState, useEffect } from 'react';
import { Head, Link } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Input } from '@/Components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/Components/ui/tabs';
import {
    FaSearch,
    FaFilter,
    FaCheckCircle,
    FaTimesCircle,
    FaClock,
    FaExclamationTriangle,
    FaEye,
    FaSync,
    FaArrowUp,
    FaShieldAlt
} from 'react-icons/fa';

export default function TopupRequests({ auth, topupRequests, stats, filters }) {
    const [requests, setRequests] = useState(topupRequests || []);
    const [currentStats, setCurrentStats] = useState(stats || {});
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [statusFilter, setStatusFilter] = useState(filters?.status || '');
    const [priorityFilter, setPriorityFilter] = useState(filters?.priority || '');

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('fa-AF', {
            style: 'currency',
            currency: 'AFN',
            minimumFractionDigits: 0,
        }).format(amount);
    };

    const formatDate = (date) => {
        return new Intl.DateTimeFormat('fa-AF', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        }).format(new Date(date));
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            pending: { color: 'bg-yellow-100 text-yellow-800', icon: FaClock },
            approved: { color: 'bg-green-100 text-green-800', icon: FaCheckCircle },
            rejected: { color: 'bg-red-100 text-red-800', icon: FaTimesCircle },
        };

        const config = statusConfig[status] || statusConfig.pending;
        const Icon = config.icon;

        return (
            <Badge className={config.color}>
                <Icon className="w-3 h-3 mr-1" />
                {status}
            </Badge>
        );
    };

    const getPriorityBadge = (priority) => {
        const priorityConfig = {
            low: { color: 'bg-blue-100 text-blue-800' },
            normal: { color: 'bg-gray-100 text-gray-800' },
            high: { color: 'bg-orange-100 text-orange-800' },
            urgent: { color: 'bg-red-100 text-red-800' },
        };

        const config = priorityConfig[priority] || priorityConfig.normal;

        return (
            <Badge className={config.color}>
                {priority}
            </Badge>
        );
    };

    const getRiskBadge = (riskScore) => {
        if (riskScore >= 70) {
            return <Badge className="bg-red-100 text-red-800">خطر بالا</Badge>;
        } else if (riskScore >= 40) {
            return <Badge className="bg-orange-100 text-orange-800">خطر متوسط</Badge>;
        } else {
            return <Badge className="bg-green-100 text-green-800">خطر پایین</Badge>;
        }
    };

    const refreshData = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            if (searchTerm) params.append('search', searchTerm);
            if (statusFilter) params.append('status', statusFilter);
            if (priorityFilter) params.append('priority', priorityFilter);

            const response = await fetch(`/admin/wallet/topup-requests?${params}`);
            const data = await response.json();
            setRequests(data.topup_requests);
        } catch (error) {
            console.error('Error refreshing data:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (requestId, token = null) => {
        try {
            const response = await fetch(`/admin/wallet/topup-requests/${requestId}/approve`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content,
                },
                body: JSON.stringify({ token }),
            });

            if (response.ok) {
                await refreshData();
            } else {
                const error = await response.json();
                alert(error.error || 'خطا در تأیید درخواست');
            }
        } catch (error) {
            console.error('Error approving request:', error);
            alert('خطا در تأیید درخواست');
        }
    };

    const handleReject = async (requestId) => {
        const reason = prompt('دلیل رد درخواست:');
        if (!reason) return;

        try {
            const response = await fetch(`/admin/wallet/topup-requests/${requestId}/reject`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content,
                },
                body: JSON.stringify({ reason }),
            });

            if (response.ok) {
                await refreshData();
            } else {
                const error = await response.json();
                alert(error.error || 'خطا در رد درخواست');
            }
        } catch (error) {
            console.error('Error rejecting request:', error);
            alert('خطا در رد درخواست');
        }
    };

    return (
        <AdminLayout user={auth.user}>
            <Head title="مدیریت درخواست‌های کریدیت" />

            <div className="py-6">
                <div className="max-w-7xl mx-auto sm:px-6 lg:px-8">
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6">
                            {/* Header */}
                            <div className="flex justify-between items-center mb-6">
                                <div>
                                    <h1 className="text-2xl font-bold text-gray-900">مدیریت درخواست‌های کریدیت</h1>
                                    <p className="text-gray-600">بررسی و تأیید درخواست‌های کریدیت کیف پول</p>
                                </div>
                                <Button
                                    onClick={refreshData}
                                    disabled={loading}
                                    variant="outline"
                                    size="sm"
                                >
                                    <FaSync className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                                    بروزرسانی
                                </Button>
                            </div>

                            {/* Stats Cards */}
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">کل درخواست‌ها</CardTitle>
                                        <FaArrowUp className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold">
                                            {currentStats.total_requests || 0}
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">در انتظار</CardTitle>
                                        <FaClock className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold text-yellow-600">
                                            {currentStats.pending_requests || 0}
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">مبلغ در انتظار</CardTitle>
                                        <FaArrowUp className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold text-yellow-600">
                                            {formatCurrency(currentStats.pending_amount || 0)}
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                        <CardTitle className="text-sm font-medium">مشکوک به تقلب</CardTitle>
                                        <FaShieldAlt className="h-4 w-4 text-muted-foreground" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-2xl font-bold text-red-600">
                                            {currentStats.fraud_suspected || 0}
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Filters */}
                            <Card className="mb-6">
                                <CardHeader>
                                    <CardTitle className="flex items-center">
                                        <FaFilter className="w-4 h-4 mr-2" />
                                        فیلترها
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                        <div>
                                            <label className="text-sm font-medium mb-2 block">جستجو</label>
                                            <div className="relative">
                                                <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                                                <Input
                                                    placeholder="جستجو در آژانس‌ها..."
                                                    value={searchTerm}
                                                    onChange={(e) => setSearchTerm(e.target.value)}
                                                    className="pl-10"
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="text-sm font-medium mb-2 block">وضعیت</label>
                                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="همه وضعیت‌ها" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="">همه وضعیت‌ها</SelectItem>
                                                    <SelectItem value="pending">در انتظار</SelectItem>
                                                    <SelectItem value="approved">تأیید شده</SelectItem>
                                                    <SelectItem value="rejected">رد شده</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div>
                                            <label className="text-sm font-medium mb-2 block">اولویت</label>
                                            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="همه اولویت‌ها" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="">همه اولویت‌ها</SelectItem>
                                                    <SelectItem value="low">پایین</SelectItem>
                                                    <SelectItem value="normal">عادی</SelectItem>
                                                    <SelectItem value="high">بالا</SelectItem>
                                                    <SelectItem value="urgent">فوری</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="flex items-end">
                                            <Button onClick={refreshData} className="w-full">
                                                اعمال فیلتر
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Requests List */}
                            <Card>
                                <CardHeader>
                                    <CardTitle>درخواست‌های کریدیت</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        {requests.length > 0 ? (
                                            requests.map((request) => (
                                                <div
                                                    key={request.id}
                                                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                                                >
                                                    <div className="flex items-center space-x-4">
                                                        <div className="p-2 rounded-full bg-blue-100 text-blue-600">
                                                            <FaArrowUp className="w-4 h-4" />
                                                        </div>
                                                        <div>
                                                            <p className="font-medium">
                                                                درخواست #{request.id} - {request.agency.name}
                                                            </p>
                                                            <p className="text-sm text-gray-500">
                                                                {request.agency.license_number} • {formatDate(request.created_at)}
                                                            </p>
                                                            {request.notes && (
                                                                <p className="text-sm text-gray-600 mt-1">
                                                                    {request.notes}
                                                                </p>
                                                            )}
                                                            {request.is_fraud_suspected && (
                                                                <div className="flex items-center mt-1">
                                                                    <FaExclamationTriangle className="w-4 h-4 text-red-500 mr-1" />
                                                                    <span className="text-sm text-red-600">مشکوک به تقلب</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="text-right space-y-2">
                                                        <p className="font-bold text-blue-600">
                                                            {formatCurrency(request.amount)}
                                                        </p>
                                                        <div className="flex gap-2">
                                                            {getStatusBadge(request.status)}
                                                            {getPriorityBadge(request.priority)}
                                                        </div>
                                                        {request.risk_score && (
                                                            <div>
                                                                {getRiskBadge(request.risk_score)}
                                                            </div>
                                                        )}
                                                        {request.rejection_reason && (
                                                            <p className="text-sm text-red-600">
                                                                {request.rejection_reason}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <Link href={`/admin/wallet/topup-requests/${request.id}`}>
                                                            <Button variant="outline" size="sm">
                                                                <FaEye className="w-4 h-4 mr-1" />
                                                                جزئیات
                                                            </Button>
                                                        </Link>
                                                        {request.status === 'pending' && (
                                                            <>
                                                                <Button
                                                                    onClick={() => handleApprove(request.id)}
                                                                    size="sm"
                                                                    className="bg-green-600 hover:bg-green-700"
                                                                >
                                                                    <FaCheckCircle className="w-4 h-4 mr-1" />
                                                                    تأیید
                                                                </Button>
                                                                <Button
                                                                    onClick={() => handleReject(request.id)}
                                                                    size="sm"
                                                                    variant="destructive"
                                                                >
                                                                    <FaTimesCircle className="w-4 h-4 mr-1" />
                                                                    رد
                                                                </Button>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-center py-8 text-gray-500">
                                                هیچ درخواست کریدیتی یافت نشد
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

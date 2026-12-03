import React, { useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import BackButton from '@/Components/BackButton';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import PageActionButton from '@/Components/PageActionButton';
import SeatMap from '@/Components/SeatMap';
import { normalizeTripSeats, resolveBusTypeFromTrip } from '@/Utils/seatMapData';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Badge } from '@/Components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import {
    Calendar,
    Clock,
    MapPin,
    Bus,
    Users,
    DollarSign,
    TrendingUp,
    CheckCircle,
    XCircle,
    BarChart3,
    User,
    Phone,
    Eye,
    Square,
} from 'lucide-react';
import { formatCurrency, formatDate, formatNumber } from '@/Utils/formatters';

const STATUS_LABELS = {
    active: 'فعال',
    inactive: 'غیرفعال',
    completed: 'تکمیل شده',
    cancelled: 'لغو شده',
};

const STATUS_CLASSES = {
    active: 'bg-green-100 text-green-800',
    inactive: 'bg-gray-100 text-gray-800',
    completed: 'bg-blue-100 text-blue-800',
    cancelled: 'bg-red-100 text-red-800',
};

const BOOKING_STATUS_LABELS = {
    confirmed: 'تایید شده',
    pending: 'در انتظار',
    cancelled: 'لغو شده',
    completed: 'تکمیل شده',
};

export default function AdminTripShow({ trip, stats }) {
    const [statusLoading, setStatusLoading] = useState(false);
    const tripSeats = useMemo(() => normalizeTripSeats(trip), [trip]);

    const handleStatusChange = (newStatus) => {
        setStatusLoading(true);
        router.post(route('admin.trips.update-status', trip.id), { status: newStatus }, {
            preserveScroll: true,
            onFinish: () => setStatusLoading(false),
        });
    };

    const formatTime = (time) => {
        if (!time) return '—';
        return new Date(`2000-01-01T${time}`).toLocaleTimeString('fa-IR', {
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const getSeatNumber = (booking) =>
        booking.seat?.seat_no || booking.tripSeat?.seat_no || booking.seat?.seat_number || '—';

    return (
        <AdminLayout>
            <Head title={`جزئیات سفر - ${trip.trip_code || `سفر #${trip.id}`}`} />

            <ListPage>
                <div className="flex items-start gap-3">
                    <BackButton href={route('admin.trips.index')} />
                    <ListPageHeader
                        className="flex-1"
                        title={trip.trip_code || `سفر #${trip.id}`}
                        description={`${trip.route?.origin} ← ${trip.route?.destination}`}
                        actions={
                            <PageActionButton href={route('admin.trips.analytics')} icon={BarChart3} variant="outline">
                                گزارشات
                            </PageActionButton>
                        }
                    />
                </div>

                <StatsGrid>
                    <StatCard title="کل صندلی‌ها" value={formatNumber(stats.total_seats)} icon={Users} color="blue" />
                    <StatCard title="اشغال شده" value={formatNumber(stats.occupied_seats)} icon={CheckCircle} color="green" />
                    <StatCard title="درصد اشغال" value={`${stats.occupancy_percentage}%`} icon={TrendingUp} color="yellow" />
                    <StatCard title="کل درآمد" value={formatCurrency(stats.total_revenue)} icon={DollarSign} color="emerald" />
                </StatsGrid>

                <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <span className={`px-3 py-1 rounded-full text-sm font-medium ${STATUS_CLASSES[trip.status] || STATUS_CLASSES.inactive}`}>
                                {STATUS_LABELS[trip.status] || trip.status}
                            </span>
                            <span className="text-sm text-gray-600">
                                ایجاد شده: {formatDate(trip.created_at)}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-600">تغییر وضعیت:</span>
                            <Select value={trip.status} onValueChange={handleStatusChange} disabled={statusLoading}>
                                <SelectTrigger className="w-44">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="active">فعال</SelectItem>
                                    <SelectItem value="inactive">غیرفعال</SelectItem>
                                    <SelectItem value="completed">تکمیل شده</SelectItem>
                                    <SelectItem value="cancelled">لغو شده</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {tripSeats.length > 0 && (
                    <Card className="border border-gray-200 shadow-sm">
                        <CardHeader>
                            <CardTitle>نقشه صندلی‌ها</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <SeatMap
                                seatList={tripSeats}
                                busType={resolveBusTypeFromTrip(trip)}
                                readOnly
                            />
                        </CardContent>
                    </Card>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        <Card className="border border-gray-200 shadow-sm">
                            <CardHeader>
                                <CardTitle>اطلاعات سفر</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="flex items-center gap-2">
                                        <Bus className="w-4 h-4 text-gray-500 shrink-0" />
                                        <span className="text-sm text-gray-600">شرکت:</span>
                                        <span className="font-medium">{trip.company?.name}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <MapPin className="w-4 h-4 text-gray-500 shrink-0" />
                                        <span className="text-sm text-gray-600">مسیر:</span>
                                        <span className="font-medium">{trip.route?.origin} ← {trip.route?.destination}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Calendar className="w-4 h-4 text-gray-500 shrink-0" />
                                        <span className="text-sm text-gray-600">تاریخ:</span>
                                        <span className="font-medium">{formatDate(trip.departure_date)}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Clock className="w-4 h-4 text-gray-500 shrink-0" />
                                        <span className="text-sm text-gray-600">ساعت:</span>
                                        <span className="font-medium">{formatTime(trip.departure_time)}</span>
                                    </div>
                                </div>

                                {trip.description && (
                                    <div>
                                        <span className="text-sm text-gray-600">توضیحات:</span>
                                        <p className="mt-1 text-gray-900">{trip.description}</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card className="border border-gray-200 shadow-sm">
                            <CardHeader>
                                <CardTitle>اطلاعات وسیله نقلیه</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <span className="text-sm text-gray-600">نوع وسیله:</span>
                                        <p className="font-medium">{trip.vehicle?.bus_type || trip.vehicle?.type || 'نامشخص'}</p>
                                    </div>
                                    <div>
                                        <span className="text-sm text-gray-600">شماره اتوبوس:</span>
                                        <p className="font-medium">{trip.vehicle?.bus_number || trip.vehicle?.plate_number || 'نامشخص'}</p>
                                    </div>
                                    <div>
                                        <span className="text-sm text-gray-600">ظرفیت:</span>
                                        <p className="font-medium">{formatNumber(trip.total_seats)} صندلی</p>
                                    </div>
                                    <div>
                                        <span className="text-sm text-gray-600">قیمت پایه:</span>
                                        <p className="font-medium">{formatCurrency(trip.base_price)}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border border-gray-200 shadow-sm">
                            <CardHeader>
                                <CardTitle>رزروها ({trip.bookings?.length || 0})</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {trip.bookings?.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-gray-200 text-sm">
                                            <thead className="bg-gray-50">
                                                <tr>
                                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">مسافر</th>
                                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">تماس</th>
                                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">صندلی</th>
                                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">مبلغ</th>
                                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">وضعیت</th>
                                                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">عملیات</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {trip.bookings.map((booking) => (
                                                    <tr key={booking.id} className="hover:bg-gray-50">
                                                        <td className="px-4 py-3 font-medium text-gray-900">{booking.passenger_name}</td>
                                                        <td className="px-4 py-3 text-gray-600">{booking.passenger_phone || '—'}</td>
                                                        <td className="px-4 py-3 text-gray-600">{getSeatNumber(booking)}</td>
                                                        <td dir="rtl" className="px-4 py-3 text-right tabular-nums text-gray-900">{formatCurrency(booking.final_amount || booking.total_amount)}</td>
                                                        <td className="px-4 py-3">
                                                            <Badge variant={booking.status === 'confirmed' ? 'success' : booking.status === 'cancelled' ? 'danger' : 'warning'}>
                                                                {BOOKING_STATUS_LABELS[booking.status] || booking.status}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                onClick={() => router.get(route('admin.bookings.show', booking.id))}
                                                                className="text-blue-600 bg-blue-50 hover:bg-blue-100 border-blue-200"
                                                            >
                                                                <Eye className="w-4 h-4 ml-1" />
                                                                جزئیات
                                                            </Button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                ) : (
                                    <div className="text-center py-8">
                                        <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                                        <p className="text-gray-500">هیچ رزروی برای این سفر ثبت نشده است</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    <div className="space-y-6">
                        <Card className="border border-gray-200 shadow-sm">
                            <CardHeader>
                                <CardTitle>وضعیت رزروها</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-600">تایید شده</span>
                                    <Badge variant="success">{formatNumber(stats.confirmed_bookings)}</Badge>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-600">در انتظار</span>
                                    <Badge variant="warning">{formatNumber(stats.pending_bookings)}</Badge>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-sm text-gray-600">لغو شده</span>
                                    <Badge variant="danger">{formatNumber(stats.cancelled_bookings)}</Badge>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border border-gray-200 shadow-sm">
                            <CardHeader>
                                <CardTitle>خلاصه ظرفیت</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3 text-sm">
                                <div className="flex justify-between">
                                    <span className="text-gray-600">صندلی آزاد</span>
                                    <span className="font-medium">{formatNumber(stats.available_seats)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600">صندلی اشغال</span>
                                    <span className="font-medium">{formatNumber(stats.occupied_seats)}</span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                                    <div
                                        className="bg-blue-600 h-2 rounded-full transition-all"
                                        style={{ width: `${Math.min(stats.occupancy_percentage || 0, 100)}%` }}
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </ListPage>
        </AdminLayout>
    );
}

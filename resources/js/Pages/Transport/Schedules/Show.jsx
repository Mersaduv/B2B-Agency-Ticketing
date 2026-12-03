import { Head, Link, useForm, usePage } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import BackButton from '@/Components/BackButton';
import { Card, CardContent, CardHeader, CardTitle } from '@/Components/ui/card';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Badge } from '@/Components/ui/badge';
import { formatDeparture } from '@/Utils/formatters';
import JalaliDateInput from '@/Components/JalaliDateInput';
import { asList } from '@/Utils/pageList';

function cityName(city) {
    return city?.name || '—';
}

export default function ShowSchedule({ schedule }) {
    const { flash } = usePage().props;
    const { data, setData, post, processing } = useForm({
        date: new Date().toISOString().slice(0, 10),
    });

    const origin = cityName(schedule.route?.origin_city || schedule.route?.originCity);
    const destination = cityName(schedule.route?.destination_city || schedule.route?.destinationCity);
    const trips = asList(schedule.generated_trips || schedule.generatedTrips || []);

    const generate = (e) => {
        e.preventDefault();
        post(route('transport.schedules.generate-trip', schedule.id));
    };

    return (
        <TransportOperatorLayout title="جزئیات برنامه سفر">
            <Head title={`${origin} → ${destination}`} />
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <BackButton />
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">{origin} → {destination}</h1>
                            <p className="text-gray-600">برنامه تکرارشونده و سفرهای تولیدشده</p>
                        </div>
                    </div>
                    <Link href={route('transport.schedules.edit', schedule.id)}>
                        <Button variant="outline">ویرایش</Button>
                    </Link>
                </div>

                {flash?.success && <div className="rounded-lg bg-green-50 text-green-800 px-4 py-3">{flash.success}</div>}
                {flash?.error && <div className="rounded-lg bg-red-50 text-red-800 px-4 py-3">{flash.error}</div>}

                <Card>
                    <CardHeader>
                        <CardTitle>مشخصات</CardTitle>
                    </CardHeader>
                    <CardContent className="grid md:grid-cols-2 gap-3 text-sm">
                        <p>نوع وسیله: {schedule.vehicle_type?.name || schedule.vehicleType?.name}</p>
                        <p>ساعت حرکت: {String(schedule.departure_time || '').slice(0, 5)}</p>
                        <p>رسیدن تقریبی: {String(schedule.arrival_estimated_time || '—').slice(0, 5)}</p>
                        <p>قیمت پایه: {Number(schedule.base_price || 0).toLocaleString()} افغانی</p>
                        <p>کمیسیون: {schedule.commission_percent}%</p>
                        <p>روزها: {schedule.days_of_week_names}</p>
                        <p>ترمینال مبدأ: {schedule.departure_terminal?.name || schedule.departureTerminal?.name}</p>
                        <p>ترمینال مقصد: {schedule.arrival_terminal?.name || schedule.arrivalTerminal?.name}</p>
                        <p>
                            وضعیت:{' '}
                            <Badge variant={schedule.is_active ? 'success' : 'secondary'}>
                                {schedule.is_active ? 'فعال' : 'غیرفعال'}
                            </Badge>
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>تولید سفر برای یک تاریخ</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={generate} className="flex flex-wrap items-end gap-3">
                            <div>
                                <label className="block text-sm mb-1">تاریخ حرکت</label>
                                <JalaliDateInput value={data.date} onChange={(v) => setData('date', v)} />
                            </div>
                            <Button type="submit" disabled={processing || !schedule.is_active}>تولید سفر</Button>
                        </form>
                        {!schedule.is_active && (
                            <p className="text-sm text-amber-700 mt-2">برای تولید سفر ابتدا برنامه را فعال کنید.</p>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>سفرهای اخیر این برنامه</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {trips.length === 0 ? (
                            <p className="text-gray-500">هنوز سفری از این برنامه ساخته نشده است.</p>
                        ) : (
                            <div className="divide-y">
                                {trips.map((trip) => (
                                    <div key={trip.id} className="py-3 flex items-center justify-between">
                                        <span>
                                            {formatDeparture(trip.departure_date, trip.departure_time)} — {trip.status}
                                        </span>
                                        <Link href={`/transport/trips/${trip.id}`} className="text-sky-700 text-sm">
                                            مشاهده سفر
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </TransportOperatorLayout>
    );
}

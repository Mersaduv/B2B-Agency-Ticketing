import { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { Button } from '@/Components/ui/button';
import { Input } from '@/Components/ui/input';
import { Label } from '@/Components/ui/label';
import { Textarea } from '@/Components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/Components/ui/select';
import JalaliDateInput from '@/Components/JalaliDateInput';
import { asList } from '@/Utils/pageList';

const WEEK_DAYS = [
    { value: 6, label: 'شنبه' },
    { value: 0, label: 'یکشنبه' },
    { value: 1, label: 'دوشنبه' },
    { value: 2, label: 'سه‌شنبه' },
    { value: 3, label: 'چهارشنبه' },
    { value: 4, label: 'پنج‌شنبه' },
    { value: 5, label: 'جمعه' },
];

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

function dateInputValue(value) {
    if (!value) return '';
    return String(value).slice(0, 10);
}

function cityName(city) {
    return city?.name || '';
}

function routeLabel(route) {
    const origin = cityName(route.origin_city || route.originCity);
    const dest = cityName(route.destination_city || route.destinationCity);
    return `${origin} → ${dest}`;
}

function terminalLabel(terminal) {
    const city = cityName(terminal.city);
    return city ? `${terminal.name} (${city})` : terminal.name;
}

export default function ScheduleForm({ routes: routesProp = [], vehicleTypes: vehicleTypesProp = [], terminals: terminalsProp = [], schedule = null }) {
    const routes = asList(routesProp);
    const vehicleTypes = asList(vehicleTypesProp);
    const terminals = asList(terminalsProp);
    const isEdit = Boolean(schedule?.id);

    const { data, setData, post, put, processing, errors, transform } = useForm({
        route_id: schedule?.route_id ? String(schedule.route_id) : '',
        vehicle_type_id: schedule?.vehicle_type_id ? String(schedule.vehicle_type_id) : '',
        departure_terminal_id: schedule?.departure_terminal_id ? String(schedule.departure_terminal_id) : '',
        arrival_terminal_id: schedule?.arrival_terminal_id ? String(schedule.arrival_terminal_id) : '',
        departure_time: schedule?.departure_time ? String(schedule.departure_time).slice(0, 5) : '',
        arrival_estimated_time: schedule?.arrival_estimated_time ? String(schedule.arrival_estimated_time).slice(0, 5) : '',
        days_of_week: schedule?.days_of_week || ALL_DAYS,
        recurrence_type: schedule?.recurrence_type || 'daily',
        base_price: schedule?.base_price ?? '',
        commission_percent: schedule?.commission_percent ?? 0,
        notes: schedule?.notes || '',
        valid_from: dateInputValue(schedule?.valid_from),
        valid_until: dateInputValue(schedule?.valid_until),
        is_active: schedule?.is_active ?? true,
    });

    useEffect(() => {
        if (data.recurrence_type === 'daily') {
            setData('days_of_week', ALL_DAYS);
        }
    }, [data.recurrence_type]);

    const selectedRoute = routes.find((route) => String(route.id) === String(data.route_id));
    const originCityId = selectedRoute?.origin_city_id;
    const destinationCityId = selectedRoute?.destination_city_id;

    const departureTerminals = terminals.filter((terminal) => !originCityId || terminal.city_id === originCityId);
    const arrivalTerminals = terminals.filter((terminal) => !destinationCityId || terminal.city_id === destinationCityId);

    const toggleDay = (day) => {
        if (data.recurrence_type === 'daily') return;
        const current = data.days_of_week.map(Number);
        const next = current.includes(day)
            ? current.filter((item) => item !== day)
            : [...current, day];
        setData('days_of_week', next);
    };

    const submit = (e) => {
        e.preventDefault();
        transform((form) => ({
            ...form,
            days_of_week: form.recurrence_type === 'daily'
                ? ALL_DAYS
                : (form.days_of_week || []).map(Number),
        }));

        if (isEdit) {
            put(route('transport.schedules.update', schedule.id));
        } else {
            post(route('transport.schedules.store'));
        }
    };

    return (
        <form onSubmit={submit} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-4">
                <div>
                    <Label className="mb-1 block">مسیر</Label>
                    <Select value={data.route_id} onValueChange={(value) => {
                        setData('route_id', value);
                        setData('departure_terminal_id', '');
                        setData('arrival_terminal_id', '');
                    }}>
                        <SelectTrigger><SelectValue placeholder="انتخاب مسیر" /></SelectTrigger>
                        <SelectContent>
                            {routes.map((route) => (
                                <SelectItem key={route.id} value={String(route.id)}>{routeLabel(route)}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {errors.route_id && <p className="text-sm text-red-600 mt-1">{errors.route_id}</p>}
                </div>

                <div>
                    <Label className="mb-1 block">نوع وسیله</Label>
                    <Select value={data.vehicle_type_id} onValueChange={(value) => setData('vehicle_type_id', value)}>
                        <SelectTrigger><SelectValue placeholder="نوع اتوبوس" /></SelectTrigger>
                        <SelectContent>
                            {vehicleTypes.map((type) => (
                                <SelectItem key={type.id} value={String(type.id)}>{type.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {errors.vehicle_type_id && <p className="text-sm text-red-600 mt-1">{errors.vehicle_type_id}</p>}
                </div>

                <div>
                    <Label className="mb-1 block">ترمینال مبدأ</Label>
                    <Select value={data.departure_terminal_id} onValueChange={(value) => setData('departure_terminal_id', value)}>
                        <SelectTrigger><SelectValue placeholder="ترمینال مبدأ" /></SelectTrigger>
                        <SelectContent>
                            {departureTerminals.map((terminal) => (
                                <SelectItem key={terminal.id} value={String(terminal.id)}>{terminalLabel(terminal)}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {errors.departure_terminal_id && <p className="text-sm text-red-600 mt-1">{errors.departure_terminal_id}</p>}
                    {selectedRoute && departureTerminals.length === 0 && (
                        <p className="text-sm text-amber-700 mt-1">برای شهر مبدأ این مسیر ترمینالی ثبت نشده است.</p>
                    )}
                </div>

                <div>
                    <Label className="mb-1 block">ترمینال مقصد</Label>
                    <Select value={data.arrival_terminal_id} onValueChange={(value) => setData('arrival_terminal_id', value)}>
                        <SelectTrigger><SelectValue placeholder="ترمینال مقصد" /></SelectTrigger>
                        <SelectContent>
                            {arrivalTerminals.map((terminal) => (
                                <SelectItem key={terminal.id} value={String(terminal.id)}>{terminalLabel(terminal)}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    {errors.arrival_terminal_id && <p className="text-sm text-red-600 mt-1">{errors.arrival_terminal_id}</p>}
                    {selectedRoute && arrivalTerminals.length === 0 && (
                        <p className="text-sm text-amber-700 mt-1">برای شهر مقصد این مسیر ترمینالی ثبت نشده است.</p>
                    )}
                </div>

                <div>
                    <Label className="mb-1 block">ساعت حرکت</Label>
                    <Input type="time" value={data.departure_time} onChange={(e) => setData('departure_time', e.target.value)} />
                    {errors.departure_time && <p className="text-sm text-red-600 mt-1">{errors.departure_time}</p>}
                </div>

                <div>
                    <Label className="mb-1 block">ساعت تقریبی رسیدن</Label>
                    <Input type="time" value={data.arrival_estimated_time} onChange={(e) => setData('arrival_estimated_time', e.target.value)} />
                    {errors.arrival_estimated_time && <p className="text-sm text-red-600 mt-1">{errors.arrival_estimated_time}</p>}
                </div>

                <div>
                    <Label className="mb-1 block">نوع تکرار</Label>
                    <Select value={data.recurrence_type} onValueChange={(value) => setData('recurrence_type', value)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="daily">روزانه (هر روز)</SelectItem>
                            <SelectItem value="weekly">هفتگی (روزهای انتخابی)</SelectItem>
                            <SelectItem value="custom">سفارشی</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div>
                    <Label className="mb-1 block">قیمت پایه (افغانی)</Label>
                    <Input type="number" min="0" value={data.base_price} onChange={(e) => setData('base_price', e.target.value)} />
                    {errors.base_price && <p className="text-sm text-red-600 mt-1">{errors.base_price}</p>}
                </div>

                <div>
                    <Label className="mb-1 block">کمیسیون آژانس (%)</Label>
                    <Input type="number" min="0" max="100" value={data.commission_percent} onChange={(e) => setData('commission_percent', e.target.value)} />
                </div>

                <div>
                    <Label className="mb-1 block">معتبر از</Label>
                    <JalaliDateInput value={data.valid_from} onChange={(v) => setData('valid_from', v)} />
                </div>

                <div>
                    <Label className="mb-1 block">معتبر تا</Label>
                    <JalaliDateInput value={data.valid_until} onChange={(v) => setData('valid_until', v)} />
                    {errors.valid_until && <p className="text-sm text-red-600 mt-1">{errors.valid_until}</p>}
                </div>
            </div>

            <div>
                <Label className="mb-2 block">روزهای هفته</Label>
                <div className="flex flex-wrap gap-2">
                    {WEEK_DAYS.map((day) => {
                        const selected = data.days_of_week.map(Number).includes(day.value);
                        return (
                            <button
                                type="button"
                                key={day.value}
                                onClick={() => toggleDay(day.value)}
                                className={`px-3 py-1 rounded-lg border text-sm ${selected ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-gray-700'}`}
                            >
                                {day.label}
                            </button>
                        );
                    })}
                </div>
                {errors.days_of_week && <p className="text-sm text-red-600 mt-1">{errors.days_of_week}</p>}
            </div>

            <div>
                <Label className="mb-1 block">یادداشت داخلی</Label>
                <Textarea value={data.notes} onChange={(e) => setData('notes', e.target.value)} rows={3} />
            </div>

            {isEdit && (
                <label className="flex items-center gap-2">
                    <input
                        type="checkbox"
                        checked={!!data.is_active}
                        onChange={(e) => setData('is_active', e.target.checked)}
                    />
                    برنامه فعال باشد
                </label>
            )}

            <Button type="submit" disabled={processing}>
                {isEdit ? 'ذخیره تغییرات' : 'ایجاد برنامه'}
            </Button>
        </form>
    );
}

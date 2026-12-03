import { Head, useForm } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import BackButton from '@/Components/BackButton';
import JalaliDateInput from '@/Components/JalaliDateInput';
import { asList } from '@/Utils/pageList';

export default function Maintenance({ maintenances = [], vehicles = [] }) {
    const vehicleItems = asList(vehicles);
    const maintenanceItems = asList(maintenances);
    const { data, setData, post, processing, errors, reset } = useForm({
        vehicle_id: vehicleItems[0]?.id || '',
        type: 'routine',
        description: '',
        cost: '',
        date: new Date().toISOString().slice(0, 10),
        next_service_date: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post('/transport/fleet/maintenance', {
            onSuccess: () => reset('description', 'cost'),
        });
    };

    return (
        <TransportOperatorLayout title="سرویس و تعمیرات">
            <Head title="سرویس و تعمیرات" />
            <BackButton />
            <h1 className="text-2xl font-bold my-4">سرویس‌ها و تعمیرات</h1>
            <form onSubmit={submit} className="rounded-xl border bg-white p-6 mb-6 grid md:grid-cols-2 gap-4">
                <select className="border rounded px-3 py-2" value={data.vehicle_id} onChange={(e) => setData('vehicle_id', e.target.value)}>
                    {vehicleItems.map((vehicle) => (
                        <option key={vehicle.id} value={vehicle.id}>{vehicle.bus_number}</option>
                    ))}
                </select>
                <select className="border rounded px-3 py-2" value={data.type} onChange={(e) => setData('type', e.target.value)}>
                    <option value="routine">دوره‌ای</option>
                    <option value="repair">تعمیر</option>
                    <option value="emergency">اضطراری</option>
                </select>
                <input className="border rounded px-3 py-2 md:col-span-2" placeholder="شرح" value={data.description} onChange={(e) => setData('description', e.target.value)} />
                {errors.description && <p className="text-red-600 text-sm">{errors.description}</p>}
                <input type="number" className="border rounded px-3 py-2" placeholder="هزینه" value={data.cost} onChange={(e) => setData('cost', e.target.value)} />
                <JalaliDateInput value={data.date} onChange={(v) => setData('date', v)} inputClass="border rounded px-3 py-2" />
                <JalaliDateInput value={data.next_service_date} onChange={(v) => setData('next_service_date', v)} inputClass="border rounded px-3 py-2" />
                <button disabled={processing} className="px-4 py-2 rounded-lg bg-sky-600 text-white">ثبت سرویس</button>
            </form>
            <div className="rounded-xl border bg-white overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="p-3 text-right">اتوبوس</th>
                            <th className="p-3 text-right">نوع</th>
                            <th className="p-3 text-right">شرح</th>
                            <th className="p-3 text-right">هزینه</th>
                            <th className="p-3 text-right">تاریخ</th>
                        </tr>
                    </thead>
                    <tbody>
                        {maintenanceItems.map((item) => (
                            <tr key={item.id} className="border-t">
                                <td className="p-3">{item.vehicle?.bus_number}</td>
                                <td className="p-3">{item.type}</td>
                                <td className="p-3">{item.description}</td>
                                <td className="p-3">{item.cost}</td>
                                <td className="p-3">{item.date}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {maintenances.length === 0 && <p className="p-6 text-gray-500">سرویسی ثبت نشده است.</p>}
            </div>
        </TransportOperatorLayout>
    );
}

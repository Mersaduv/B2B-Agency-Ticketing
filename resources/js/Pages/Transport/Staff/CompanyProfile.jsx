import { Head, useForm } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import BackButton from '@/Components/BackButton';

const labels = {
    name: 'نام شرکت',
    phone: 'تلفن',
    email: 'ایمیل',
    city: 'شهر',
    address: 'آدرس',
    description: 'توضیحات',
};

export default function CompanyProfile({ company }) {
    const { data, setData, put, processing, errors } = useForm({
        name: company?.name || '',
        phone: company?.phone || '',
        email: company?.email || '',
        address: company?.address || '',
        city: company?.city || '',
        description: company?.description || '',
    });

    const submit = (e) => {
        e.preventDefault();
        put('/transport/staff/company-profile');
    };

    return (
        <TransportOperatorLayout title="پروفایل شرکت">
            <Head title="پروفایل شرکت" />
            <BackButton />
            <h1 className="text-2xl font-bold my-4">پروفایل شرکت</h1>
            <form onSubmit={submit} className="rounded-xl border bg-white p-6 max-w-xl space-y-4">
                {Object.keys(labels).map((field) => (
                    <div key={field}>
                        <label className="block text-sm mb-1">{labels[field]}</label>
                        <input
                            className="w-full border rounded px-3 py-2"
                            value={data[field]}
                            onChange={(e) => setData(field, e.target.value)}
                        />
                        {errors[field] && <p className="text-red-600 text-sm">{errors[field]}</p>}
                    </div>
                ))}
                <button disabled={processing} className="px-4 py-2 rounded-lg bg-sky-600 text-white">ذخیره</button>
            </form>
        </TransportOperatorLayout>
    );
}

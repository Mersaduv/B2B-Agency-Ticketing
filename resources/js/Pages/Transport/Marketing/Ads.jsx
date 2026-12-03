import { Head } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import { useState } from 'react';

export default function Ads({ campaigns = [] }) {
    const [title, setTitle] = useState('');
    const [drafts, setDrafts] = useState(campaigns);

    return (
        <TransportOperatorLayout title="تبلیغات">
            <Head title="تبلیغات" />
            <ListPage>
                <ListPageHeader
                    title="تبلیغات"
                    description="فقط رابط کاربری برای تصمیم‌گیری بعدی. کمپین در سرور ذخیره یا پخش نمی‌شود چون کانال مسافر نهایی هنوز در محدوده محصول نیست."
                />
                <div className="rounded-xl border bg-white p-4 space-y-3">
                    <label className="block text-sm text-gray-600">عنوان کمپین (پیش‌نمایش)</label>
                    <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full rounded-lg border-gray-300"
                        placeholder="مثلاً تخفیف مسیر کابل — هرات"
                    />
                    <button
                        type="button"
                        className="px-4 py-2 rounded-lg bg-sky-700 text-white"
                        onClick={() => {
                            if (!title.trim()) return;
                            setDrafts((prev) => [{ id: Date.now(), title, status: 'پیش‌نویس محلی' }, ...prev]);
                            setTitle('');
                        }}
                    >
                        افزودن به پیش‌نویس محلی
                    </button>
                </div>
                <div className="rounded-xl border bg-white overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                {['کمپین', 'وضعیت'].map((h) => (
                                    <th key={h} className="p-3 text-right">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {drafts.map((campaign) => (
                                <tr key={campaign.id} className="border-t">
                                    <td className="p-3">{campaign.title}</td>
                                    <td className="p-3">{campaign.status || 'پیش‌نویس محلی'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {drafts.length === 0 && <p className="p-6 text-gray-500">کمپین ذخیره‌شده‌ای در سرور وجود ندارد.</p>}
                </div>
            </ListPage>
        </TransportOperatorLayout>
    );
}

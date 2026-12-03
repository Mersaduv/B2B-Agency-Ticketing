import { Head } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import { useState } from 'react';

export default function Passengers({ templates = [] }) {
    const [rows, setRows] = useState(templates);

    return (
        <TransportOperatorLayout title="اطلاع‌رسانی مسافران">
            <Head title="اطلاع‌رسانی مسافران" />
            <ListPage>
                <ListPageHeader
                    title="اطلاع‌رسانی به مسافران"
                    description="این صفحه فقط پیش‌نمایش تنظیمات است. ارسال واقعی SMS/واتساپ هنوز فعال نشده و نیاز به تصمیم محصول و ارائه‌دهنده پیامک دارد."
                />
                <div className="rounded-xl border bg-amber-50 text-amber-900 p-4 text-sm">
                    کانال ارسال، متن پیام و زمان‌بندی تا نهایی شدن قرارداد پیامکی ذخیره عملیاتی نمی‌شود.
                </div>
                <div className="rounded-xl border bg-white overflow-hidden">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                {['قالب', 'کانال', 'وضعیت پیشنهادی'].map((h) => (
                                    <th key={h} className="p-3 text-right">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((row) => (
                                <tr key={row.id} className="border-t">
                                    <td className="p-3">{row.title}</td>
                                    <td className="p-3">{row.channel}</td>
                                    <td className="p-3">
                                        <label className="inline-flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={row.enabled}
                                                onChange={() => setRows((prev) => prev.map((item) => (
                                                    item.id === row.id ? { ...item, enabled: !item.enabled } : item
                                                )))}
                                            />
                                            پیش‌نمایش فعال
                                        </label>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </ListPage>
        </TransportOperatorLayout>
    );
}

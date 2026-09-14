import DataTablePage from '@/Components/DataTablePage';

export default function BaseFares({ schedules = [] }) {
    return (
        <DataTablePage
            title="تعرفه‌های پایه"
            description="قیمت برنامه‌های تکرارشونده — ویرایش از صفحه برنامه سفر"
            columns={['مسیر', 'ساعت', 'قیمت', 'کمیسیون']}
            rows={schedules.map((schedule) => ({
                id: schedule.id,
                cells: [
                    { href: `/transport/schedules/${schedule.id}/edit`, label: `${schedule.route?.origin_city?.name || '—'} → ${schedule.route?.destination_city?.name || '—'}` },
                    String(schedule.departure_time || '').slice(0, 5),
                    Number(schedule.base_price || 0).toLocaleString(),
                    `${schedule.commission_percent}%`,
                ],
            }))}
        />
    );
}

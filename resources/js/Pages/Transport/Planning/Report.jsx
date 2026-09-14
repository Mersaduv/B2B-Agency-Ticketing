import DataTablePage from '@/Components/DataTablePage';

export default function PlanningReport({ report }) {
    const trips = report?.trips || [];
    return (
        <DataTablePage
            title="گزارش برنامه‌ریزی"
            description={`${report?.period?.from || ''} تا ${report?.period?.to || ''} — سفر: ${report?.summary?.total_trips ?? 0} — درآمد: ${Number(report?.summary?.total_revenue || 0).toLocaleString()}`}
            backHref="/transport/planning"
            columns={['تاریخ', 'کد سفر', 'وضعیت', 'بلیت']}
            rows={trips.map((trip) => ({
                id: trip.id,
                cells: [
                    trip.departure_date,
                    { href: `/transport/trips/${trip.id}`, label: trip.trip_code || trip.id },
                    trip.status,
                    trip.bookings?.length ?? 0,
                ],
            }))}
        />
    );
}

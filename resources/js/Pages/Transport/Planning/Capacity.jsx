import DataTablePage from '@/Components/DataTablePage';

export default function PlanningCapacity({ capacity_data = [], route_capacity = [] }) {
    return (
        <DataTablePage
            title="ظرفیت ۳۰ روز آینده"
            description="صندلی کل در برابر بلیت"
            backHref="/transport/planning"
            columns={['تاریخ', 'سفر', 'ظرفیت', 'بلیت', 'اشغال']}
            rows={capacity_data.map((row) => ({
                id: row.date,
                cells: [
                    row.date,
                    row.trips_count,
                    row.total_capacity,
                    row.total_bookings,
                    `${Math.round(row.utilization || 0)}%`,
                ],
            }))}
        />
    );
}

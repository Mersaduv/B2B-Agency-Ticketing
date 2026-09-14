import DataTablePage from '@/Components/DataTablePage';

export default function PlanningRevenue({ revenue_data = [], route_revenue = [] }) {
    return (
        <DataTablePage
            title="درآمد ۳۰ روز گذشته"
            description="مجموع بلیت به تفکیک روز"
            backHref="/transport/planning"
            columns={['تاریخ', 'درآمد', 'تعداد بلیت', 'میانگین']}
            rows={revenue_data.map((row) => ({
                id: row.date,
                cells: [
                    row.date,
                    Number(row.revenue || 0).toLocaleString(),
                    row.bookings,
                    Number(row.average_ticket || 0).toLocaleString(),
                ],
            }))}
        />
    );
}

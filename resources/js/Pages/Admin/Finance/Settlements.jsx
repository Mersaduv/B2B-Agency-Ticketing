import DataTablePage from '@/Components/DataTablePage';

export default function Settlements({ rows = [] }) {
    return (
        <DataTablePage
            panel="admin"
            title="تسویه با شرکت‌ها"
            description="مجموع بلیت‌های غیرلغو به تفکیک شرکت حمل"
            columns={['شرکت', 'تعداد بلیت', 'مبلغ']}
            rows={rows.map((row) => ({
                id: row.company_id,
                cells: [row.name, row.tickets, Number(row.amount || 0).toLocaleString()],
            }))}
        />
    );
}

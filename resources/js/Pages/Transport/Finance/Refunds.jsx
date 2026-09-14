import DataTablePage from '@/Components/DataTablePage';

export default function Refunds({ refunds = [] }) {
    return (
        <DataTablePage
            title="بازگشت و لغو"
            columns={['PNR', 'مبلغ', 'وضعیت']}
            rows={refunds.map((item) => ({
                id: item.id,
                cells: [item.pnr_code || item.id, Number(item.final_amount || 0).toLocaleString(), item.status],
            }))}
        />
    );
}

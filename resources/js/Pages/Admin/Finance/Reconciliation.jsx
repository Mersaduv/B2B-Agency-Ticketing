import DataTablePage from '@/Components/DataTablePage';

export default function Reconciliation({ agencies = [] }) {
    return (
        <DataTablePage
            panel="admin"
            title="تطبیق کیف‌پول"
            description="موجودی ذخیره‌شده در برابر جمع تراکنش‌ها"
            columns={['آژانس', 'موجودی کیف', 'محاسبه‌شده', 'اختلاف']}
            rows={agencies.map((agency) => ({
                id: agency.id,
                cells: [
                    agency.name,
                    Number(agency.wallet_balance || 0).toLocaleString(),
                    Number(agency.calculated || 0).toLocaleString(),
                    Number((agency.wallet_balance || 0) - (agency.calculated || 0)).toLocaleString(),
                ],
            }))}
        />
    );
}

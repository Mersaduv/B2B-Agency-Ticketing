import DataTablePage from '@/Components/DataTablePage';

export default function PlanningVehicles({ vehicles = [] }) {
    return (
        <DataTablePage
            title="برنامه‌ریزی ناوگان"
            description="سفرهای ۷ روز آینده هر اتوبوس"
            backHref="/transport/planning"
            columns={['اتوبوس', 'سفر برنامه‌ریزی‌شده', 'استفاده هفتگی']}
            rows={vehicles.map((vehicle) => ({
                id: vehicle.id,
                cells: [
                    { href: `/transport/fleet/vehicles/${vehicle.id}`, label: vehicle.bus_number },
                    vehicle.scheduled_trips ?? 0,
                    `${Math.round(vehicle.utilization || 0)}%`,
                ],
            }))}
        />
    );
}

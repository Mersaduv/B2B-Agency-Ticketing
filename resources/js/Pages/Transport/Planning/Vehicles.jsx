import DataTablePage from '@/Components/DataTablePage';
import { asList } from '@/Utils/pageList';

export default function PlanningVehicles({ vehicles = [] }) {
    const vehicleItems = asList(vehicles);

    return (
        <DataTablePage
            title="برنامه‌ریزی ناوگان"
            description="سفرهای ۷ روز آینده هر اتوبوس"
            backHref="/transport/planning"
            columns={['اتوبوس', 'سفر برنامه‌ریزی‌شده', 'استفاده هفتگی']}
            rows={vehicleItems.map((vehicle) => ({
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

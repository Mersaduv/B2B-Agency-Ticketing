import DataTablePage from '@/Components/DataTablePage';
import { asList } from '@/Utils/pageList';

export default function PlanningDrivers({ drivers = [] }) {
    const driverItems = asList(drivers);

    return (
        <DataTablePage
            title="برنامه‌ریزی رانندگان"
            description="بار کاری ۷ روز آینده"
            backHref="/transport/planning"
            columns={['راننده', 'سفر', 'بار کاری']}
            rows={driverItems.map((driver) => ({
                id: driver.id,
                cells: [
                    driver.name,
                    driver.scheduled_trips ?? 0,
                    `${Math.round(driver.workload || 0)}%`,
                ],
            }))}
        />
    );
}

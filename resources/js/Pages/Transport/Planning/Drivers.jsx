import DataTablePage from '@/Components/DataTablePage';

export default function PlanningDrivers({ drivers = [] }) {
    return (
        <DataTablePage
            title="برنامه‌ریزی رانندگان"
            description="بار کاری ۷ روز آینده"
            backHref="/transport/planning"
            columns={['راننده', 'سفر', 'بار کاری']}
            rows={drivers.map((driver) => ({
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

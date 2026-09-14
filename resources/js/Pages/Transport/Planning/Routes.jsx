import DataTablePage from '@/Components/DataTablePage';

export default function PlanningRoutes({ routes = [] }) {
    return (
        <DataTablePage
            title="برنامه‌ریزی مسیرها"
            description="سفرهای پیش‌رو به تفکیک مسیر"
            backHref="/transport/planning"
            columns={['مسیر', 'سفرهای پیش‌رو', 'سفر بعدی']}
            rows={routes.map((route) => ({
                id: route.id,
                cells: [
                    { href: `/transport/routes/${route.id}`, label: `${route.origin_city?.name || route.originCity?.name || '—'} → ${route.destination_city?.name || route.destinationCity?.name || '—'}` },
                    route.upcoming_trips ?? 0,
                    route.next_trip?.departure_date || '—',
                ],
            }))}
        />
    );
}

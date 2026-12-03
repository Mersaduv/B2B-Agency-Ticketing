import { Head } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import ReportDateFilter from '@/Components/ReportDateFilter';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import { formatCurrency, formatNumber } from '@/Utils/formatters';
import { Ticket } from 'lucide-react';
import { asList } from '@/Utils/pageList';

export default function Routes({ routes = [], filters = {} }) {
    const routeItems = asList(routes);

    return (
        <TransportOperatorLayout title="گزارش مسیرها">
            <Head title="گزارش مسیرها" />
            <ListPage>
                <ListPageHeader title="فروش مسیرها" description="درآمد تأییدشده به‌ازای هر مسیر با دسترسی به بلیت‌های همان مسیر" />
                <ReportDateFilter routeName="transport.reports.routes" filters={filters} />
                <div className="rounded-xl border bg-white overflow-x-auto">
                    <table className="w-full text-sm min-w-[640px]">
                        <thead className="bg-gray-50">
                            <tr>
                                {['مسیر', 'بلیت', 'درآمد', 'عملیات'].map((h) => (
                                    <th key={h} className="p-3 text-right font-semibold text-gray-700">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {routeItems.map((routeItem) => (
                                <tr key={routeItem.id} className="border-t">
                                    <td className="p-3 font-medium whitespace-nowrap">{routeItem.origin} ← {routeItem.destination}</td>
                                    <td dir="rtl" className="p-3 tabular-nums text-right">{formatNumber(routeItem.tickets)}</td>
                                    <td className="p-3 tabular-nums whitespace-nowrap text-right" dir="rtl">{formatCurrency(routeItem.revenue)}</td>
                                    <td className="p-3 whitespace-nowrap">
                                        <TableRowActions>
                                            <RowAction
                                                href={route('transport.bookings.index', {
                                                    route_id: routeItem.id,
                                                    date_from: filters.date_from,
                                                    date_to: filters.date_to,
                                                    payment_status: 'completed',
                                                })}
                                                icon={Ticket}
                                                label="بلیت‌ها"
                                                variant="primary"
                                            />
                                        </TableRowActions>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {routes.length === 0 && <p className="p-6 text-gray-500">در این بازه داده مسیر نیست.</p>}
                </div>
            </ListPage>
        </TransportOperatorLayout>
    );
}

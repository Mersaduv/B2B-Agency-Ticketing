import { Head } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import AdminLayout from '@/Layouts/AdminLayout';
import AgencyLayout from '@/Layouts/AgencyLayout';
import BackButton from '@/Components/BackButton';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import ListTable from '@/Components/ListTable';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import SkeletonLoader from '@/Components/SkeletonLoader';
import SkeletonStats from '@/Components/SkeletonStats';
import { Eye } from 'lucide-react';

const layouts = {
    transport: TransportOperatorLayout,
    admin: AdminLayout,
    agency: AgencyLayout,
};

export default function DataTablePage({
    title,
    description,
    columns = [],
    rows = [],
    panel = 'transport',
    backHref,
    stats,
    isLoading = false,
}) {
    const Layout = layouts[panel] || TransportOperatorLayout;

    const renderCell = (cell) => {
        if (cell == null) return '—';
        if (typeof cell === 'object' && cell.href) {
            return (
                <TableRowActions>
                    <RowAction
                        href={cell.href}
                        icon={cell.icon || Eye}
                        label={cell.label || 'مشاهده'}
                        variant={cell.variant || 'primary'}
                    />
                </TableRowActions>
            );
        }
        return cell;
    };

    return (
        <Layout title={title}>
            <Head title={title} />
            <ListPage>
                <div className="flex items-center gap-3">
                    {backHref && <BackButton href={backHref} />}
                    <ListPageHeader
                        title={title}
                        description={description}
                        className="flex-1 shadow-sm"
                    />
                </div>

                {isLoading ? (
                    <>
                        <SkeletonStats cards={stats?.length || 4} />
                        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                            <SkeletonLoader
                                type="table"
                                columns={Math.max(columns.length, 4)}
                                rows={8}
                                showHeader
                            />
                        </div>
                    </>
                ) : (
                    <>
                        {stats?.length > 0 && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                                {stats.map((stat) => (
                                    <div key={stat.title} className="bg-white rounded-xl shadow-sm border border-gray-200 px-3 py-2.5">
                                        <p className="text-[11px] font-medium text-gray-500">{stat.title}</p>
                                        <p className="text-sm font-bold text-gray-900 mt-0.5 tabular-nums" dir="ltr">{stat.value}</p>
                                    </div>
                                ))}
                            </div>
                        )}

                        <ListTable>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm min-w-[720px]">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            {columns.map((col) => (
                                                <th key={col} className="p-3 text-right text-xs font-semibold text-gray-600 whitespace-nowrap">{col}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200">
                                        {rows.map((row, index) => (
                                            <tr key={row.id || index} className="hover:bg-gray-50">
                                                {(row.cells || []).map((cell, cellIndex) => {
                                                    const isMoney =
                                                        typeof cell === 'string' && /AFN|افغانی|^\s*[-+]?\d[\d,]*(?:\.\d+)?\s*$/.test(cell);
                                                    return (
                                                        <td
                                                            key={cellIndex}
                                                            dir={isMoney ? 'rtl' : undefined}
                                                            className={`p-3 whitespace-nowrap ${isMoney ? 'text-right tabular-nums' : ''}`}
                                                        >
                                                            {renderCell(cell)}
                                                        </td>
                                                    );
                                                })}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {rows.length === 0 && (
                                    <p className="p-8 text-center text-gray-500">داده‌ای برای نمایش نیست.</p>
                                )}
                            </div>
                        </ListTable>
                    </>
                )}
            </ListPage>
        </Layout>
    );
}

import { Head, Link } from '@inertiajs/react';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import AdminLayout from '@/Layouts/AdminLayout';
import AgencyLayout from '@/Layouts/AgencyLayout';
import BackButton from '@/Components/BackButton';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import ListTable from '@/Components/ListTable';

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
}) {
    const Layout = layouts[panel] || TransportOperatorLayout;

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

                {stats?.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {stats.map((stat) => (
                            <div key={stat.title} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                                <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                                <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
                            </div>
                        ))}
                    </div>
                )}

                <ListTable>
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-50">
                                <tr>
                                    {columns.map((col) => (
                                        <th key={col} className="p-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">{col}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {rows.map((row, index) => (
                                    <tr key={row.id || index} className="hover:bg-gray-50">
                                        {row.cells.map((cell, cellIndex) => (
                                            <td key={cellIndex} className="p-3">
                                                {cell?.href ? <Link href={cell.href} className="text-sky-700 hover:text-sky-800">{cell.label}</Link> : cell}
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {rows.length === 0 && (
                            <p className="p-8 text-center text-gray-500">داده‌ای برای نمایش نیست.</p>
                        )}
                    </div>
                </ListTable>
            </ListPage>
        </Layout>
    );
}

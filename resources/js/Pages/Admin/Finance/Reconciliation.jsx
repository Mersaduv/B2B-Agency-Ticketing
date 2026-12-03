import { Head, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import StatsGrid from '@/Components/StatsGrid';
import StatCard from '@/Components/StatCard';
import MoneyCell from '@/Components/MoneyCell';
import TableRowActions, { RowAction } from '@/Components/TableRowActions';
import { formatCurrency, formatNumber } from '@/Utils/formatters';
import { FaMoneyBillWave, FaExclamationTriangle, FaCheckCircle, FaLock, FaFolderOpen, FaSearch } from 'react-icons/fa';
import { asList, paginationLinks, paginationMeta } from '@/Utils/pageList';
import ModernPagination from '@/Components/ModernPagination';

const FILTERS = [
    { key: 'all', label: 'همه' },
    { key: 'gaps', label: 'فقط اختلاف‌ها' },
    { key: 'open_cases', label: 'پرونده‌های باز' },
];

const severityLabel = {
    critical: 'بحرانی',
    high: 'بالا',
    medium: 'متوسط',
    low: 'کم',
};

const gapTypeLabel = {
    BALANCE_LEDGER: 'موجودی≠لجر',
    SALES_DEBIT: 'فروش≠Debit',
    REFUND_CREDIT: 'استرداد≠Credit',
};

export default function Reconciliation({ agencies = [], stats = {}, filters = {} }) {
    const rows = asList(agencies).filter((agency) => agency && agency.id != null);
    const activeFilter = filters.filter || 'all';

    const setFilter = (key) => {
        router.get(route('admin.finance.reconciliation'), { filter: key }, { preserveState: true, replace: true });
    };

    return (
        <AdminLayout title="تطبیق کیف‌پول">
            <Head title="تطبیق کیف‌پول و فروش" />
            <ListPage>
                <ListPageHeader
                    title="تطبیق کیف‌پول و فروش"
                    description="رهگیری اختلاف موجودی، لجر و فروش — با پرونده پیگیری و اکشن‌های عملیاتی"
                />

                <StatsGrid columns={5}>
                    <StatCard title="آژانس‌ها" value={formatNumber(stats.agencies ?? rows.length)} icon={FaMoneyBillWave} color="blue" />
                    <StatCard title="مجموع موجودی کیف" value={formatCurrency(stats.wallet_total || 0)} icon={FaMoneyBillWave} color="green" />
                    <StatCard title="آژانس با اختلاف" value={formatNumber(stats.gap_count || 0)} icon={FaExclamationTriangle} color="amber" />
                    <StatCard title="پرونده باز" value={formatNumber(stats.open_cases || 0)} icon={FaFolderOpen} color="red" />
                    <StatCard title="قفل موقت باز" value={formatNumber(stats.open_holds || 0)} icon={FaLock} color="sky" />
                </StatsGrid>

                <div className="flex flex-wrap gap-2">
                    {FILTERS.map((f) => (
                        <button
                            key={f.key}
                            type="button"
                            onClick={() => setFilter(f.key)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                                activeFilter === f.key
                                    ? 'border-sky-300 bg-sky-50 text-sky-900'
                                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
                    <table className="w-full text-sm table-auto">
                        <thead className="bg-slate-50">
                            <tr>
                                <th className="p-3 text-right font-semibold text-slate-700 whitespace-nowrap">آژانس</th>
                                <th className="p-3 text-right font-semibold text-slate-700 whitespace-nowrap">موجودی کیف</th>
                                <th className="p-3 text-right font-semibold text-slate-700 whitespace-nowrap">لجر</th>
                                <th className="p-3 text-right font-semibold text-slate-700 whitespace-nowrap">اختلاف کیف</th>
                                <th className="p-3 text-right font-semibold text-slate-700 whitespace-nowrap">اختلاف فروش</th>
                                <th className="p-3 text-right font-semibold text-slate-700 whitespace-nowrap">اختلاف استرداد</th>
                                <th className="p-3 text-right font-semibold text-slate-700 whitespace-nowrap">نوع اختلاف</th>
                                <th className="p-3 text-right font-semibold text-slate-700 whitespace-nowrap">شدت</th>
                                <th className="p-3 text-right font-semibold text-slate-700 whitespace-nowrap">وضعیت</th>
                                <th className="p-3 text-right font-semibold text-slate-700 whitespace-nowrap sticky left-0 bg-slate-50 z-10 shadow-[-6px_0_8px_-6px_rgba(0,0,0,0.08)]">
                                    عملیات
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((agency) => {
                                const gap = Number(agency.wallet_gap ?? 0);
                                const matched = agency.matched ?? Math.abs(gap) < 0.01;

                                return (
                                    <tr key={agency.id} className="border-t border-slate-100 hover:bg-slate-50/70 group">
                                        <td className="p-3 font-medium whitespace-nowrap text-slate-900">{agency.name || '—'}</td>
                                        <MoneyCell value={agency.wallet_balance} />
                                        <MoneyCell value={agency.calculated} />
                                        <MoneyCell
                                            value={gap}
                                            strong
                                            className={matched ? 'text-emerald-700' : 'text-rose-700'}
                                        />
                                        <MoneyCell value={agency.sales_debit_gap || 0} />
                                        <MoneyCell value={agency.refund_gap || 0} />
                                        <td className="p-3 whitespace-nowrap text-xs text-slate-600">
                                            {agency.primary_gap_type ? (gapTypeLabel[agency.primary_gap_type] || agency.primary_gap_type) : '—'}
                                        </td>
                                        <td className="p-3 whitespace-nowrap text-xs text-slate-600">
                                            {matched ? '—' : (severityLabel[agency.severity] || agency.severity || '—')}
                                        </td>
                                        <td className="p-3 whitespace-nowrap">
                                            <span className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium ${matched ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                                                {matched ? <FaCheckCircle className="h-3 w-3" /> : <FaExclamationTriangle className="h-3 w-3" />}
                                                {matched ? 'متوازن' : 'نیاز به بررسی'}
                                            </span>
                                        </td>
                                        <td className="p-3 whitespace-nowrap sticky left-0 bg-white group-hover:bg-slate-50 z-10 shadow-[-6px_0_8px_-6px_rgba(0,0,0,0.08)]">
                                            <TableRowActions>
                                                <RowAction
                                                    href={route('admin.finance.reconciliation.show', { agency: agency.id })}
                                                    icon={FaSearch}
                                                    label="بررسی"
                                                    variant={matched ? 'default' : 'warning'}
                                                />
                                            </TableRowActions>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {rows.length === 0 && (
                        <p className="p-8 text-center text-gray-500">آژانسی برای این فیلتر وجود ندارد.</p>
                    )}
                </div>
                <ModernPagination links={paginationLinks(agencies)} meta={paginationMeta(agencies)} />
            </ListPage>
        </AdminLayout>
    );
}

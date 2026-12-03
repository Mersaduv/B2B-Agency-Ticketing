import { formatCurrency, formatNumber } from '@/Utils/formatters';
import { SERIES } from './chartTheme';
import EmptyChart from './EmptyChart';

export default function RankBarChart({
    data = [],
    dataKey = 'revenue',
    nameKey = 'name',
    isCurrency = true,
    color = SERIES.revenue,
}) {
    const rows = (data || []).filter((row) => Number(row[dataKey] || 0) > 0);
    const maxValue = Math.max(...rows.map((row) => Number(row[dataKey]) || 0), 1);

    if (!rows.length) {
        return <EmptyChart />;
    }

    return (
        <div className="space-y-3" dir="rtl">
            {rows.map((row) => {
                const value = Number(row[dataKey]) || 0;
                const barWidth = Math.max(6, (value / maxValue) * 100);

                return (
                    <div key={row.id || row[nameKey]} className="flex items-center gap-3">
                        <span className="text-xs text-gray-700 w-32 shrink-0 truncate text-right" title={row[nameKey]}>
                            {row[nameKey]}
                        </span>
                        <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                            <div
                                className="h-full rounded-full"
                                style={{ width: `${barWidth}%`, backgroundColor: color }}
                            />
                        </div>
                        <span className="text-xs font-medium w-28 shrink-0 tabular-nums text-gray-800" dir="ltr">
                            {isCurrency ? formatCurrency(value) : formatNumber(value)}
                        </span>
                        {row.tickets != null && dataKey !== 'tickets' ? (
                            <span className="text-xs text-gray-500 w-10 shrink-0 tabular-nums" dir="ltr">
                                {formatNumber(row.tickets)}
                            </span>
                        ) : null}
                    </div>
                );
            })}
        </div>
    );
}

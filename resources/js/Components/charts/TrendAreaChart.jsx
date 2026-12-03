import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency, formatDate, formatNumber } from '@/Utils/formatters';
import { SERIES } from './chartTheme';
import EmptyChart from './EmptyChart';

export default function TrendAreaChart({
    data = [],
    dataKey = 'amount',
    color = SERIES.revenue,
    isCurrency = true,
}) {
    const rows = data || [];
    const hasValue = rows.some((row) => Number(row[dataKey] || 0) > 0);

    if (!rows.length || !hasValue) {
        return <EmptyChart />;
    }

    return (
        <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                        <linearGradient id={`fill-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={color} stopOpacity={0.28} />
                            <stop offset="100%" stopColor={color} stopOpacity={0.02} />
                        </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis
                        dataKey="date"
                        tickFormatter={(value) => formatDate(value).split(' ').slice(0, 2).join(' ')}
                        tick={{ fontSize: 11, fill: '#6b7280' }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <YAxis
                        tickFormatter={(value) => (isCurrency ? formatNumber(value) : formatNumber(value))}
                        tick={{ fontSize: 11, fill: '#6b7280' }}
                        axisLine={false}
                        tickLine={false}
                        width={56}
                    />
                    <Tooltip
                        labelFormatter={(value) => formatDate(value)}
                        formatter={(value) => [isCurrency ? formatCurrency(value) : formatNumber(value), isCurrency ? 'مبلغ (افغانی)' : 'تعداد']}
                        contentStyle={{ borderRadius: 12, borderColor: '#e5e7eb', fontFamily: 'IRANSansX' }}
                    />
                    <Area type="monotone" dataKey={dataKey} stroke={color} strokeWidth={2} fill={`url(#fill-${dataKey})`} />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    );
}

import { Area, Bar, CartesianGrid, ComposedChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency, formatDate, formatNumber } from '@/Utils/formatters';
import { SERIES } from './chartTheme';
import EmptyChart from './EmptyChart';

export default function ComposedTrendChart({ data = [] }) {
    const rows = data || [];
    const hasValue = rows.some((row) => Number(row.amount || 0) > 0 || Number(row.count || 0) > 0);

    if (!rows.length || !hasValue) {
        return <EmptyChart />;
    }

    return (
        <div dir="rtl">
            <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                        <XAxis
                            dataKey="date"
                            tickFormatter={(value) => formatDate(value).split(' ').slice(0, 2).join(' ')}
                            tick={{ fontSize: 11, fill: '#6b7280' }}
                            axisLine={false}
                            tickLine={false}
                        />
                        <YAxis
                            yAxisId="amount"
                            tickFormatter={(value) => formatNumber(value)}
                            tick={{ fontSize: 11, fill: '#6b7280' }}
                            axisLine={false}
                            tickLine={false}
                            width={56}
                        />
                        <YAxis
                            yAxisId="count"
                            orientation="right"
                            tickFormatter={(value) => formatNumber(value)}
                            tick={{ fontSize: 11, fill: '#6b7280' }}
                            axisLine={false}
                            tickLine={false}
                            width={36}
                        />
                        <Tooltip
                            labelFormatter={(value) => formatDate(value)}
                            formatter={(value, name) => [
                                name === 'درآمد تأییدشده' ? formatCurrency(value) : formatNumber(value),
                                name,
                            ]}
                            contentStyle={{
                                borderRadius: 12,
                                borderColor: '#e5e7eb',
                                fontFamily: 'IRANSansX, Tahoma, sans-serif',
                                direction: 'rtl',
                            }}
                        />
                        <Bar yAxisId="count" dataKey="count" name="تعداد بلیت پرداخت‌شده" fill={SERIES.tickets} radius={[4, 4, 0, 0]} barSize={12} />
                        <Area
                            yAxisId="amount"
                            type="monotone"
                            dataKey="amount"
                            name="درآمد تأییدشده"
                            stroke={SERIES.revenue}
                            strokeWidth={2}
                            fill={SERIES.revenue}
                            fillOpacity={0.12}
                        />
                    </ComposedChart>
                </ResponsiveContainer>
            </div>
            <ul className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-gray-700">
                <li className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: SERIES.tickets }} />
                    <span>تعداد بلیت پرداخت‌شده</span>
                </li>
                <li className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: SERIES.revenue }} />
                    <span>درآمد تأییدشده</span>
                </li>
            </ul>
        </div>
    );
}

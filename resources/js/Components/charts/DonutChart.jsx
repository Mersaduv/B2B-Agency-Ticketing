import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatNumber } from '@/Utils/formatters';
import { colorFor } from './chartTheme';
import EmptyChart from './EmptyChart';

export default function DonutChart({ data = [], valueLabel = 'تعداد' }) {
    const slices = (data || []).filter((row) => Number(row.value) > 0);
    const total = slices.reduce((sum, row) => sum + Number(row.value || 0), 0);

    if (!slices.length || total === 0) {
        return <EmptyChart />;
    }

    return (
        <div dir="rtl">
            <div className="h-[190px]">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie
                            data={slices}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={52}
                            outerRadius={78}
                            paddingAngle={2}
                            stroke="#fff"
                            strokeWidth={2}
                        >
                            {slices.map((row, index) => (
                                <Cell key={row.key || row.name} fill={colorFor(row.key, index)} />
                            ))}
                        </Pie>
                        <Tooltip
                            formatter={(value, name) => [`${formatNumber(value)} ${valueLabel}`, name]}
                            contentStyle={{ borderRadius: 12, borderColor: '#e5e7eb', fontFamily: 'IRANSansX, Tahoma, sans-serif', direction: 'rtl' }}
                        />
                    </PieChart>
                </ResponsiveContainer>
            </div>
            <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-2">
                {slices.map((row, index) => {
                    const pct = Math.round((Number(row.value) / total) * 100);

                    return (
                        <li key={row.key || row.name} className="flex items-center gap-2 text-sm text-gray-700">
                            <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: colorFor(row.key, index) }}
                            />
                            <span>{row.name}</span>
                            <span className="tabular-nums text-gray-500" dir="ltr">
                                {pct}%
                            </span>
                            <span className="tabular-nums text-gray-400" dir="ltr">
                                ({formatNumber(row.value)})
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

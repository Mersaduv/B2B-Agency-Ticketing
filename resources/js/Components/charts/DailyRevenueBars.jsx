import { formatCurrency, formatDate, formatNumber } from '@/Utils/formatters';

export default function DailyRevenueBars({ data = [] }) {
    const rows = data || [];
    const maxRevenue = Math.max(...rows.map((row) => Number(row.amount) || 0), 1);

    if (!rows.length) {
        return (
            <div className="h-[200px] flex items-center justify-center text-sm text-gray-500 border border-dashed border-gray-200 rounded-xl">
                در این بازه درآمد ثبت نشده است.
            </div>
        );
    }

    return (
        <div className="space-y-2.5" dir="rtl">
            <div className="flex items-center gap-3 text-[11px] text-gray-400">
                <span className="w-[6.5rem] shrink-0">تاریخ</span>
                <span className="flex-1">درآمد روز</span>
                <span className="w-28 shrink-0" dir="ltr">مبلغ</span>
                <span className="w-10 shrink-0" dir="ltr">بلیت</span>
            </div>
            {rows.map((row) => {
                const amount = Number(row.amount) || 0;
                const isZero = amount <= 0;
                const barWidth = isZero ? 2 : Math.max(6, (amount / maxRevenue) * 100);

                return (
                    <div key={row.date} className="flex items-center gap-3">
                        <span className="text-xs text-gray-500 w-[6.5rem] shrink-0">{formatDate(row.date)}</span>
                        <div className="flex-1 bg-gray-100 rounded-full h-3 overflow-hidden">
                            <div
                                className={`h-full rounded-full ${isZero ? 'bg-gray-300' : 'bg-gradient-to-l from-sky-600 to-blue-800'}`}
                                style={{ width: `${barWidth}%` }}
                            />
                        </div>
                        <span
                            className={`text-xs font-medium w-28 shrink-0 tabular-nums ${isZero ? 'text-gray-400' : 'text-gray-800'}`}
                            dir="ltr"
                        >
                            {formatCurrency(amount)}
                        </span>
                        <span className="text-xs text-gray-500 w-10 shrink-0 tabular-nums" dir="ltr">
                            {formatNumber(row.count || 0)}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}

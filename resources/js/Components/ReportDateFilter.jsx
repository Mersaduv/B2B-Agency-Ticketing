import { useState } from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import JalaliDateInput from '@/Components/JalaliDateInput';
import visitFilters from '@/Utils/visitFilters';

export default function ReportDateFilter({
    routeName,
    filters = {},
    preserveState = true,
    extraParams = {},
    only = ['trips', 'stats', 'filters', 'rows', 'data', 'report'],
}) {
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');

    const applyFilters = () => {
        visitFilters(
            route(routeName),
            {
                date_from: dateFrom || undefined,
                date_to: dateTo || undefined,
                ...extraParams,
            },
            only
        );
    };

    const resetFilters = () => {
        setDateFrom('');
        setDateTo('');
        visitFilters(route(routeName), extraParams, only);
    };

    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1.5 min-w-[160px]">
                    <label htmlFor="report-date-from" className="block text-xs font-medium text-gray-600">
                        از تاریخ
                    </label>
                    <JalaliDateInput
                        id="report-date-from"
                        value={dateFrom}
                        onChange={setDateFrom}
                        placeholder="از تاریخ"
                    />
                </div>
                <div className="space-y-1.5 min-w-[160px]">
                    <label htmlFor="report-date-to" className="block text-xs font-medium text-gray-600">
                        تا تاریخ
                    </label>
                    <JalaliDateInput
                        id="report-date-to"
                        value={dateTo}
                        onChange={setDateTo}
                        placeholder="تا تاریخ"
                        minDate={dateFrom || null}
                    />
                </div>
                <button
                    type="button"
                    onClick={applyFilters}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-sky-700 text-white text-sm font-medium hover:bg-sky-800 transition-colors"
                >
                    <Filter className="w-4 h-4" />
                    اعمال فیلتر
                </button>
                <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                    <RotateCcw className="w-4 h-4" />
                    پاک کردن
                </button>
            </div>
        </div>
    );
}

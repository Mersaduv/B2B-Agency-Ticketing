import { useState } from 'react';
import { router } from '@inertiajs/react';
import { Filter, RotateCcw } from 'lucide-react';

export default function ReportDateFilter({
    routeName,
    filters = {},
    preserveState = true,
    extraParams = {},
}) {
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');

    const applyFilters = () => {
        router.get(
            route(routeName),
            {
                date_from: dateFrom || undefined,
                date_to: dateTo || undefined,
                ...extraParams,
            },
            { preserveState, replace: true }
        );
    };

    const resetFilters = () => {
        setDateFrom('');
        setDateTo('');
        router.get(route(routeName), extraParams, { preserveState, replace: true });
    };

    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-end gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">از تاریخ</label>
                    <input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                        className="rounded-lg border-gray-300 text-sm focus:border-sky-500 focus:ring-sky-500"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-600 mb-1">تا تاریخ</label>
                    <input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                        className="rounded-lg border-gray-300 text-sm focus:border-sky-500 focus:ring-sky-500"
                    />
                </div>
                <button
                    type="button"
                    onClick={applyFilters}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-700 text-white text-sm font-medium hover:bg-sky-800 transition-colors"
                >
                    <Filter className="w-4 h-4" />
                    اعمال فیلتر
                </button>
                <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
                >
                    <RotateCcw className="w-4 h-4" />
                    پاک کردن
                </button>
            </div>
        </div>
    );
}

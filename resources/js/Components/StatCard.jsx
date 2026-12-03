const COLOR_STYLES = {
    blue: { iconBg: 'bg-blue-100', iconColor: 'text-blue-600' },
    green: { iconBg: 'bg-green-100', iconColor: 'text-green-600' },
    yellow: { iconBg: 'bg-yellow-100', iconColor: 'text-yellow-600' },
    red: { iconBg: 'bg-red-100', iconColor: 'text-red-600' },
    gray: { iconBg: 'bg-gray-100', iconColor: 'text-gray-600' },
    purple: { iconBg: 'bg-purple-100', iconColor: 'text-purple-600' },
    indigo: { iconBg: 'bg-indigo-100', iconColor: 'text-indigo-600' },
    orange: { iconBg: 'bg-orange-100', iconColor: 'text-orange-600' },
    sky: { iconBg: 'bg-sky-100', iconColor: 'text-sky-600' },
    emerald: { iconBg: 'bg-emerald-100', iconColor: 'text-emerald-600' },
    amber: { iconBg: 'bg-amber-100', iconColor: 'text-amber-600' },
};

export default function StatCard({ title, value, hint, icon: Icon, color = 'blue', className = '' }) {
    const styles = COLOR_STYLES[color] || COLOR_STYLES.blue;
    const valueText = typeof value === 'string' || typeof value === 'number' ? String(value) : '';

    return (
        <div className={`bg-white rounded-xl shadow-sm border border-gray-200 px-3 py-2.5 overflow-hidden ${className}`}>
            <div className="flex items-center gap-2.5 min-w-0">
                {Icon && (
                    <div className={`p-1.5 rounded-md shrink-0 ${styles.iconBg}`}>
                        <Icon className={`h-3.5 w-3.5 ${styles.iconColor}`} />
                    </div>
                )}
                <div className="min-w-0 flex-1">
                    <p className="text-[11px] leading-4 font-medium text-gray-500 truncate">{title}</p>
                    <p
                        className="mt-0.5 text-[13px] sm:text-sm font-bold text-gray-900 tabular-nums leading-5 whitespace-nowrap overflow-hidden text-ellipsis"
                        title={valueText || undefined}
                        dir="ltr"
                    >
                        {value}
                    </p>
                    {hint ? (
                        <p className="mt-0.5 text-[10px] leading-4 text-gray-500 truncate" title={typeof hint === 'string' ? hint : undefined}>
                            {hint}
                        </p>
                    ) : null}
                </div>
            </div>
        </div>
    );
}

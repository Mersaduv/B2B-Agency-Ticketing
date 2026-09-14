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
};

export default function StatCard({ title, value, icon: Icon, color = 'blue', className = '' }) {
    const styles = COLOR_STYLES[color] || COLOR_STYLES.blue;

    return (
        <div className={`bg-white rounded-xl shadow-sm border border-gray-200 p-6 ${className}`}>
            <div className="flex items-center">
                {Icon && (
                    <div className={`p-3 rounded-lg ${styles.iconBg}`}>
                        <Icon className={`h-6 w-6 ${styles.iconColor}`} />
                    </div>
                )}
                <div className="mr-4 min-w-0">
                    <p className="text-sm font-medium text-gray-600 truncate">{title}</p>
                    <p className="text-2xl font-bold text-gray-900">{value}</p>
                </div>
            </div>
        </div>
    );
}

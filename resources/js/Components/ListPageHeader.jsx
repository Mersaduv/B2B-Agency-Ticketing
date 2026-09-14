export default function ListPageHeader({ title, description, actions, className = '' }) {
    return (
        <div className={`flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white px-6 sm:px-8 py-6 rounded-2xl shadow-lg border border-gray-200 ${className}`}>
            <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{title}</h1>
                {description && (
                    <p className="mt-1 sm:mt-2 text-sm sm:text-base text-gray-600">{description}</p>
                )}
            </div>
            {actions && (
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                    {actions}
                </div>
            )}
        </div>
    );
}

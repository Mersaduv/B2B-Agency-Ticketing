export default function StatsGrid({ children, columns = 4, className = '' }) {
    const colClass = {
        2: 'md:grid-cols-2',
        3: 'md:grid-cols-2 lg:grid-cols-3',
        4: 'md:grid-cols-2 lg:grid-cols-4',
        5: 'md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5',
    }[columns] || 'md:grid-cols-2 lg:grid-cols-4';

    return (
        <div className={`grid grid-cols-1 ${colClass} gap-6 ${className}`}>
            {children}
        </div>
    );
}

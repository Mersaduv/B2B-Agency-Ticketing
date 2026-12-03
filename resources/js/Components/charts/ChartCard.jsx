export default function ChartCard({ title, caption, children, className = '' }) {
    return (
        <section className={`rounded-2xl border border-gray-200 bg-white p-5 ${className}`}>
            <header className="mb-4">
                <h2 className="text-base font-semibold text-gray-900">{title}</h2>
                {caption ? <p className="mt-1 text-xs text-gray-500 leading-6">{caption}</p> : null}
            </header>
            <div>{children}</div>
        </section>
    );
}

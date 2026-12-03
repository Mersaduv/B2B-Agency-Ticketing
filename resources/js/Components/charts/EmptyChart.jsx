export default function EmptyChart({ text = 'در این بازه داده‌ای برای رسم نمودار نیست.' }) {
    return (
        <div className="h-[260px] flex items-center justify-center text-sm text-gray-500 border border-dashed border-gray-200 rounded-xl">
            {text}
        </div>
    );
}

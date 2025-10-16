import { FaSearch } from 'react-icons/fa';

/**
 * کامپوننت Input جستجو برای فیلترها
 *
 * @param {Object} props
 * @param {string} props.value - مقدار فیلد
 * @param {Function} props.onChange - تابع تغییر مقدار
 * @param {string} props.placeholder - متن placeholder
 * @param {number} props.delay - تاخیر انیمیشن (به میلی‌ثانیه)
 */
export default function FilterSearchInput({
    value,
    onChange,
    placeholder = "جستجو...",
    delay = 300
}) {
    return (
        <div className={`space-y-2 transition-all duration-500 ${delay ? `delay-${delay}` : ''} opacity-100 transform translate-y-0`}>
            <div className="relative group">
                <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
                    <FaSearch className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                </div>
                <input
                    type="text"
                    value={value}
                    onChange={onChange}
                    placeholder={placeholder}
                    className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400"
                />
            </div>
        </div>
    );
}


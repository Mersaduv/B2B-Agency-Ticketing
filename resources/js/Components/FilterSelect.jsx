import { FaCog } from 'react-icons/fa';

/**
 * کامپوننت Select برای فیلترها
 *
 * @param {Object} props
 * @param {string} props.value - مقدار انتخاب شده
 * @param {Function} props.onChange - تابع تغییر مقدار
 * @param {Array} props.options - آرایه گزینه‌ها [{value, label}]
 * @param {string} props.placeholder - متن گزینه پیش‌فرض
 * @param {React.ReactNode} props.icon - آیکون سفارشی
 * @param {number} props.delay - تاخیر انیمیشن
 */
export default function FilterSelect({
    value,
    onChange,
    options = [],
    placeholder = "همه",
    icon: Icon = FaCog,
    delay = 400
}) {
    return (
        <div className={`space-y-2 transition-all duration-500 ${delay ? `delay-${delay}` : ''} opacity-100 transform translate-y-0`}>
            <div className="relative">
                <select
                    value={value || ''}
                    onChange={onChange}
                    className="w-full pr-4 pl-12 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 cursor-pointer"
                    style={{
                        appearance: 'none',
                        WebkitAppearance: 'none',
                        MozAppearance: 'none',
                        backgroundImage: 'none',
                        background: 'white'
                    }}
                >
                    <option value="">{placeholder}</option>
                    {options.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Icon className="h-4 w-4 text-gray-400" />
                </div>
            </div>
        </div>
    );
}


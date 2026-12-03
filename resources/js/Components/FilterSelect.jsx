import { FaCog } from 'react-icons/fa';
import { asList } from '@/Utils/pageList';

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
    label,
    icon: Icon = FaCog,
    delay = 400
}) {
    const optionItems = asList(options);

    return (
        <div className={`space-y-1.5 transition-all duration-500 ${delay ? `delay-${delay}` : ''} opacity-100 transform translate-y-0`}>
            {label && (
                <label className="block text-xs font-medium text-gray-600">{label}</label>
            )}
            <div className="relative">
                <select
                    value={value || ''}
                    onChange={onChange}
                    className="w-full h-10 pr-4 pl-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all duration-200 bg-white hover:border-gray-400 appearance-none cursor-pointer text-sm"
                >
                    <option value="">{placeholder}</option>
                    {optionItems.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Icon className="h-3.5 w-3.5 text-gray-400" />
                </div>
            </div>
        </div>
    );
}


import Autocomplete from '@/Components/ui/autocomplete';

export default function CityAutocomplete({
    cities = [],
    value = '',
    onChange,
    placeholder = 'جستجو و انتخاب شهر...',
    error = null,
    disabled = false,
}) {
    return (
        <div className="relative overflow-visible">
            <Autocomplete
                options={cities}
                value={value}
                onSelect={(option) => onChange(option ? String(option.id) : '')}
                placeholder={placeholder}
                displayKey="display_label"
                valueKey="id"
                searchKeys={['name', 'name_en', 'province', 'display_label']}
                disabled={disabled}
                maxHeight="240px"
                noResultsText="شهری یافت نشد"
            />
            {error && (
                <p className="text-sm text-red-600 mt-1 flex items-center">
                    <span className="w-1 h-1 bg-red-500 rounded-full ml-2"></span>
                    {error}
                </p>
            )}
        </div>
    );
}

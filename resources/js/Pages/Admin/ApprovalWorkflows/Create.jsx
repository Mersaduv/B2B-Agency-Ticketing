import { Head, useForm, Link } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import BackButton from '@/Components/BackButton';

const ROLES = [
    { value: 'admin', label: 'مدیر' },
    { value: 'manager', label: 'مدیر ارشد' },
    { value: 'supervisor', label: 'ناظر' },
    { value: 'director', label: 'مدیرکل' },
];

function WorkflowFormFields({ data, setData, errors, processing, submitLabel }) {
    const toggleRole = (role) => {
        const chain = data.approval_chain.includes(role)
            ? data.approval_chain.filter((item) => item !== role)
            : [...data.approval_chain, role];
        setData('approval_chain', chain);
    };

    return (
        <div className="space-y-5">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">نام گردش کار</label>
                <input
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    placeholder="مثال: تأیید شارژ بالای ۵۰٬۰۰۰"
                />
                {errors.name && <p className="text-red-600 text-sm mt-1">{errors.name}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">حداقل مبلغ (افغانی)</label>
                    <input
                        type="number"
                        className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={data.min_amount}
                        onChange={(e) => setData('min_amount', e.target.value)}
                    />
                    {errors.min_amount && <p className="text-red-600 text-sm mt-1">{errors.min_amount}</p>}
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">حداکثر مبلغ (افغانی)</label>
                    <input
                        type="number"
                        className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        value={data.max_amount}
                        onChange={(e) => setData('max_amount', e.target.value)}
                        placeholder="خالی = بدون سقف"
                    />
                    {errors.max_amount && <p className="text-red-600 text-sm mt-1">{errors.max_amount}</p>}
                </div>
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">زنجیره تأیید</label>
                <div className="flex flex-wrap gap-2">
                    {ROLES.map((role) => (
                        <button
                            type="button"
                            key={role.value}
                            onClick={() => toggleRole(role.value)}
                            className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${
                                data.approval_chain.includes(role.value)
                                    ? 'bg-blue-600 text-white border-blue-600'
                                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                            }`}
                        >
                            {role.label}
                        </button>
                    ))}
                </div>
                {errors.approval_chain && <p className="text-red-600 text-sm mt-1">{errors.approval_chain}</p>}
            </div>

            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">مهلت تأیید (ساعت)</label>
                <input
                    type="number"
                    className="w-full border border-gray-300 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={data.timeout_hours}
                    onChange={(e) => setData('timeout_hours', e.target.value)}
                />
                {errors.timeout_hours && <p className="text-red-600 text-sm mt-1">{errors.timeout_hours}</p>}
            </div>

            <div className="space-y-3 pt-1">
                <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
                    <input
                        type="checkbox"
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        checked={!!data.requires_dual_approval}
                        onChange={(e) => setData('requires_dual_approval', e.target.checked)}
                    />
                    نیاز به تأیید دوگانه
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-800 cursor-pointer">
                    <input
                        type="checkbox"
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        checked={!!data.is_active}
                        onChange={(e) => setData('is_active', e.target.checked)}
                    />
                    فعال بودن گردش کار
                </label>
            </div>

            <div className="flex items-center gap-3 pt-2">
                <button
                    type="submit"
                    disabled={processing}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                    {processing ? 'در حال ذخیره...' : submitLabel}
                </button>
                <Link
                    href="/admin/approval-workflows"
                    className="px-5 py-2.5 rounded-xl bg-gray-100 text-gray-700 text-sm font-medium hover:bg-gray-200 transition-colors"
                >
                    انصراف
                </Link>
            </div>
        </div>
    );
}

export default function Create() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        min_amount: 0,
        max_amount: '',
        approval_chain: ['admin'],
        requires_dual_approval: false,
        timeout_hours: 24,
        is_active: true,
    });

    const submit = (e) => {
        e.preventDefault();
        post('/admin/approval-workflows');
    };

    return (
        <AdminLayout>
            <Head title="ایجاد گردش کار تأیید" />
            <div className="min-h-screen bg-gray-50">
                <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6" dir="rtl">
                    <div className="mb-6">
                        <BackButton href="/admin/approval-workflows" />
                    </div>
                    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                        <div className="px-6 sm:px-8 py-6 border-b border-gray-100">
                            <h1 className="text-2xl font-bold text-gray-900">ایجاد گردش کار تأیید</h1>
                            <p className="mt-1 text-sm text-gray-600">تعریف آستانه مبلغ و زنجیره تأیید برای شارژ کیف‌پول</p>
                        </div>
                        <form onSubmit={submit} className="p-6 sm:p-8">
                            <WorkflowFormFields
                                data={data}
                                setData={setData}
                                errors={errors}
                                processing={processing}
                                submitLabel="ایجاد گردش کار"
                            />
                        </form>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}

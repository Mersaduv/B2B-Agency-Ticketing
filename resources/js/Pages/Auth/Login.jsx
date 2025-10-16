import { Head, Link, useForm } from '@inertiajs/react';
import MainLayout from '@/Layouts/MainLayout';

export default function Login({ status, canResetPassword }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();

        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <MainLayout title="ورود">
            <Head title="ورود" />

            {/* Main Content */}
            <div className="flex-1 flex items-center justify-center py-12">
                <div className="max-w-md w-full mx-auto px-4">
                    <div className="bg-white/90 backdrop-blur-sm rounded-3xl shadow-2xl overflow-hidden border border-white/20">
                        {/* Header */}
                        <div className="text-center p-8 pb-6">
                            <div className="w-16 h-16 bg-gradient-to-br from-sky-500 to-sky-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                            </div>
                            <h2 className="text-3xl font-bold text-gray-900 mb-2">ورود</h2>
                            {/* <p className="text-gray-600 text-lg">فقط آژانس‌ها و مدیران سیستم می‌توانند وارد شوند</p> */}
                        </div>

                        {/* Form */}
                        <div className="p-8 pt-2" dir="rtl">
                            {status && (
                                <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-xl text-green-700 text-sm">
                                    {status}
                                </div>
                            )}

                            <form onSubmit={submit} className="space-y-6">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                                        آدرس ایمیل *
                                    </label>
                                    <input
                                        type="email"
                                        value={data.email}
                                        onChange={(e) => setData('email', e.target.value)}
                                        className={`w-full px-4 py-4 border-2 rounded-xl focus:ring-4 transition-all duration-200 text-left ${
                                            errors.email
                                                ? 'border-red-300 focus:ring-red-100 focus:border-red-500'
                                                : 'border-gray-200 focus:ring-sky-100 focus:border-sky-500'
                                        }`}
                                        placeholder="admin@example.com یا agency@example.com"
                                        dir="ltr"
                                        autoComplete="username"
                                        autoFocus
                                        required
                                    />
                                    {errors.email && (
                                        <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                                            <p className="text-red-600 text-sm">{errors.email}</p>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-3">
                                        رمز عبور *
                                    </label>
                                    <input
                                        type="password"
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        className={`w-full px-4 py-4 border-2 rounded-xl focus:ring-4 transition-all duration-200 text-left ${
                                            errors.password
                                                ? 'border-red-300 focus:ring-red-100 focus:border-red-500'
                                                : 'border-gray-200 focus:ring-sky-100 focus:border-sky-500'
                                        }`}
                                        placeholder="رمز عبور خود را وارد کنید"
                                        dir="ltr"
                                        autoComplete="current-password"
                                        required
                                    />
                                    {errors.password && (
                                        <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                                            <p className="text-red-600 text-sm">{errors.password}</p>
                                        </div>
                                    )}
                                </div>

                                <div className="flex items-center justify-between">
                                    <label className="flex items-center">
                                        <input
                                            type="checkbox"
                                            checked={data.remember}
                                            onChange={(e) => setData('remember', e.target.checked)}
                                            className="w-4 h-4 text-sky-600 border-gray-300 rounded focus:ring-sky-500"
                                        />
                                        <span className="mr-2 text-sm text-gray-600">مرا به خاطر بسپار</span>
                                    </label>

                                    {canResetPassword && (
                                        <Link
                                            href={route('password.request')}
                                            className="text-sm text-sky-600 hover:text-sky-700 font-medium"
                                        >
                                            فراموشی رمز عبور؟
                                        </Link>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="w-full bg-gradient-to-r from-sky-500 to-sky-600 text-white py-4 rounded-xl font-semibold text-lg hover:from-sky-600 hover:to-sky-700 transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {processing ? 'در حال ورود...' : 'ورود'}
                                </button>
                            </form>

                            {/* Register Link */}
                            <div className="mt-6 text-center">
                                <p className="text-gray-600 text-sm">
                                    حساب کاربری ندارید؟{' '}
                                    <Link
                                        href="/agency/register"
                                        className="text-sky-600 hover:text-sky-700 font-medium"
                                    >
                                        ثبت نام آژانس
                                    </Link>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}

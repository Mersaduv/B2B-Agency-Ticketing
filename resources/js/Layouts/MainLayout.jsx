import { Head, Link } from '@inertiajs/react';
import { useState, useEffect } from 'react';
import { usePage } from '@inertiajs/react';

export default function MainLayout({ children, title = 'Agency Ticketing' }) {
    const [isScrolled, setIsScrolled] = useState(false);
    const { auth } = usePage().props;
    const user = auth?.user;

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 50);
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <>
            <Head title={title} />
            <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50" dir="rtl">
                {/* Fixed Header */}
                <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
                    isScrolled
                        ? 'bg-white/95 backdrop-blur-md shadow-lg py-2'
                        : 'bg-white/90 backdrop-blur-sm shadow-sm py-4'
                }`}>
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                        <div className="flex justify-between items-center">
                            {/* Logo */}
                            <Link href="/" className="flex items-center space-x-3 space-x-reverse group">
                                <div className={`transition-all duration-300 ${
                                    isScrolled ? 'w-8 h-8' : 'w-10 h-10'
                                }`}>
                                     <div className="w-full h-full bg-gradient-to-br from-sky-500 to-sky-600 rounded-lg flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-200">
                                        <span className={`text-white font-bold ${
                                            isScrolled ? 'text-lg' : 'text-xl'
                                        }`}></span>
                                    </div>
                                </div>
                                <div className="transition-all duration-300">
                                     <h1 className={`font-bold text-gray-900 group-hover:text-sky-600 transition-colors duration-200 ${
                                        isScrolled ? 'text-lg' : 'text-xl'
                                    }`}>
                                        Agency Ticketing
                                    </h1>
                                    {!isScrolled && (
                                        <p className="text-sm text-gray-600 font-medium">سیستم رزرو بلیط آژانس</p>
                                    )}
                                </div>
                            </Link>

                            {/* Navigation */}
                            <nav className="flex items-center space-x-3 space-x-reverse">
                                {/* Main Navigation Links */}
                                <div className="hidden md:flex items-center space-x-3 space-x-reverse">
                                    <Link
                                        href="/"
                                        className="text-gray-700 hover:text-sky-600 px-3 py-2 rounded-lg text-sm font-medium hover:bg-sky-50 transition-all duration-200"
                                    >
                                        صفحه اصلی
                                    </Link>
                                    <Link
                                        href="/bus/tehran-mashhad"
                                        className="text-gray-700 hover:text-sky-600 px-3 py-2 rounded-lg text-sm font-medium hover:bg-sky-50 transition-all duration-200"
                                    >
                                        جستجوی بلیط
                                    </Link>
                                </div>

                                {/* Conditional Navigation based on Auth Status */}
                                {user ? (
                                    /* Authenticated User Menu */
                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        {/* Dashboard Link based on Role */}
                                        {user.role === 'admin' ? (
                                            <Link
                                                href="/admin"
                                                className="text-gray-700 hover:text-sky-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-sky-50 transition-all duration-200 border border-gray-200 hover:border-sky-300"
                                            >
                                                پنل مدیریت
                                            </Link>
                                        ) : (
                                            <Link
                                                href="/dashboard"
                                                className="text-gray-700 hover:text-sky-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-sky-50 transition-all duration-200 border border-gray-200 hover:border-sky-300"
                                            >
                                                داشبورد آژانس
                                            </Link>
                                        )}

                                        {/* User Profile Dropdown */}
                                        <div className="relative group">
                                            <button className="flex items-center space-x-2 space-x-reverse px-4 py-2 rounded-lg text-sm font-medium text-gray-700 hover:text-sky-600 hover:bg-sky-50 transition-all duration-200">
                                                <div className="w-8 h-8 bg-gradient-to-br from-sky-500 to-sky-600 rounded-full flex items-center justify-center">
                                                    <span className="text-white text-xs font-bold">
                                                        {user.name?.charAt(0)?.toUpperCase() || 'U'}
                                                    </span>
                                                </div>
                                                <span className="hidden md:block">{user.name}</span>
                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                                </svg>
                                            </button>

                                            {/* Dropdown Menu */}
                                            <div className="absolute left-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                                                <div className="py-2">
                                                    <Link
                                                        href="/profile"
                                                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                                                    >
                                                        پروفایل
                                                    </Link>
                                                    <Link
                                                        href="/logout"
                                                        method="post"
                                                        className="block px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                                                    >
                                                        خروج
                                                    </Link>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    /* Guest User Buttons */
                                    <div className="flex items-center space-x-2 space-x-reverse">
                                        {/* Login Button */}
                                        <Link
                                            href="/login"
                                            className="text-gray-700 hover:text-sky-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-sky-50 transition-all duration-200 border border-gray-200 hover:border-sky-300"
                                        >
                                            ورود
                                        </Link>

                                        {/* Registration Button */}
                                        <Link
                                            href="/register/select"
                                            className="bg-gradient-to-r from-sky-500 to-sky-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:from-sky-600 hover:to-sky-700 transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-105"
                                        >
                                            ثبت نام
                                        </Link>
                                    </div>
                                )}

                                {/* Mobile Menu Button */}
                                <button className="md:hidden p-2 rounded-lg text-gray-700 hover:text-sky-600 hover:bg-sky-50 transition-all duration-200">
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                    </svg>
                                </button>
                            </nav>
                        </div>
                    </div>
                </header>

                {/* Main Content */}
                <main className={`transition-all duration-300 ${
                    isScrolled ? 'pt-20' : 'pt-24'
                }`}>
                    {children}
                </main>

                {/* Fixed Footer */}
                <footer className="bg-white/90 backdrop-blur-sm border-t border-gray-200 mt-auto">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                            {/* Company Info */}
                            <div className="md:col-span-2">
                                <div className="flex items-center space-x-3 space-x-reverse mb-4">
                                     <div className="w-10 h-10 bg-gradient-to-br from-sky-500 to-sky-600 rounded-lg flex items-center justify-center">
                                        <span className="text-white font-bold text-lg"></span>
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-gray-900">Agency Ticketing</h3>
                                        <p className="text-sm text-gray-600 font-medium">سیستم رزرو بلیط آژانس</p>
                                    </div>
                                </div>
                                <p className="text-gray-600 text-sm leading-relaxed">
                                    بهترین پلتفرم برای رزرو بلیط اتوبوس با امکانات پیشرفته و رابط کاربری آسان.
                                    با ما سفر راحت و امنی را تجربه کنید.
                                </p>
                            </div>

                            {/* Quick Links */}
                            <div>
                                <h4 className="text-sm font-semibold text-gray-900 mb-4">لینک‌های سریع</h4>
                                <ul className="space-y-2">
                                    <li>
                                         <Link href="/" className="text-sm text-gray-600 hover:text-sky-600 transition-colors">
                                            صفحه اصلی
                                        </Link>
                                    </li>
                                    <li>
                                         <Link href="/bus/tehran-mashhad" className="text-sm text-gray-600 hover:text-sky-600 transition-colors">
                                            جستجوی بلیط
                                        </Link>
                                    </li>
                                    <li>
                                         <Link href="/agency/register" className="text-sm text-gray-600 hover:text-sky-600 transition-colors">
                                            ثبت نام آژانس
                                        </Link>
                                    </li>
                                </ul>
                            </div>

                            {/* Contact Info */}
                            <div>
                                <h4 className="text-sm font-semibold text-gray-900 mb-4">تماس با ما</h4>
                                <div className="space-y-2">
                                    <p className="text-sm text-gray-600">📞 021-12345678</p>
                                    <p className="text-sm text-gray-600">✉️ info@agencyticketing.com</p>
                                </div>
                            </div>
                        </div>

                        {/* Bottom Bar */}
                        <div className="border-t border-gray-200 mt-8 pt-6">
                            <div className="flex flex-col md:flex-row justify-between items-center">
                                <p className="text-sm text-gray-500">
                                    © 2025 Agency Ticketing. تمامی حقوق محفوظ است.
                                </p>
                            </div>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}

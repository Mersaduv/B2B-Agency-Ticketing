import { Link } from '@inertiajs/react';
import { Menu } from 'lucide-react';

export const APP_HEADER_HEIGHT_CLASS = 'h-14';

export default function AppTopBar({ title, onMenuClick, user, children }) {
    const displayName = user?.fullname || user?.name || 'کاربر';
    const initial = displayName.charAt(0).toUpperCase();

    return (
        <header className="fixed top-0 left-0 right-0 lg:right-64 z-40 bg-white border-b border-gray-200">
            <div className={`flex ${APP_HEADER_HEIGHT_CLASS} items-center justify-between gap-3 px-4 sm:px-6`}>
                <div className="flex items-center gap-3 min-w-0">
                    <button
                        type="button"
                        onClick={onMenuClick}
                        className="lg:hidden p-2 -mr-1 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                        aria-label="باز کردن منو"
                    >
                        <Menu className="w-5 h-5" />
                    </button>
                    <h1 className="text-base font-semibold text-gray-900 truncate sm:text-lg">
                        {title}
                    </h1>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                    {children}
                    {user && (
                        <Link
                            href="/profile"
                            className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-gray-50 transition-colors"
                        >
                            <span className="hidden md:block text-sm text-gray-600 max-w-[160px] truncate">
                                {displayName}
                            </span>
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-sm font-medium text-gray-700">
                                {initial}
                            </span>
                        </Link>
                    )}
                </div>
            </div>
        </header>
    );
}

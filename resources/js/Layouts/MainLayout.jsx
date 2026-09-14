import { Head } from '@inertiajs/react';

export default function MainLayout({ children, title = 'Agency Ticketing' }) {
    return (
        <>
            <Head title={title} />
            <div
                className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 py-12 px-4"
                dir="rtl"
            >
                <main className="w-full">{children}</main>
            </div>
        </>
    );
}

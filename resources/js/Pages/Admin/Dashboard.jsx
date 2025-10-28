import { Head, Link } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';

export default function AdminDashboard({ auth }) {
    const user = auth.user;

    return (
        <AdminLayout title="داشبورد مدیریت">
            <Head title="داشبورد مدیریت" />

            <div className="space-y-6">
                {/* Welcome Section */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">
                        خوش آمدید، {user?.name}!
                    </h1>
                    <p className="text-gray-600 text-lg">
                        به پنل مدیریت سیستم خوش آمدید
                    </p>
                </div>
            </div>
        </AdminLayout>
    );
}

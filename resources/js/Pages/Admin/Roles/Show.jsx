import { Head, Link } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import BackButton from '@/Components/BackButton';

export default function RoleShow({ role }) {
    return (
        <AdminLayout title="جزئیات نقش">
            <Head title={role?.display_name || 'نقش'} />
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <BackButton />
                        <h1 className="text-2xl font-bold">{role.display_name}</h1>
                    </div>
                    <Link
                        href={`/admin/roles/${role.id}/edit`}
                        className="px-4 py-2 rounded-lg bg-sky-600 text-white"
                    >
                        ویرایش
                    </Link>
                </div>
                <div className="rounded-xl border bg-white p-6 space-y-3">
                    <p><span className="text-gray-500">توضیح:</span> {role.description || '—'}</p>
                    <p><span className="text-gray-500">محدوده:</span> {role.scope}</p>
                    <p><span className="text-gray-500">وضعیت:</span> {role.is_active ? 'فعال' : 'غیرفعال'}</p>
                </div>
                <div className="rounded-xl border bg-white p-6">
                    <h2 className="font-semibold mb-3">مجوزها</h2>
                    <ul className="grid md:grid-cols-2 gap-2 text-sm">
                        {(role.permissions || []).map((permission) => (
                            <li key={permission.id} className="rounded bg-gray-50 px-3 py-2">
                                {permission.display_name || permission.name}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </AdminLayout>
    );
}

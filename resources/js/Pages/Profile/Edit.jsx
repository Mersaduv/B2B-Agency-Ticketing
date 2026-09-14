import { Head } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import AgencyLayout from '@/Layouts/AgencyLayout';
import TransportOperatorLayout from '@/Layouts/TransportOperatorLayout';
import ListPage from '@/Components/ListPage';
import ListPageHeader from '@/Components/ListPageHeader';
import InfoCard from '@/Components/InfoCard';
import BackButton from '@/Components/BackButton';
import { User, Lock } from 'lucide-react';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import { formatDateWithTime } from '@/Utils/formatters';

const PANEL_LAYOUTS = {
    admin: AdminLayout,
    agency: AgencyLayout,
    transport: TransportOperatorLayout,
};

const PANEL_HOME = {
    admin: '/admin/dashboard',
    agency: '/agency/dashboard',
    transport: '/transport/dashboard',
};

export default function Edit({ mustVerifyEmail, status, panel = 'admin', profile = {} }) {
    const Layout = PANEL_LAYOUTS[panel] || AdminLayout;
    const homeHref = PANEL_HOME[panel] || '/admin/dashboard';

    return (
        <Layout title="پروفایل کاربری">
            <Head title="پروفایل کاربری" />

            <ListPage>
                <ListPageHeader
                    title="پروفایل کاربری"
                    description="مدیریت اطلاعات حساب و رمز عبور"
                    actions={<BackButton href={homeHref} label="بازگشت به داشبورد" />}
                />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
                    <InfoCard icon={User} title="خلاصه حساب" className="lg:col-span-1">
                        <div className="space-y-4">
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-sky-600 to-blue-900 text-white flex items-center justify-center text-2xl font-bold shrink-0">
                                    {(profile.fullname || profile.name || 'U').charAt(0)}
                                </div>
                                <div className="min-w-0">
                                    <p className="font-bold text-gray-900 truncate">{profile.fullname || profile.name}</p>
                                    <p className="text-sm text-gray-500">@{profile.username || '—'}</p>
                                </div>
                            </div>
                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">نقش</span>
                                    <span className="font-medium text-gray-900">{profile.role_label || '—'}</span>
                                </div>
                                {profile.organization && (
                                    <div className="flex justify-between gap-3">
                                        <span className="text-gray-500">سازمان</span>
                                        <span className="font-medium text-gray-900 text-left">{profile.organization}</span>
                                    </div>
                                )}
                                {profile.organization_city && (
                                    <div className="flex justify-between gap-3">
                                        <span className="text-gray-500">شهر</span>
                                        <span className="font-medium text-gray-900">{profile.organization_city}</span>
                                    </div>
                                )}
                                <div className="flex justify-between gap-3">
                                    <span className="text-gray-500">آخرین ورود</span>
                                    <span className="font-medium text-gray-900">{formatDateWithTime(profile.last_login_at)}</span>
                                </div>
                            </div>
                        </div>
                    </InfoCard>

                    <div className="lg:col-span-2 space-y-6">
                        <InfoCard icon={User} title="اطلاعات شخصی">
                            <UpdateProfileInformationForm
                                mustVerifyEmail={mustVerifyEmail}
                                status={status}
                            />
                        </InfoCard>

                        <InfoCard icon={Lock} title="تغییر رمز عبور">
                            <UpdatePasswordForm />
                        </InfoCard>
                    </div>
                </div>
            </ListPage>
        </Layout>
    );
}

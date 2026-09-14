import { Head, Link } from "@inertiajs/react";
import AdminLayout from "@/Layouts/AdminLayout";
import AgencyLayout from "@/Layouts/AgencyLayout";
import TransportOperatorLayout from "@/Layouts/TransportOperatorLayout";

const layouts = {
    admin: AdminLayout,
    agency: AgencyLayout,
    transport: TransportOperatorLayout,
};

export default function ComingSoon({
    title = "این بخش هنوز آماده نیست",
    description = "این قابلیت در فازهای بعدی تکمیل می‌شود. از منوی اصلی به بخش‌های فعال برگردید.",
    panel = "transport",
    backHref,
    backLabel = "بازگشت",
}) {
    const Layout = layouts[panel] || TransportOperatorLayout;

    return (
        <Layout title={title}>
            <Head title={title} />
            <div className="max-w-xl mx-auto mt-10 rounded-xl border border-amber-200 bg-amber-50 p-8 text-center">
                <h1 className="text-xl font-bold text-gray-900 mb-3">{title}</h1>
                <p className="text-gray-600 mb-6">{description}</p>
                {backHref && (
                    <Link
                        href={backHref}
                        className="inline-flex items-center px-4 py-2 rounded-lg bg-sky-600 text-white hover:bg-sky-700"
                    >
                        {backLabel}
                    </Link>
                )}
            </div>
        </Layout>
    );
}

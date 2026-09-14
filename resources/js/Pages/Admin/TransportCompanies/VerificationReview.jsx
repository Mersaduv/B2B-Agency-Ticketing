import { Head, Link, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useState } from 'react';
import { FaTruck, FaCheckCircle, FaTimesCircle, FaExclamationTriangle, FaClock, FaEye, FaImage } from 'react-icons/fa';
import ReusableModal from '@/Components/ReusableModal';
import { formatDateTime } from '@/Utils/formatters';

export default function VerificationReview({ companies }) {
    const [selectedCompany, setSelectedCompany] = useState(null);
    const [showImageModal, setShowImageModal] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);
    const [actionModal, setActionModal] = useState(null); // 'approve' or 'reject'

    const { data, setData, post, processing } = useForm({
        notes: '',
        reason: '',
    });

    const handleApprove = (e) => {
        e.preventDefault();
        post(route('admin.transport-companies.approve-verification', selectedCompany.id), {
            onSuccess: () => {
                setActionModal(null);
                setSelectedCompany(null);
                setData({ notes: '', reason: '' });
            },
        });
    };

    const handleReject = (e) => {
        e.preventDefault();
        post(route('admin.transport-companies.reject-verification', selectedCompany.id), {
            onSuccess: () => {
                setActionModal(null);
                setSelectedCompany(null);
                setData({ notes: '', reason: '' });
            },
        });
    };

    const handleSetUnderReview = (company) => {
        router.post(route('admin.transport-companies.under-review', company.id));
    };

    const showImage = (imageUrl) => {
        setSelectedImage(imageUrl);
        setShowImageModal(true);
    };

    const getVerificationBadge = (status) => {
        const badges = {
            pending: (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                    <FaClock className="ml-1" />
                    در انتظار
                </span>
            ),
            under_review: (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    <FaExclamationTriangle className="ml-1" />
                    در حال بررسی
                </span>
            ),
        };

        return badges[status] || badges.pending;
    };

    return (
        <AdminLayout>
            <Head title="بررسی احراز هویت شرکت‌های حمل‌ونقل" />

            <div className="py-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="md:flex md:items-center md:justify-between mb-6">
                        <div className="flex-1 min-w-0">
                            <h2 className="text-2xl font-bold leading-7 text-gray-900 sm:text-3xl sm:truncate">
                                بررسی احراز هویت شرکت‌های حمل‌ونقل
                            </h2>
                            <p className="mt-2 text-sm text-gray-500">
                                شرکت‌هایی که مدارک احراز هویت خود را ارسال کرده‌اند
                            </p>
                        </div>
                        <div className="mt-4 flex md:mt-0 md:mr-4">
                            <Link
                                href={route('admin.transport-companies.index')}
                                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                            >
                                بازگشت به لیست
                            </Link>
                        </div>
                    </div>

                    {/* Companies List */}
                    <div className="space-y-6">
                        {companies.data.length === 0 ? (
                            <div className="bg-white shadow rounded-lg p-12 text-center">
                                <FaTruck className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                                <h3 className="text-lg font-medium text-gray-900 mb-2">
                                    هیچ شرکتی در انتظار بررسی نیست
                                </h3>
                                <p className="text-sm text-gray-500">
                                    همه شرکت‌ها بررسی شده‌اند
                                </p>
                            </div>
                        ) : (
                            companies.data.map((company) => (
                                <div key={company.id} className="bg-white shadow rounded-lg overflow-hidden">
                                    <div className="p-6">
                                        <div className="flex items-start justify-between">
                                            <div className="flex-1">
                                                <div className="flex items-center">
                                                    <h3 className="text-lg font-medium text-gray-900">
                                                        {company.name}
                                                    </h3>
                                                    <span className="mr-3">
                                                        {getVerificationBadge(company.verification_status)}
                                                    </span>
                                                </div>
                                                <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm text-gray-500">
                                                    <div>
                                                        <strong>ایمیل:</strong> {company.email}
                                                    </div>
                                                    <div>
                                                        <strong>تلفن:</strong> {company.phone}
                                                    </div>
                                                    <div>
                                                        <strong>شماره مجوز:</strong> {company.license_number}
                                                    </div>
                                                </div>
                                                {company.verification_submitted_at && (
                                                    <p className="mt-2 text-xs text-gray-400">
                                                        تاریخ ارسال: {formatDateTime(company.verification_submitted_at)}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        {/* Documents Grid */}
                                        <div className="mt-6">
                                            <h4 className="text-sm font-medium text-gray-700 mb-3">مدارک ارسال شده</h4>
                                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                                {company.company_logo_path && (
                                                    <div className="relative group">
                                                        <img
                                                            src={company.company_logo_path}
                                                            alt="Company Logo"
                                                            className="w-full h-32 object-cover rounded border cursor-pointer"
                                                            onClick={() => showImage(company.company_logo_path)}
                                                        />
                                                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 rounded transition-all flex items-center justify-center">
                                                            <FaImage className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                                        </div>
                                                        <p className="text-xs text-center mt-1 text-gray-600">لوگوی شرکت</p>
                                                    </div>
                                                )}
                                                {company.office_exterior_path && (
                                                    <div className="relative group">
                                                        <img
                                                            src={company.office_exterior_path}
                                                            alt="Office Exterior"
                                                            className="w-full h-32 object-cover rounded border cursor-pointer"
                                                            onClick={() => showImage(company.office_exterior_path)}
                                                        />
                                                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 rounded transition-all flex items-center justify-center">
                                                            <FaImage className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                                        </div>
                                                        <p className="text-xs text-center mt-1 text-gray-600">نمای بیرون دفتر</p>
                                                    </div>
                                                )}
                                                {company.owner_photo_path && (
                                                    <div className="relative group">
                                                        <img
                                                            src={company.owner_photo_path}
                                                            alt="Owner Photo"
                                                            className="w-full h-32 object-cover rounded border cursor-pointer"
                                                            onClick={() => showImage(company.owner_photo_path)}
                                                        />
                                                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 rounded transition-all flex items-center justify-center">
                                                            <FaImage className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                                        </div>
                                                        <p className="text-xs text-center mt-1 text-gray-600">تصویر صاحب شرکت</p>
                                                    </div>
                                                )}
                                                {company.business_license_path && (
                                                    <div className="relative group">
                                                        <img
                                                            src={company.business_license_path}
                                                            alt="Business License"
                                                            className="w-full h-32 object-cover rounded border cursor-pointer"
                                                            onClick={() => showImage(company.business_license_path)}
                                                        />
                                                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 rounded transition-all flex items-center justify-center">
                                                            <FaImage className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                                        </div>
                                                        <p className="text-xs text-center mt-1 text-gray-600">مجوز کسب و کار</p>
                                                    </div>
                                                )}
                                                {company.transport_license_path && (
                                                    <div className="relative group">
                                                        <img
                                                            src={company.transport_license_path}
                                                            alt="Transport License"
                                                            className="w-full h-32 object-cover rounded border cursor-pointer"
                                                            onClick={() => showImage(company.transport_license_path)}
                                                        />
                                                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 rounded transition-all flex items-center justify-center">
                                                            <FaImage className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                                                        </div>
                                                        <p className="text-xs text-center mt-1 text-gray-600">مجوز حمل‌ونقل</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Company Info */}
                                        {company.description && (
                                            <div className="mt-4">
                                                <h4 className="text-sm font-medium text-gray-700 mb-2">توضیحات شرکت</h4>
                                                <p className="text-sm text-gray-600">{company.description}</p>
                                            </div>
                                        )}

                                        {/* Users */}
                                        {company.users && company.users.length > 0 && (
                                            <div className="mt-4">
                                                <h4 className="text-sm font-medium text-gray-700 mb-2">کاربران</h4>
                                                <div className="flex flex-wrap gap-2">
                                                    {company.users.map((user) => (
                                                        <span key={user.id} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                                                            {user.name} ({user.email})
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        )}

                                        {/* Action Buttons */}
                                        <div className="mt-6 flex items-center gap-3">
                                            <button
                                                onClick={() => {
                                                    setSelectedCompany(company);
                                                    setData({ ...data, notes: '' });
                                                    setActionModal('approve');
                                                }}
                                                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700"
                                            >
                                                <FaCheckCircle className="ml-2" />
                                                تأیید احراز هویت
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setSelectedCompany(company);
                                                    setData({ ...data, reason: '' });
                                                    setActionModal('reject');
                                                }}
                                                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700"
                                            >
                                                <FaTimesCircle className="ml-2" />
                                                رد احراز هویت
                                            </button>
                                            {company.verification_status === 'pending' && (
                                                <button
                                                    onClick={() => handleSetUnderReview(company)}
                                                    className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                                                >
                                                    <FaExclamationTriangle className="ml-2" />
                                                    در حال بررسی
                                                </button>
                                            )}
                                            <Link
                                                href={route('admin.transport-companies.show', company.id)}
                                                className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                                            >
                                                <FaEye className="ml-2" />
                                                مشاهده جزئیات
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Pagination */}
                    {companies.links && companies.links.length > 3 && (
                        <div className="mt-6 bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6 rounded-lg shadow">
                            <div className="flex-1 flex justify-between sm:hidden">
                                {companies.prev_page_url && (
                                    <Link
                                        href={companies.prev_page_url}
                                        className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                                    >
                                        قبلی
                                    </Link>
                                )}
                                {companies.next_page_url && (
                                    <Link
                                        href={companies.next_page_url}
                                        className="mr-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
                                    >
                                        بعدی
                                    </Link>
                                )}
                            </div>
                            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                                <div>
                                    <p className="text-sm text-gray-700">
                                        نمایش{' '}
                                        <span className="font-medium">{companies.from}</span>
                                        {' '}تا{' '}
                                        <span className="font-medium">{companies.to}</span>
                                        {' '}از{' '}
                                        <span className="font-medium">{companies.total}</span>
                                        {' '}نتیجه
                                    </p>
                                </div>
                                <div>
                                    <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                                        {companies.links.map((link, index) => (
                                            <Link
                                                key={index}
                                                href={link.url || '#'}
                                                className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                                                    link.active
                                                        ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                                                        : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                                                } ${index === 0 ? 'rounded-r-md' : ''} ${
                                                    index === companies.links.length - 1 ? 'rounded-l-md' : ''
                                                }`}
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        ))}
                                    </nav>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Image Modal */}
                    <ReusableModal
                        isOpen={showImageModal}
                        onClose={() => setShowImageModal(false)}
                        title="مشاهده تصویر"
                        size="lg"
                    >
                        {selectedImage && (
                            <img
                                src={selectedImage}
                                alt="Document"
                                className="w-full h-auto"
                            />
                        )}
                    </ReusableModal>

                    {/* Action Modals */}
                    <ReusableModal
                        isOpen={actionModal === 'approve'}
                        onClose={() => setActionModal(null)}
                        title="تأیید احراز هویت"
                        type="success"
                    >
                        <form onSubmit={handleApprove}>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    یادداشت (اختیاری)
                                </label>
                                <textarea
                                    value={data.notes}
                                    onChange={(e) => setData('notes', e.target.value)}
                                    rows="3"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
                                    placeholder="یادداشت‌های خود را وارد کنید..."
                                />
                            </div>
                            <p className="text-sm text-gray-500 mb-4">
                                با تأیید احراز هویت، شرکت به صورت کامل فعال خواهد شد.
                            </p>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setActionModal(null)}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                                >
                                    انصراف
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 disabled:opacity-50"
                                >
                                    {processing ? 'در حال پردازش...' : 'تأیید احراز هویت'}
                                </button>
                            </div>
                        </form>
                    </ReusableModal>

                    <ReusableModal
                        isOpen={actionModal === 'reject'}
                        onClose={() => setActionModal(null)}
                        title="رد احراز هویت"
                        type="danger"
                    >
                        <form onSubmit={handleReject}>
                            <div className="mb-4">
                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                    دلیل رد *
                                </label>
                                <textarea
                                    value={data.reason}
                                    onChange={(e) => setData('reason', e.target.value)}
                                    rows="3"
                                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500"
                                    placeholder="دلیل رد احراز هویت را وارد کنید..."
                                    required
                                />
                            </div>
                            <p className="text-sm text-gray-500 mb-4">
                                با رد احراز هویت، شرکت باید مجدداً مدارک خود را ارسال کند.
                            </p>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setActionModal(null)}
                                    className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                                >
                                    انصراف
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50"
                                >
                                    {processing ? 'در حال پردازش...' : 'رد احراز هویت'}
                                </button>
                            </div>
                        </form>
                    </ReusableModal>
                </div>
            </div>
        </AdminLayout>
    );
}

import { Head, Link, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useState } from 'react';
import { FaEye, FaCheck, FaTimes, FaFileAlt, FaUser, FaBuilding, FaCalendarAlt } from 'react-icons/fa';

export default function KycReview({ agencies }) {
    const [selectedAgency, setSelectedAgency] = useState(null);
    const [showModal, setShowModal] = useState(false);

    const { post: approveKyc, processing: approving } = useForm();
    const { post: rejectKyc, processing: rejecting } = useForm();

    const getStatusBadge = (status) => {
        const statusClasses = {
            pending: 'bg-yellow-100 text-yellow-800',
            approved: 'bg-green-100 text-green-800',
            rejected: 'bg-red-100 text-red-800',
            under_review: 'bg-blue-100 text-blue-800',
        };
        const statusLabels = {
            pending: 'در انتظار',
            approved: 'تایید شده',
            rejected: 'رد شده',
            under_review: 'در حال بررسی',
        };
        return (
            <span className={`px-3 py-1 text-sm font-medium rounded-full ${statusClasses[status]}`}>
                {statusLabels[status]}
            </span>
        );
    };

    const handleApprove = (agencyId) => {
        approveKyc(route('admin.agencies.approve-kyc', agencyId), {
            onSuccess: () => {
                setShowModal(false);
                setSelectedAgency(null);
            }
        });
    };

    const handleReject = (agencyId, reason) => {
        rejectKyc(route('admin.agencies.reject-kyc', agencyId), {
            data: { kyc_notes: reason },
            onSuccess: () => {
                setShowModal(false);
                setSelectedAgency(null);
            }
        });
    };

    const openModal = (agency) => {
        setSelectedAgency(agency);
        setShowModal(true);
    };

    return (
        <AdminLayout title="بررسی مدارک احراز هویت">
            <Head title="بررسی مدارک احراز هویت" />

            <div className="space-y-6">
                {/* Header */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900">بررسی مدارک احراز هویت</h1>
                            <p className="text-gray-600 mt-1">مدیریت و بررسی مدارک آژانس‌ها</p>
                        </div>
                        <div className="flex items-center space-x-4 space-x-reverse">
                            <div className="text-sm text-gray-600">
                                <span className="font-medium">کل آژانس‌ها:</span> {agencies.length}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center">
                            <div className="p-3 bg-yellow-100 rounded-lg">
                                <FaFileAlt className="h-6 w-6 text-yellow-600" />
                            </div>
                            <div className="mr-4">
                                <p className="text-sm font-medium text-gray-600">در انتظار بررسی</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {agencies.filter(a => a.kyc_status === 'pending').length}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center">
                            <div className="p-3 bg-green-100 rounded-lg">
                                <FaCheck className="h-6 w-6 text-green-600" />
                            </div>
                            <div className="mr-4">
                                <p className="text-sm font-medium text-gray-600">تایید شده</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {agencies.filter(a => a.kyc_status === 'approved').length}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center">
                            <div className="p-3 bg-red-100 rounded-lg">
                                <FaTimes className="h-6 w-6 text-red-600" />
                            </div>
                            <div className="mr-4">
                                <p className="text-sm font-medium text-gray-600">رد شده</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {agencies.filter(a => a.kyc_status === 'rejected').length}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <div className="flex items-center">
                            <div className="p-3 bg-blue-100 rounded-lg">
                                <FaEye className="h-6 w-6 text-blue-600" />
                            </div>
                            <div className="mr-4">
                                <p className="text-sm font-medium text-gray-600">در حال بررسی</p>
                                <p className="text-2xl font-bold text-gray-900">
                                    {agencies.filter(a => a.kyc_status === 'under_review').length}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Agencies Table */}
                <div className="bg-white rounded-lg shadow-sm border border-gray-200">
                    <div className="px-6 py-4 border-b border-gray-200">
                        <h3 className="text-lg font-semibold text-gray-900">لیست آژانس‌ها</h3>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        آژانس
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        وضعیت KYC
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        تاریخ ارسال
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        عملیات
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {agencies.map((agency) => (
                                    <tr key={agency.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                {agency.kyc_status === 'approved' && agency.agency_logo_path ? (
                                                    <div className="w-10 h-10 rounded-lg overflow-hidden border-2 border-green-200 shadow-sm">
                                                        <img
                                                            src={agency.agency_logo_path.startsWith('/storage/') ? agency.agency_logo_path : `/storage/${agency.agency_logo_path}`}
                                                            alt="لوگوی آژانس"
                                                            className="w-full h-full object-cover"
                                                            onError={(e) => {
                                                                e.target.style.display = 'none';
                                                                e.target.parentNode.innerHTML = '<div class="w-full h-full bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white font-semibold">' + agency.name.charAt(0).toUpperCase() + '</div>';
                                                            }}
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white font-semibold">
                                                        {agency.name.charAt(0).toUpperCase()}
                                                    </div>
                                                )}
                                                <div className="mr-4">
                                                    <div className="text-sm font-medium text-gray-900">
                                                        {agency.name}
                                                    </div>
                                                    <div className="text-sm text-gray-500">
                                                        {agency.email}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {getStatusBadge(agency.kyc_status)}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {agency.kyc_submitted_at ? (
                                                <div className="flex items-center">
                                                    <FaCalendarAlt className="h-4 w-4 ml-2" />
                                                    {new Date(agency.kyc_submitted_at).toLocaleDateString('fa-IR')}
                                                </div>
                                            ) : (
                                                'ارسال نشده'
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                            <div className="flex items-center space-x-2 space-x-reverse">
                                                <button
                                                    onClick={() => openModal(agency)}
                                                    className="text-blue-600 hover:text-blue-900 bg-blue-50 hover:bg-blue-100 px-3 py-1 rounded-md transition-colors"
                                                >
                                                    <FaEye className="h-4 w-4" />
                                                </button>
                                                {agency.kyc_status === 'pending' && (
                                                    <>
                                                        <button
                                                            onClick={() => handleApprove(agency.id)}
                                                            disabled={approving}
                                                            className="text-green-600 hover:text-green-900 bg-green-50 hover:bg-green-100 px-3 py-1 rounded-md transition-colors disabled:opacity-50"
                                                        >
                                                            <FaCheck className="h-4 w-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => handleReject(agency.id, 'مدارک ناقص')}
                                                            disabled={rejecting}
                                                            className="text-red-600 hover:text-red-900 bg-red-50 hover:bg-red-100 px-3 py-1 rounded-md transition-colors disabled:opacity-50"
                                                        >
                                                            <FaTimes className="h-4 w-4" />
                                                        </button>
                                                    </>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Modal */}
                {showModal && selectedAgency && (
                    <div className="fixed inset-0 z-50 overflow-y-auto">
                        <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowModal(false)}></div>

                            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full">
                                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                                    <div className="flex items-center justify-between mb-6">
                                        <h3 className="text-lg font-semibold text-gray-900">
                                            بررسی مدارک {selectedAgency.name}
                                        </h3>
                                        <button
                                            onClick={() => setShowModal(false)}
                                            className="text-gray-400 hover:text-gray-600"
                                        >
                                            <FaTimes className="h-6 w-6" />
                                        </button>
                                    </div>

                                    <div className="space-y-6">
                                        {/* Agency Info */}
                                        <div className="bg-gray-50 rounded-lg p-4">
                                            <h4 className="font-medium text-gray-900 mb-3">اطلاعات آژانس</h4>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="text-sm font-medium text-gray-600">نام آژانس</label>
                                                    <p className="text-sm text-gray-900">{selectedAgency.name}</p>
                                                </div>
                                                <div>
                                                    <label className="text-sm font-medium text-gray-600">ایمیل</label>
                                                    <p className="text-sm text-gray-900">{selectedAgency.email}</p>
                                                </div>
                                                <div>
                                                    <label className="text-sm font-medium text-gray-600">تلفن</label>
                                                    <p className="text-sm text-gray-900">{selectedAgency.phone}</p>
                                                </div>
                                                <div>
                                                    <label className="text-sm font-medium text-gray-600">شهر</label>
                                                    <p className="text-sm text-gray-900">{selectedAgency.city}</p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Documents */}
                                        <div>
                                            <h4 className="font-medium text-gray-900 mb-3">مدارک ارسال شده</h4>
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                {selectedAgency.agency_logo_path && (
                                                    <div className="border rounded-lg p-4">
                                                        <h5 className="font-medium text-gray-900 mb-2">لوگوی آژانس</h5>
                                                        <img
                                                            src={`/storage/${selectedAgency.agency_logo_path}`}
                                                            alt="لوگوی آژانس"
                                                            className="w-full h-32 object-cover rounded"
                                                        />
                                                    </div>
                                                )}
                                                {selectedAgency.office_exterior_path && (
                                                    <div className="border rounded-lg p-4">
                                                        <h5 className="font-medium text-gray-900 mb-2">نمای بیرون دفتر</h5>
                                                        <img
                                                            src={`/storage/${selectedAgency.office_exterior_path}`}
                                                            alt="نمای بیرون دفتر"
                                                            className="w-full h-32 object-cover rounded"
                                                        />
                                                    </div>
                                                )}
                                                {selectedAgency.owner_photo_path && (
                                                    <div className="border rounded-lg p-4">
                                                        <h5 className="font-medium text-gray-900 mb-2">تصویر صاحب آژانس</h5>
                                                        <img
                                                            src={`/storage/${selectedAgency.owner_photo_path}`}
                                                            alt="تصویر صاحب آژانس"
                                                            className="w-full h-32 object-cover rounded"
                                                        />
                                                    </div>
                                                )}
                                                {selectedAgency.tazkira_image_path && (
                                                    <div className="border rounded-lg p-4">
                                                        <h5 className="font-medium text-gray-900 mb-2">تصویر تذکره</h5>
                                                        <img
                                                            src={`/storage/${selectedAgency.tazkira_image_path}`}
                                                            alt="تصویر تذکره"
                                                            className="w-full h-32 object-cover rounded"
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Personal Info */}
                                        {selectedAgency.tazkira_number && (
                                            <div className="bg-gray-50 rounded-lg p-4">
                                                <h4 className="font-medium text-gray-900 mb-3">اطلاعات شخصی</h4>
                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                                    <div>
                                                        <label className="text-sm font-medium text-gray-600">شماره تذکره</label>
                                                        <p className="text-sm text-gray-900">{selectedAgency.tazkira_number}</p>
                                                    </div>
                                                    <div>
                                                        <label className="text-sm font-medium text-gray-600">جنسیت</label>
                                                        <p className="text-sm text-gray-900">{selectedAgency.gender === 'male' ? 'مرد' : 'زن'}</p>
                                                    </div>
                                                    <div>
                                                        <label className="text-sm font-medium text-gray-600">تاریخ تولد</label>
                                                        <p className="text-sm text-gray-900">{selectedAgency.birth_date}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                                    {selectedAgency.kyc_status === 'pending' && (
                                        <>
                                            <button
                                                onClick={() => handleApprove(selectedAgency.id)}
                                                disabled={approving}
                                                className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-green-600 text-base font-medium text-white hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
                                            >
                                                {approving ? 'در حال تایید...' : 'تایید مدارک'}
                                            </button>
                                            <button
                                                onClick={() => handleReject(selectedAgency.id, 'مدارک ناقص')}
                                                disabled={rejecting}
                                                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
                                            >
                                                {rejecting ? 'در حال رد...' : 'رد مدارک'}
                                            </button>
                                        </>
                                    )}
                                    <button
                                        onClick={() => setShowModal(false)}
                                        className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:w-auto sm:text-sm"
                                    >
                                        بستن
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}

import { Head, useForm, usePage, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import { useEffect, useRef, useState } from 'react';
import { useAlert, AlertContainer } from '@/Components/Alert';
import ModernPagination from '@/Components/ModernPagination';
import InputError from '@/Components/InputError';
import { FaCity, FaPlus, FaSearch, FaTrash, FaEdit } from 'react-icons/fa';
import ReusableModal from '@/Components/ReusableModal';
import AdvancedFilter from '@/Components/AdvancedFilter';

export default function CitiesIndex({ cities, provinces, stats, filters }) {
    const { alerts, showSuccessModal, showErrorModal, hideAlert } = useAlert();
    const { flash } = usePage().props;

    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || 'all');
    const [editingCity, setEditingCity] = useState(null);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [cityToDelete, setCityToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const isFirstRender = useRef(true);

    // Create form
    const createForm = useForm({
        name: '',
        name_en: '',
        code: '',
        province_id: '',
        is_active: true,
    });

    // Edit form
    const editForm = useForm({
        name: '',
        name_en: '',
        code: '',
        province_id: '',
        is_active: true,
    });

    const isCreateFormValid = () => {
        return (
            createForm.data.name.trim() !== '' &&
            createForm.data.name_en.trim() !== '' &&
            createForm.data.code.trim().length === 3 &&
            /^[A-Z]{3}$/.test(createForm.data.code.trim()) &&
            !!createForm.data.province_id
        );
    };

    const isEditFormValid = () => {
        return (
            editForm.data.name.trim() !== '' &&
            editForm.data.name_en.trim() !== '' &&
            editForm.data.code.trim().length === 3 &&
            /^[A-Z]{3}$/.test(editForm.data.code.trim()) &&
            !!editForm.data.province_id
        );
    };

    // Show flash messages
    useEffect(() => {
        if (flash?.success) {
            showSuccessModal('عملیات موفق', flash.success, { duration: 0 });
        }
        if (flash?.error) {
            showErrorModal('خطا', flash.error, { duration: 0 });
        }
    }, [flash]);

    // Auto apply filters with debounce
    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }

        const timeout = setTimeout(() => {
            applyFilters();
        }, 400);

        return () => clearTimeout(timeout);
    }, [searchTerm, statusFilter]);

    const applyFilters = (overrides = {}) => {
        const searchValue = overrides.search ?? searchTerm;
        const statusValue = overrides.status ?? statusFilter;

        const params = {};
        if (searchValue) params.search = searchValue;
        if (statusValue && statusValue !== 'all') params.status = statusValue;

        router.get(route('admin.cities.index'), params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleResetFilters = () => {
        setSearchTerm('');
        setStatusFilter('all');
        applyFilters({ search: '', status: 'all' });
    };

    const handleCreateSubmit = (e) => {
        e.preventDefault();

        createForm.post(route('admin.cities.store'), {
            preserveScroll: true,
            onSuccess: () => {
                createForm.reset({
                    name: '',
                    name_en: '',
                    code: '',
                    province_id: '',
                    is_active: true,
                });
                createForm.clearErrors();
                setShowCreateModal(false);
            },
            onError: () => {
                showErrorModal('خطا در ثبت شهر', 'لطفاً خطاهای فرم را بررسی کرده و دوباره تلاش کنید.', { duration: 0 });
            },
        });
    };

    const startEditCity = (city) => {
        setEditingCity(city);
        editForm.setData({
            name: city.name || '',
            name_en: city.name_en || '',
            code: city.code || '',
            province_id: city.province_id || '',
            is_active: city.is_active ?? true,
        });
        editForm.clearErrors();
        setShowEditModal(true);
    };

    const cancelEdit = () => {
        setEditingCity(null);
        editForm.reset({
            name: '',
            name_en: '',
            code: '',
            province_id: '',
            is_active: true,
        });
        setShowEditModal(false);
    };

    const handleUpdateSubmit = (e) => {
        e.preventDefault();
        if (!editingCity) return;

        editForm.put(route('admin.cities.update', editingCity.id), {
            preserveScroll: true,
            onSuccess: () => {
                cancelEdit();
            },
            onError: () => {
                showErrorModal('خطا در به‌روزرسانی', 'لطفاً خطاهای فرم را بررسی کرده و دوباره تلاش کنید.', { duration: 0 });
            },
        });
    };

    const handleDeleteCity = (city) => {
        if (!window.confirm(`آیا از حذف "${city.name}" مطمئن هستید؟ این عملیات قابل بازگشت نیست.`)) {
            return;
        }

        router.delete(route('admin.cities.destroy', city.id), {
            preserveScroll: true,
            onSuccess: () => {
            },
            onError: (errors) => {
                const message = errors?.error || 'حذف شهر به دلیل وابستگی‌های موجود امکان‌پذیر نیست.';
                showErrorModal('خطا در حذف شهر', message, { duration: 0 });
            },
        });
    };

    const openCreateModal = () => {
        createForm.reset({
            name: '',
            name_en: '',
            code: '',
            province_id: '',
            is_active: true,
        });
        createForm.clearErrors();
        setShowCreateModal(true);
    };

    const closeCreateModal = () => {
        setShowCreateModal(false);
        createForm.clearErrors();
    };

    const renderStatusBadge = (isActive) => {
        if (isActive) {
            return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">فعال</span>;
        }
        return <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">غیرفعال</span>;
    };

    return (
        <AdminLayout title="مدیریت شهرها">
            <Head title="مدیریت شهرها" />

            <div className="space-y-6" dir="rtl">
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                                <FaCity className="w-6 h-6 text-blue-500" />
                                مدیریت شهرها
                            </h1>
                        </div>
                        <button
                            type="button"
                            onClick={openCreateModal}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-xl shadow hover:bg-blue-700 transition"
                        >
                            <FaPlus className="w-4 h-4" />
                            شهر جدید
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
                            <div className="text-sm text-blue-700 mb-1">تعداد کل شهرها</div>
                            <div className="text-2xl font-bold text-blue-900">{stats.total}</div>
                        </div>
                        <div className="bg-green-50 border border-green-100 rounded-xl p-4">
                            <div className="text-sm text-green-700 mb-1">شهرهای فعال</div>
                            <div className="text-2xl font-bold text-green-900">{stats.active}</div>
                        </div>
                        <div className="bg-red-50 border border-red-100 rounded-xl p-4">
                            <div className="text-sm text-red-700 mb-1">شهرهای غیرفعال</div>
                            <div className="text-2xl font-bold text-red-900">{stats.inactive}</div>
                        </div>
                    </div>

                    <AdvancedFilter
                        onReset={handleResetFilters}
                        resultCount={cities?.meta?.total || cities?.data?.length || 0}
                    >
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="md:col-span-2 space-y-2">
                                <label className="text-sm font-medium text-gray-700">جستجوی شهر</label>
                                <div className="relative">
                                    <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                    <input
                                        type="text"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        placeholder="نام شهر یا نام انگلیسی را وارد کنید..."
                                        className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm shadow-sm"
                                    />
                                </div>
                                <p className="text-xs text-gray-500">
                                    برای مشاهده سریع شهرها از نام فارسی یا انگلیسی استفاده کنید. نتایج به صورت خودکار به‌روزرسانی می‌شوند.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">وضعیت شهر</label>
                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="w-full py-2.5 px-3 rounded-xl border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm shadow-sm"
                                >
                                    <option value="all">همه وضعیت‌ها</option>
                                    <option value="active">فعال</option>
                                    <option value="inactive">غیرفعال</option>
                                </select>
                                <p className="text-xs text-gray-500">
                                    وضعیت فعال نشان‌دهنده قابلیت استفاده شهر در مسیرها است.
                                </p>
                            </div>
                        </div>
                    </AdvancedFilter>

    <div className="overflow-hidden border border-gray-200 rounded-2xl shadow-sm">
        <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
                <tr>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wide">شهر</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wide">نام انگلیسی</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wide">کد شهر</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wide">ولایت</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wide">کشور</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wide">وضعیت</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wide">مسیرها</th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wide">عملیات</th>
                </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
                {cities.data.length === 0 ? (
                    <tr>
                        <td colSpan="8" className="px-6 py-8 text-center text-sm text-gray-500">
                            شهری برای نمایش وجود ندارد. از فرم بالا برای افزودن شهر جدید استفاده کنید.
                        </td>
                    </tr>
                ) : (
                    cities.data.map((city) => (
                        <tr key={city.id} className="hover:bg-gray-50 transition">
                            <td className="px-4 py-3">
                                <div className="text-sm font-semibold text-gray-900">{city.name}</div>
                                <div className="text-xs text-gray-500 mt-1">ایجاد: {city.created_at || '-'}</div>
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700">{city.name_en || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{city.code || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{city.province || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{city.country || '-'}</td>
                            <td className="px-4 py-3">{renderStatusBadge(city.is_active)}</td>
                            <td className="px-4 py-3">
                                <div className="text-xs text-gray-600">
                                    مبدا: <span className="font-semibold text-gray-800">{city.origin_routes_count}</span>
                                </div>
                                <div className="text-xs text-gray-600 mt-1">
                                    مقصد: <span className="font-semibold text-gray-800">{city.destination_routes_count}</span>
                                </div>
                            </td>
                            <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => startEditCity(city)}
                                        className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 border border-blue-200 rounded-lg transition"
                                    >
                                        <FaEdit className="w-3.5 h-3.5" />
                                        ویرایش
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteCity(city)}
                                        className="inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-600 hover:text-red-800 bg-red-50 border border-red-200 rounded-lg transition"
                                    >
                                        <FaTrash className="w-3.5 h-3.5" />
                                        حذف
                                    </button>
                                </div>
                            </td>
                        </tr>
                    ))
                )}
            </tbody>
        </table>

        <ModernPagination
            meta={cities.meta}
            links={cities.links}
            className="rounded-b-2xl"
        />
    </div>
</div>

<ReusableModal
    isOpen={showCreateModal}
    onClose={closeCreateModal}
    title="افزودن شهر جدید"
    size="md"
>
    <div className="space-y-4" dir="rtl">
        <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">نام شهر (فارسی)</label>
                    <input
                        type="text"
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={createForm.data.name}
                        placeholder="نام شهر به زبان فارسی..."
                        onChange={(e) => createForm.setData('name', e.target.value)}
                        required
                    />
                    <InputError message={createForm.errors.name} className="mt-1" />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">نام انگلیسی شهر</label>
                    <input
                        type="text"
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={createForm.data.name_en}
                        onChange={(e) => createForm.setData('name_en', e.target.value)}
                        placeholder="نام شهر به زبان انگلیسی..."
                    />
                    <InputError message={createForm.errors.name_en} className="mt-1" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">کد شهر (PNR)</label>
                    <input
                        type="text"
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                        value={createForm.data.code}
                        onChange={(e) => createForm.setData('code', e.target.value.toUpperCase().slice(0, 3))}
                        placeholder="مثال: KBL"
                        maxLength={3}
                        required
                    />
                    <p className="text-xs text-gray-500 mt-1">کد باید سه حرف لاتین باشد (مانند KBL برای کابل).</p>
                    <InputError message={createForm.errors.code} className="mt-1" />
                </div>
                <div></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">ولایت</label>
                    <select
                        value={createForm.data.province_id}
                        onChange={(e) => createForm.setData('province_id', e.target.value)}
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                    >
                        <option value="">انتخاب ولایت</option>
                        {provinces.map((province) => (
                            <option key={province.id} value={province.id}>
                                {province.name}
                            </option>
                        ))}
                    </select>
                    <InputError message={createForm.errors.province_id} className="mt-1" />
                </div>
                <div dir="ltr" className="flex items-center gap-2 mt-6 md:mt-0">
                    <label className="text-xs font-semibold text-gray-600">وضعیت فعال:</label>
                    <label className="inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            className="hidden"
                            checked={createForm.data.is_active}
                            onChange={(e) => createForm.setData('is_active', e.target.checked)}
                        />
                        <span className={`w-12 h-6 flex items-center rounded-full p-0.5 transition-colors duration-200 ${createForm.data.is_active ? 'bg-green-500' : 'bg-gray-300'}`}>
                            <span className={`bg-white w-5 h-5 rounded-full shadow transition-transform duration-200 ${createForm.data.is_active ? 'translate-x-6' : 'translate-x-0'}`} />
                        </span>
                    </label>
                </div>
            </div>

            <div className="flex items-center justify-end gap-3">
                <button
                    type="button"
                    onClick={closeCreateModal}
                    className="px-4 py-2 text-sm font-semibold text-gray-600 hover:text-gray-800 transition"
                >
                    لغو
                </button>
                <button
                    type="submit"
                    disabled={createForm.processing || !isCreateFormValid()}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg shadow transition disabled:opacity-60 disabled:cursor-not-allowed ${
                        createForm.processing || !isCreateFormValid()
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                >
                    <FaPlus className="w-4 h-4" />
                    ثبت شهر
                </button>
            </div>
        </form>
    </div>
</ReusableModal>

<ReusableModal
    isOpen={showEditModal && !!editingCity}
    onClose={cancelEdit}
    title={editingCity ? `ویرایش شهر: ${editingCity.name}` : 'ویرایش شهر'}
    size="md"
>
    <div className="space-y-4" dir="rtl">
        <p className="text-sm text-gray-500 leading-6">
            اطلاعات شهر را ویرایش کنید. در صورت تغییر نام انگلیسی، کد PNR به صورت خودکار به‌روزرسانی می‌شود.
        </p>
        <form onSubmit={handleUpdateSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">نام شهر (فارسی)</label>
                    <input
                        type="text"
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={editForm.data.name}
                        onChange={(e) => editForm.setData('name', e.target.value)}
                        required
                    />
                    <InputError message={editForm.errors.name} className="mt-1" />
                </div>
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">نام انگلیسی</label>
                    <input
                        type="text"
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={editForm.data.name_en}
                        onChange={(e) => editForm.setData('name_en', e.target.value)}
                    />
                    <InputError message={editForm.errors.name_en} className="mt-1" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">کد شهر (PNR)</label>
                    <input
                        type="text"
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 uppercase"
                        value={editForm.data.code}
                        onChange={(e) => editForm.setData('code', e.target.value.toUpperCase().slice(0, 3))}
                        placeholder="مثال: KBL"
                        maxLength={3}
                        required
                    />
                    <p className="text-xs text-gray-500 mt-1">کد باید سه حرف لاتین باشد (مانند HER برای هرات).</p>
                    <InputError message={editForm.errors.code} className="mt-1" />
                </div>
                <div></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">ولایت</label>
                    <select
                        value={editForm.data.province_id}
                        onChange={(e) => editForm.setData('province_id', e.target.value)}
                        className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        required
                    >
                        <option value="">انتخاب ولایت</option>
                        {provinces.map((province) => (
                            <option key={province.id} value={province.id}>
                                {province.name}
                            </option>
                        ))}
                    </select>
                    <InputError message={editForm.errors.province_id} className="mt-1" />
                </div>
                <div dir="ltr" className="flex items-center gap-2 mt-6 md:mt-0">
                    <label className="text-xs font-semibold text-gray-600">وضعیت فعال:</label>
                    <label className="inline-flex items-center cursor-pointer">
                        <input
                            type="checkbox"
                            className="hidden"
                            checked={editForm.data.is_active}
                            onChange={(e) => editForm.setData('is_active', e.target.checked)}
                        />
                        <span className={`w-12 h-6 flex items-center rounded-full p-0.5 transition-colors duration-200 ${editForm.data.is_active ? 'bg-green-500' : 'bg-gray-300'}`}>
                            <span className={`bg-white w-5 h-5 rounded-full shadow transition-transform duration-200 ${editForm.data.is_active ? 'translate-x-6' : 'translate-x-0'}`} />
                        </span>
                    </label>
                </div>
            </div>

            <div className="flex items-center justify-end gap-3">
                <button
                    type="button"
                    onClick={cancelEdit}
                    className="px-4 py-2 text-sm font-semibold text-gray-600 hover:text-gray-800 transition"
                >
                    لغو
                </button>
                <button
                    type="submit"
                    disabled={editForm.processing || !isEditFormValid()}
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg shadow transition disabled:opacity-60 disabled:cursor-not-allowed ${
                        editForm.processing || !isEditFormValid()
                            ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                            : 'bg-green-600 text-white hover:bg-green-700'
                    }`}
                >
                    ثبت تغییرات
                </button>
            </div>
        </form>
    </div>
</ReusableModal>

<AlertContainer alerts={alerts} hideAlert={hideAlert} />
</div>
        </AdminLayout>
    );
}


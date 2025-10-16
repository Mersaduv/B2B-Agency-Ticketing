import { Link, useForm } from '@inertiajs/react';
import { useState } from 'react';
import MainLayout from '@/Layouts/MainLayout';

export default function Welcome({ auth }) {
    const { data, setData, get, processing } = useForm({
        origin: '',
        destination: '',
        date: '',
    });

    const handleSearch = (e) => {
        e.preventDefault();
        if (data.origin && data.destination && data.date) {
            const slug = `${data.origin.toLowerCase()}-${data.destination.toLowerCase()}`;
            get(`/bus/${slug}?date=${data.date}`);
        }
    };

    return (
        <MainLayout title="Agency Ticketing">
            {/* Hero Section */}
            <div className="flex-1">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                        <div className="text-center mb-12">
                            <h1 className="text-4xl font-bold text-gray-900 mb-4">
                                جستجوی بلیط اتوبوس
                            </h1>
                            <p className="text-lg text-gray-600 mb-8">
                                بهترین قیمت‌ها و راحت‌ترین سفرها را با ما تجربه کنید
                            </p>
                        </div>

                        {/* Search Form */}
                        <div className="max-w-4xl mx-auto">
                            <div className="bg-white rounded-lg shadow-lg p-8">
                                <form onSubmit={handleSearch} className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                مبداء
                                            </label>
                                            <input
                                                type="text"
                                                value={data.origin}
                                                onChange={(e) => setData('origin', e.target.value)}
                                                placeholder="شهر مبداء را وارد کنید"
                                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                مقصد
                                            </label>
                                            <input
                                                type="text"
                                                value={data.destination}
                                                onChange={(e) => setData('destination', e.target.value)}
                                                placeholder="شهر مقصد را وارد کنید"
                                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                                                required
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                تاریخ سفر
                                            </label>
                                            <input
                                                type="date"
                                                value={data.date}
                                                onChange={(e) => setData('date', e.target.value)}
                                                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="text-center">
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="bg-sky-600 text-white px-8 py-3 rounded-lg font-medium hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                        >
                                            {processing ? 'جستجو...' : 'جستجوی بلیط'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>

                        {/* Features */}
                        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
                            <div className="text-center">
                                <div className="bg-sky-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <span className="text-2xl"></span>
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                    اتوبوس‌های متنوع
                                </h3>
                                <p className="text-gray-600">
                                    انتخاب از بین بهترین شرکت‌های حمل و نقل
                                </p>
                            </div>
                            <div className="text-center">
                                <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <span className="text-2xl">💰</span>
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                    قیمت‌های مناسب
                                </h3>
                                <p className="text-gray-600">
                                    بهترین قیمت‌ها و تخفیف‌های ویژه
                                </p>
                            </div>
                            <div className="text-center">
                                <div className="bg-sky-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <span className="text-2xl">🛡️</span>
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                    امن و مطمئن
                                </h3>
                                <p className="text-gray-600">
                                    رزرو امن و قابل اعتماد
                                </p>
                            </div>
                        </div>
                    </div>
            </div>
        </MainLayout>
    );
}

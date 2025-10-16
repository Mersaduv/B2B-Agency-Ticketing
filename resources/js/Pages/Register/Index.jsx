import { Link } from "@inertiajs/react";
import MainLayout from "@/Layouts/MainLayout";
import {
    FaBuilding,
    FaTruck,
    FaShieldAlt,
    FaUsers,
    FaArrowLeft,
} from "react-icons/fa";
import { FaArrowLeftLong } from "react-icons/fa6";

export default function RegisterIndex() {
    return (
        <MainLayout title="انتخاب نوع ثبت نام">
            {/* Main Content */}
            <div className="flex-1 flex items-center justify-center py-12">
                <div className="max-w-2xl w-full mx-auto p-4 bg-white rounded-2xl">
                    {/* Header Section */}
                    {/* <div className="text-center mb-12">
                        <div className="w-20 h-20 flex items-center justify-center mx-auto mb-6">
                            <FaShieldAlt className="w-12 h-12 text-sky-500" />
                        </div>
                        <h1 className="text-4xl font-bold text-gray-900 mb-4">
                            انتخاب نوع ثبت نام
                        </h1>
                        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
                            نوع حساب کاربری خود را انتخاب کنید تا فرآیند ثبت نام را شروع کنیم
                        </p>
                    </div> */}

                    {/* Registration Options - Vertical Cards */}
                    <div className="flex flex-col gap-6">
                        {/* Agency Registration Card */}
                        <Link href="/agency/register">
                            <div className="bg-white rounded-2xl transition-all duration-300 border-2 border-gray-200 hover:border-sky-300 group">
                                <div className="p-8">
                                    <div className="flex items-center space-x-6 space-x-reverse">
                                        {/* Content - Right Side */}
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                                                    ثبت نام آژانس
                                                </h3>
                                                <FaArrowLeftLong className="text-4xl" />
                                            </div>
                                            <p className="text-gray-600 text-lg mb-6 mt-2">
                                                برای نمایندگی های تیکت فروشی
                                            </p>

                                            {/* Action Button */}
                                            {/* <Link
                                                href="/agency/register"
                                                className="inline-block bg-gradient-to-r from-sky-500 to-sky-600 text-white px-6 py-3 rounded-xl font-semibold text-lg hover:from-sky-600 hover:to-sky-700 transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-105"
                                            >
                                                شروع ثبت نام آژانس
                                            </Link> */}
                                        </div>
                                        {/* Icon - Left Side */}
                                        <div className="w-[200px] h-[200px] border-2 border-sky-500 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                                            <FaBuilding className="w-12 h-12 text-sky-500" />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Link>
                        {/* Transport Company Registration Card */}
                        <Link href="/transport/register">
                            <div className="bg-white rounded-2xl transition-all duration-300 border-2 border-gray-200 hover:border-sky-300 group">
                                <div className="p-8">
                                    <div className="flex items-center space-x-6 space-x-reverse">
                                        {/* Content - Right Side */}
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2">
                                                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                                                    ثبت نام شرکت ترانسپورتی{" "}
                                                </h3>
                                                <FaArrowLeftLong className="text-4xl" />
                                            </div>
                                            <p className="text-gray-600 text-lg mb-6 mt-2">
                                                برای شرکت‌های حمل و نقل و مدیریت برنامه ریزی ملی بس ها
                                            </p>

                                            {/* Action Button */}
                                            {/* <Link
                                            href="/transport/register"
                                            className="inline-block bg-gradient-to-r from-green-500 to-green-600 text-white px-6 py-3 rounded-xl font-semibold text-lg hover:from-green-600 hover:to-green-700 transition-all duration-200 shadow-lg hover:shadow-xl hover:scale-105"
                                        >
                                             شروع ثبت نام ترانسپورت ←
                                        </Link> */}
                                        </div>
                                        {/* Icon - Left Side */}
                                        <div className=" border-2 border-sky-500 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                                            <img
                                                src="/images/bus-logo.png"
                                                className="w-[200px]"
                                                alt=""
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Link>
                    </div>
                </div>
            </div>
        </MainLayout>
    );
}

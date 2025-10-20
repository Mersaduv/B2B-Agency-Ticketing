import React, { useState } from "react";
import { Head, Link, useForm } from "@inertiajs/react";
import {
    FaArrowLeft,
    FaPlus,
    FaExclamationTriangle,
    FaCheckCircle,
    FaCreditCard,
    FaInfoCircle,
    FaShieldAlt,
    FaClock,
    FaCoins,
    FaFileAlt,
    FaUser,
    FaBuilding,
    FaArrowRight,
} from "react-icons/fa";
import { Card, CardContent, CardHeader, CardTitle } from "@/Components/ui/card";
import { Button } from "@/Components/ui/button";
import { Input } from "@/Components/ui/input";
import { Label } from "@/Components/ui/label";
import { Textarea } from "@/Components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/Components/ui/select";
import { Alert, AlertDescription } from "@/Components/ui/alert";
import { Badge } from "@/Components/ui/badge";
import AgencyLayout from "@/Layouts/AgencyLayout";
import BackButton from "@/Components/BackButton";

export default function CreateTopupRequest({ agency }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        amount: "",
        priority: "normal",
        notes: "",
        payment_method: "cash",
        bank_name: "",
        account_number: "",
        reference_number: "",
    });

    const [step, setStep] = useState(1);
    const [showPreview, setShowPreview] = useState(false);

    const formatAmount = (amount) => {
        return new Intl.NumberFormat("fa-IR").format(amount || 0) + " AFN";
    };

    const formatAmountWithUnits = (amount) => {
        if (!amount || amount == 0) return "";

        const num = parseInt(amount);

        if (num >= 1000000000) {
            const billions = num / 1000000000;
            return `${new Intl.NumberFormat("fa-IR").format(billions.toFixed(billions % 1 === 0 ? 0 : 1))} میلیارد افغانی`;
        } else if (num >= 1000000) {
            const millions = num / 1000000;
            return `${new Intl.NumberFormat("fa-IR").format(millions.toFixed(millions % 1 === 0 ? 0 : 1))} میلیون افغانی`;
        } else if (num >= 1000) {
            const thousands = num / 1000;
            return `${new Intl.NumberFormat("fa-IR").format(thousands.toFixed(thousands % 1 === 0 ? 0 : 1))} هزار افغانی`;
        } else {
            return `${new Intl.NumberFormat("fa-IR").format(num)} افغانی`;
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (step === 1) {
            setStep(2);
        } else {
            post("/agency/wallet/topup-requests", {
                onSuccess: () => {
                    reset();
                    setStep(1);
                },
            });
        }
    };

    const getPriorityInfo = (priority) => {
        const priorityConfig = {
            low: {
                label: "کم",
                color: "text-gray-600",
                description: "پردازش در 2-3 روز کاری",
                icon: FaClock,
            },
            normal: {
                label: "عادی",
                color: "text-blue-600",
                description: "پردازش در 1-2 روز کاری",
                icon: FaCheckCircle,
            },
            high: {
                label: "بالا",
                color: "text-orange-600",
                description: "پردازش در همان روز",
                icon: FaExclamationTriangle,
            },
            urgent: {
                label: "فوری",
                color: "text-red-600",
                description: "پردازش فوری (هزینه اضافی)",
                icon: FaExclamationTriangle,
            },
        };
        return priorityConfig[priority] || priorityConfig["normal"];
    };

    const getPaymentMethodInfo = (method) => {
        const methodConfig = {
            bank_transfer: {
                label: "انتقال بانکی",
                description: "انتقال مستقیم به حساب بانکی",
                icon: FaBuilding,
            },
            cash: {
                label: "نقدی",
                description: "پرداخت نقدی در دفتر",
                icon: FaCoins,
            },
            check: {
                label: "چک",
                description: "پرداخت با چک بانکی",
                icon: FaFileAlt,
            },
        };
        return methodConfig[method] || methodConfig["bank_transfer"];
    };

    return (
        <AgencyLayout>
            <Head title="درخواست کریدیت جدید" />

            <div className="min-h-screen">
                <div className="container mx-auto px-4 py-8">
                    {/* Header */}
                    <div className="mb-8">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center">
                        <div className="p-3 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl shadow-lg">
                            <FaPlus className="w-8 h-8 text-white" />
                        </div>
                        <div className="mr-4">
                            <h1 className="text-3xl font-bold text-gray-900">
                                درخواست کریدیت جدید
                            </h1>
                            <p className="text-gray-600 mt-1">
                                ایجاد درخواست کریدیت کیف پول آژانس
                            </p>
                        </div>
                    </div>

                    <BackButton
                        href="/agency/wallet"
                        label="بازگشت به صفحه کیف پول"
                    />
                </div>

                {/* Progress Steps (بدون متن) */}
                <div className="flex items-center justify-center mb-8 w-full max-w-xl mx-auto">
                    {/* Step 1 */}
                    <div className="flex items-center flex-shrink-0">
                        <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                step >= 1
                                    ? "bg-green-600 text-white"
                                    : "bg-gray-200 text-gray-600"
                            }`}
                        >
                            {step > 1 ? (
                                <FaCheckCircle className="w-4 h-4" />
                            ) : (
                                "1"
                            )}
                        </div>
                    </div>

                    {/* Line between steps (چسبیده به دایره‌ها) */}
                    <div
                        className={`h-[2px] flex-1 ${
                            step >= 2 ? "bg-green-600" : "bg-gray-200"
                        }`}
                    ></div>

                    {/* Step 2 */}
                    <div className="flex items-center flex-shrink-0">
                        <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                step >= 2
                                    ? "bg-green-600 text-white"
                                    : "bg-gray-200 text-gray-600"
                            }`}
                        >
                            2
                        </div>
                    </div>
                </div>
            </div>

                    <div className="max-w-4xl mx-auto">
                        <form onSubmit={handleSubmit} className="space-y-1">
                            {step === 1 && (
                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                    {/* Main Form */}
                                    <div className="lg:col-span-2 space-y-6">
                                        <Card>
                                            <CardHeader>
                                                <CardTitle className="flex items-center space-x-2 space-x-reverse">
                                                    <FaCreditCard className="w-5 h-5 text-blue-600" />
                                                    <span>
                                                        اطلاعات درخواست کریدیت
                                                    </span>
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent className="space-y-6">
                                                {/* Amount */}
                                                <div className="space-y-2">
                                                    <Label
                                                        htmlFor="amount"
                                                        className="text-base font-medium"
                                                    >
                                                        مبلغ درخواستی (AFN) *
                                                    </Label>
                                                    <Input
                                                        id="amount"
                                                        type="number"
                                                        value={data.amount}
                                                        onChange={(e) =>
                                                            setData(
                                                                "amount",
                                                                e.target.value
                                                            )
                                                        }
                                                        placeholder="مبلغ مورد نظر را وارد کنید"
                                                        className="text-lg"
                                                        min="1"
                                                        required
                                                    />
                                                    {errors.amount && (
                                                        <p className="text-sm text-red-600">
                                                            {errors.amount}
                                                        </p>
                                                    )}
                                                    {data.amount && (
                                                        <div className="mt-1">
                                                            <p className="text-sm font-medium text-green-600">
                                                                {formatAmountWithUnits(data.amount)}
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>

                                                {/* Priority */}
                                                <div className="space-y-2">
                                                    <Label
                                                        htmlFor="priority"
                                                        className="text-base font-medium"
                                                    >
                                                        اولویت درخواست *
                                                    </Label>
                                                    <Select
                                                        value={data.priority}
                                                        onValueChange={(
                                                            value
                                                        ) =>
                                                            setData(
                                                                "priority",
                                                                value
                                                            )
                                                        }
                                                    >
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="اولویت را انتخاب کنید" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="low">
                                                                کم - پردازش در
                                                                2-3 روز کاری
                                                            </SelectItem>
                                                            <SelectItem value="normal">
                                                                عادی - پردازش در
                                                                1-2 روز کاری
                                                            </SelectItem>
                                                            <SelectItem value="high">
                                                                بالا - پردازش در
                                                                همان روز
                                                            </SelectItem>
                                                            <SelectItem value="urgent">
                                                                فوری - پردازش
                                                                فوری (هزینه
                                                                اضافی)
                                                            </SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    {errors.priority && (
                                                        <p className="text-sm text-red-600">
                                                            {errors.priority}
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Payment Method */}
                                                <div className="space-y-2">
                                                    <Label
                                                        htmlFor="payment_method"
                                                        className="text-base font-medium"
                                                    >
                                                        روش پرداخت *
                                                    </Label>
                                                    <Select
                                                        value={
                                                            data.payment_method
                                                        }
                                                        onValueChange={(
                                                            value
                                                        ) =>
                                                            setData(
                                                                "payment_method",
                                                                value
                                                            )
                                                        }
                                                    >
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="روش پرداخت را انتخاب کنید" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="cash">
                                                                نقدی
                                                            </SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                    {errors.payment_method && (
                                                        <p className="text-sm text-red-600">
                                                            {
                                                                errors.payment_method
                                                            }
                                                        </p>
                                                    )}
                                                </div>

                                                {/* Bank Details (if bank transfer) */}
                                                {data.payment_method ===
                                                    "bank_transfer" && (
                                                        <div className="space-y-4 p-4 bg-blue-50 rounded-lg">
                                                            <h4 className="font-medium text-blue-900">
                                                                اطلاعات بانکی
                                                            </h4>
                                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="bank_name">
                                                                        نام بانک *
                                                                    </Label>
                                                                    <Input
                                                                        id="bank_name"
                                                                        value={
                                                                            data.bank_name
                                                                        }
                                                                        onChange={(
                                                                            e
                                                                        ) =>
                                                                            setData(
                                                                                "bank_name",
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            )
                                                                        }
                                                                        placeholder="نام بانک"
                                                                        required
                                                                    />
                                                                </div>
                                                                <div className="space-y-2">
                                                                    <Label htmlFor="account_number">
                                                                        شماره حساب *
                                                                    </Label>
                                                                    <Input
                                                                        id="account_number"
                                                                        value={
                                                                            data.account_number
                                                                        }
                                                                        onChange={(
                                                                            e
                                                                        ) =>
                                                                            setData(
                                                                                "account_number",
                                                                                e
                                                                                    .target
                                                                                    .value
                                                                            )
                                                                        }
                                                                        placeholder="شماره حساب"
                                                                        required
                                                                    />
                                                                </div>
                                                            </div>
                                                            <div className="space-y-2">
                                                                <Label htmlFor="reference_number">
                                                                    شماره مرجع
                                                                    انتقال
                                                                </Label>
                                                                <Input
                                                                    id="reference_number"
                                                                    value={
                                                                        data.reference_number
                                                                    }
                                                                    onChange={(e) =>
                                                                        setData(
                                                                            "reference_number",
                                                                            e.target
                                                                                .value
                                                                        )
                                                                    }
                                                                    placeholder="شماره مرجع (اختیاری)"
                                                                />
                                                            </div>
                                                        </div>
                                                    )}

                                                {/* Notes */}
                                                <div className="space-y-2">
                                                    <Label
                                                        htmlFor="notes"
                                                        className="text-base font-medium"
                                                    >
                                                        یادداشت (اختیاری)
                                                    </Label>
                                                    <Textarea
                                                        id="notes"
                                                        value={data.notes}
                                                        onChange={(e) =>
                                                            setData(
                                                                "notes",
                                                                e.target.value
                                                            )
                                                        }
                                                        placeholder="توضیحات اضافی در مورد درخواست..."
                                                        rows={4}
                                                    />
                                                    {errors.notes && (
                                                        <p className="text-sm text-red-600">
                                                            {errors.notes}
                                                        </p>
                                                    )}
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </div>

                                    {/* Sidebar */}
                                    <div className="space-y-6">
                                        {/* Agency Info */}
                                        <Card>
                                            <CardHeader>
                                                <CardTitle className="flex items-center space-x-2 space-x-reverse">
                                                    <FaUser className="w-5 h-5 text-green-600" />
                                                    <span>اطلاعات آژانس</span>
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent className="space-y-3">
                                                <div className="flex justify-between">
                                                    <span className="text-gray-600">
                                                        نام آژانس:
                                                    </span>
                                                    <span className="font-medium">
                                                        {agency?.name}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-gray-600">
                                                        وضعیت:
                                                    </span>
                                                    <Badge
                                                        variant={
                                                            agency?.status ===
                                                                "approved"
                                                                ? "success"
                                                                : "warning"
                                                        }
                                                    >
                                                        {agency?.status ===
                                                            "approved"
                                                            ? "فعال"
                                                            : agency?.status}
                                                    </Badge>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-gray-600">
                                                        احراز هویت:
                                                    </span>
                                                    <Badge
                                                        variant={
                                                            agency?.kyc_status ===
                                                                "approved"
                                                                ? "success"
                                                                : "warning"
                                                        }
                                                    >
                                                        {agency?.kyc_status ===
                                                            "approved"
                                                            ? "تایید شده"
                                                            : agency?.kyc_status}
                                                    </Badge>
                                                </div>
                                            </CardContent>
                                        </Card>

                                    </div>
                                </div>
                            )}

                            {step === 2 && (
                                <div className="max-w-2xl mx-auto">
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="flex items-center space-x-2 space-x-reverse">
                                                <FaCheckCircle className="w-5 h-5 text-green-600" />
                                                <span>
                                                    تایید و ارسال درخواست
                                                </span>
                                            </CardTitle>
                                        </CardHeader>
                                        <CardContent className="space-y-6">
                                            <div className="bg-green-50 p-6 rounded-lg">
                                                <h3 className="text-lg font-semibold text-green-800 mb-4">
                                                    خلاصه درخواست شما
                                                </h3>
                                                <div className="space-y-3">
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-600">
                                                            مبلغ درخواستی:
                                                        </span>
                                                        <span className="font-bold text-green-600 text-xl">
                                                            {formatAmount(
                                                                data.amount
                                                            )}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-600">
                                                            اولویت:
                                                        </span>
                                                        <Badge
                                                            variant="outline"
                                                            className={
                                                                getPriorityInfo(
                                                                    data.priority
                                                                ).color
                                                            }
                                                        >
                                                            {
                                                                getPriorityInfo(
                                                                    data.priority
                                                                ).label
                                                            }
                                                        </Badge>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span className="text-gray-600">
                                                            روش پرداخت:
                                                        </span>
                                                        <span>
                                                            {
                                                                getPaymentMethodInfo(
                                                                    data.payment_method
                                                                ).label
                                                            }
                                                        </span>
                                                    </div>
                                                    {data.notes && (
                                                        <div>
                                                            <span className="text-gray-600 block mb-2">
                                                                یادداشت:
                                                            </span>
                                                            <p className="text-gray-800 bg-white p-3 rounded border">
                                                                {data.notes}
                                                            </p>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            {/* Navigation Buttons */}
                                            <div className="flex items-center justify-between pt-4">
                                                <button
                                                    type="button"
                                                    onClick={() => setStep(1)}
                                                    className="px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse bg-gray-200 text-gray-700 hover:bg-gray-300 hover:scale-105"
                                                >
                                                    <FaArrowRight className="w-4 h-4 ml-2" />
                                                    <span>بازگشت</span>
                                                </button>
                                                <button
                                                    type="submit"
                                                    disabled={processing}
                                                    className={`px-10 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse ${
                                                        processing
                                                            ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                            : 'bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700 hover:scale-105 shadow-lg'
                                                    }`}
                                                >
                                                    {processing ? (
                                                        <>
                                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                            <span>در حال ارسال...</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <span>ارسال درخواست</span>
                                                            <span className="text-xl">✓</span>
                                                        </>
                                                    )}
                                                </button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </div>
                            )}

                            {step === 1 && (
                                <div className="flex justify-end">
                                    <button
                                        type="submit"
                                        disabled={!data.amount || processing}
                                        className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse ${
                                            (!data.amount || processing)
                                                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                                : 'bg-gradient-to-r from-sky-500 to-sky-600 text-white hover:from-sky-600 hover:to-sky-700 hover:scale-105 shadow-lg'
                                        }`}
                                    >
                                        {processing ? (
                                            <>
                                                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                <span>در حال پردازش...</span>
                                            </>
                                        ) : (
                                            <>
                                                <span>ادامه</span>
                                                <span className="text-xl">←</span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            )}
                        </form>
                    </div>
                </div>
            </div>
        </AgencyLayout>
    );
}

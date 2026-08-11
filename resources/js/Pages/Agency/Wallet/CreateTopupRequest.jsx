import React, { useState } from "react";
import { Head, Link, useForm } from "@inertiajs/react";
import axios from "axios";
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
import { useAlert, AlertContainer } from "@/Components/Alert";
import { Badge } from "@/Components/ui/badge";
import AgencyLayout from '@/Layouts/AgencyLayout';
import BackButton from '@/Components/BackButton';
import { formatAmount, formatAmountWithUnits } from '@/Utils/formatters';

export default function CreateTopupRequest({ agency }) {
	const { data, setData, post, processing, errors, reset } = useForm({
        amount: "",
        priority: "normal",
        notes: "",
        payment_method: "cash",
        bank_name: "",
        account_number: "",
		reference_number: "",
		voucher_image_url: "",
    });

    const [step, setStep] = useState(1);
	const [previewSrc, setPreviewSrc] = useState(null);
	const [selectedFiles, setSelectedFiles] = useState({});
	const [uploadedImages, setUploadedImages] = useState({});

    // Alert system
    const { alerts, showErrorModal, showSuccessModal, hideAlert } = useAlert();

    // formatAmount and formatAmountWithUnits are now imported from Utils/formatters
	// Image upload helpers (aligned with KYC upload UX)
	const compressImage = (file, maxSizeMB = 2) => {
		return new Promise((resolve) => {
			const canvas = document.createElement("canvas");
			const ctx = canvas.getContext("2d");
			const img = new Image();

			img.onload = () => {
				const maxWidth = 1920;
				const maxHeight = 1080;
				let { width, height } = img;

				if (width > maxWidth || height > maxHeight) {
					const ratio = Math.min(maxWidth / width, maxHeight / height);
					width *= ratio;
					height *= ratio;
				}

				canvas.width = width;
				canvas.height = height;
				ctx.drawImage(img, 0, 0, width, height);

				let quality = 0.9;
				const compress = () => {
					canvas.toBlob(
						(blob) => {
							const sizeMB = blob.size / (1024 * 1024);
							if (sizeMB <= maxSizeMB || quality <= 0.1) {
								resolve(blob);
							} else {
								quality -= 0.1;
								compress();
							}
						},
						"image/jpeg",
						quality
					);
				};
				compress();
			};

			img.src = URL.createObjectURL(file);
		});
	};

	const uploadImage = async (file, type) => {
		let fileToUpload = file;
		// Compress if > 2MB similar to KYC
		if (file.size > 2 * 1024 * 1024) {
			fileToUpload = await compressImage(file, 2);
		}
		const formData = new FormData();
		formData.append("image", fileToUpload);
		formData.append("type", type);
		const response = await axios.post("/api/upload-image", formData, {
			headers: { "Content-Type": "multipart/form-data" },
		});
		if (response.data?.success && response.data?.url) {
			return response.data.url;
		}
		throw new Error(response.data?.message || "خطا در آپلود تصویر");
	};

	const handleFileChange = async (field, file) => {
		if (!file) {
			setData("voucher_image_url", "");
			setSelectedFiles((prev) => ({ ...prev, [field]: null }));
			setUploadedImages((prev) => ({ ...prev, [field]: null }));
			return;
		}
		// Allow all common image types similar to KYC (accept via input attribute)
		try {
			setSelectedFiles((prev) => ({ ...prev, [field]: "در حال آپلود..." }));
			const imageUrl = await uploadImage(file, field);
			setData("voucher_image_url", imageUrl);
			setSelectedFiles((prev) => ({ ...prev, [field]: file.name }));
			const reader = new FileReader();
			reader.onload = (e) => {
				setUploadedImages((prev) => ({ ...prev, [field]: e.target.result }));
			};
			reader.readAsDataURL(file);
		} catch (error) {
			alert("خطا در آپلود تصویر: " + error.message);
			setSelectedFiles((prev) => ({ ...prev, [field]: null }));
		}
	};

	const ImageUploadField = ({ field, label, required = false }) => {
		const hasImage = uploadedImages[field] || selectedFiles[field];
		const isLoading = selectedFiles[field] === "در حال آپلود...";
		const [isDeleting, setIsDeleting] = useState(false);
		const handleRemove = async () => {
			setIsDeleting(true);
			try {
				const currentUrl = data.voucher_image_url;
				if (currentUrl) {
					const urlParts = currentUrl.split("/storage/");
					const filePath = urlParts.length > 1 ? urlParts[1] : null;
					if (filePath) {
						await fetch("/api/delete-image", {
							method: "DELETE",
							headers: {
								"Content-Type": "application/json",
								Accept: "application/json",
							},
							body: JSON.stringify({ path: filePath }),
						});
					}
				}
			} catch (e) {
			} finally {
				// Clear local state
				setData("voucher_image_url", "");
				setSelectedFiles((prev) => ({ ...prev, [field]: null }));
				setUploadedImages((prev) => ({ ...prev, [field]: null }));
				setIsDeleting(false);
			}
		};
		const handlePreview = () => {
			const src = uploadedImages[field] || data.voucher_image_url;
			if (src) setPreviewSrc(src);
		};
		const handleDragOver = (e) => {
			e.preventDefault();
			e.currentTarget.classList.add("border-blue-400", "bg-blue-50");
		};
		const handleDragLeave = (e) => {
			e.preventDefault();
			e.currentTarget.classList.remove("border-blue-400", "bg-blue-50");
		};
		const handleDrop = (e) => {
			e.preventDefault();
			e.currentTarget.classList.remove("border-blue-400", "bg-blue-50");
			const files = e.dataTransfer.files;
			if (files.length > 0 && files[0].type.startsWith("image/")) {
				handleFileChange(field, files[0]);
			}
		};
		return (
			<div>
				<label className="block text-sm font-medium text-gray-700 mb-2">
					{label} {required && "*"}
				</label>
				<div
					className={`mt-1 flex justify-center px-6 pt-5 pb-6 border-2 ${
						hasImage ? "border-green-300 bg-green-50" : "border-gray-300"
					} border-dashed rounded-md ${hasImage ? "" : "cursor-pointer"} relative`}
					onClick={() => {
						if (!hasImage) document.getElementById(field).click();
					}}
					onDragOver={handleDragOver}
					onDragLeave={handleDragLeave}
					onDrop={handleDrop}
					{...(hasImage
						? {}
						: {
								role: "button",
								tabIndex: 0,
								onKeyDown: (e) => {
									if (e.key === "Enter" || e.key === " ") {
										e.preventDefault();
										document.getElementById(field).click();
									}
								},
						  })}
				>
					<div className="space-y-2 text-center w-full">
						{hasImage && !isLoading && uploadedImages[field] ? (
							<img
								src={uploadedImages[field]}
								alt={label}
								className="mx-auto h-32 w-auto object-contain rounded-md cursor-pointer hover:opacity-80 transition-opacity"
								onClick={handlePreview}
							/>
						) : isLoading ? (
							<div className="flex items-center justify-center h-32">
								<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
							</div>
						) : (
							<p className="text-sm text-gray-600">
								Drag and drop or click to upload image
							</p>
						)}
						{hasImage && (
							<button
								type="button"
								onClick={handleRemove}
								disabled={isDeleting}
								className={`absolute -top-6 -left-4 w-8 h-8 flex items-center justify-center rounded-full border shadow ${
									isDeleting
										? "bg-gray-100 text-gray-400 cursor-not-allowed"
										: "bg-white text-red-600 hover:bg-red-50"
								}`}
								title="حذف تصویر"
								aria-label="حذف تصویر"
							>
								❌
							</button>
						)}
						<input
							id={field}
							name={field}
							type="file"
							accept="image/*"
							className="sr-only"
							onChange={(e) => handleFileChange(field, e.target.files?.[0])}
						/>
						{errors.voucher_image_url && (
							<p className="text-sm text-red-600 mt-2">{errors.voucher_image_url}</p>
						)}
					</div>
				</div>
			</div>
		);
	};

    const handleSubmit = (e) => {
        e.preventDefault();
        if (step === 1) {
			// Require voucher image if payment method is bank transfer
			if (data.payment_method === "bank_transfer" && !data.voucher_image_url) {
				showErrorModal(
					'تصویر وچر الزامی است',
					'لطفاً تصویر/رسید بانکی را بارگذاری کنید.',
					{ duration: 5000 }
				);
				return;
			}
            setStep(2);
        } else {
            post("/agency/wallet/topup-requests", {
                onSuccess: () => {
                    showSuccessModal(
                        'درخواست ایجاد شد',
                        `درخواست کریدیت به مبلغ ${formatAmount(data.amount)} با موفقیت ثبت شد و در انتظار بررسی است.`,
                        { duration: 0 }
                    );
                    reset();
                    setStep(1);
                },
                onError: (errors) => {
                    console.error('Submit error:', errors);

                    // Build detailed error message
                    let errorMessages = [];

                    // Handle validation errors
                    if (errors.amount) {
                        errorMessages.push(`مبلغ: ${errors.amount}`);
                    }
                    if (errors.notes) {
                        errorMessages.push(`یادداشت: ${errors.notes}`);
                    }
                    if (errors.priority) {
                        errorMessages.push(`اولویت: ${errors.priority}`);
                    }
                    if (errors.payment_method) {
                        errorMessages.push(`روش پرداخت: ${errors.payment_method}`);
                    }
                    if (errors.agency) {
                        errorMessages.push(`آژانس: ${errors.agency}`);
                    }

                    // Handle general error message
                    if (errors.message) {
                        errorMessages.push(errors.message);
                    }

                    // If no specific errors, show generic message
                    if (errorMessages.length === 0) {
                        errorMessages.push('خطایی در ثبت درخواست رخ داد. لطفاً دوباره تلاش کنید.');
                    }

                    const finalErrorMessage = errorMessages.length === 1
                        ? errorMessages[0]
                        : errorMessages.map((msg, index) => `${index + 1}. ${msg}`).join('\n');

                    showErrorModal(
                        'خطا در ثبت درخواست',
                        finalErrorMessage,
                        { duration: 0 }
                    );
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
            urgent: {
                label: "فوری",
                color: "text-red-600",
                description: "پردازش فوری",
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
                                    className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 1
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
                                className={`h-[2px] flex-1 ${step >= 2 ? "bg-green-600" : "bg-gray-200"
                                    }`}
                            ></div>

                            {/* Step 2 */}
                            <div className="flex items-center flex-shrink-0">
                                <div
                                    className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= 2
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
                                                    <Label htmlFor="priority" className="text-base font-medium">
                                                        اولویت درخواست *
                                                    </Label>
                                                    <select
                                                        id="priority"
                                                        value={data.priority}
                                                        onChange={(e) => setData("priority", e.target.value)}
                                                        className="w-full rounded-md border border-slate-300 px-3 py-2 text-base"
                                                        required
                                                    >
                                                        <option value="low">کم</option>
                                                        <option value="normal">عادی</option>
                                                        <option value="urgent">فوری</option>
                                                    </select>
                                                    {errors.priority && <p className="text-sm text-red-600">{errors.priority}</p>}
                                                </div>

                                                {/* Payment Method */}
                                                <div className="space-y-2">
                                                    <Label htmlFor="payment_method" className="text-base font-medium">
                                                        روش پرداخت *
                                                    </Label>
                                                    <select
                                                        id="payment_method"
                                                        value={data.payment_method}
                                                        onChange={(e) => setData("payment_method", e.target.value)}
                                                        className="w-full rounded-md border border-slate-300 px-3 py-2 text-base"
                                                        required
                                                    >
                                                        <option value="cash">نقدی</option>
														<option value="bank_transfer">بانکی</option>
                                                    </select>
                                                    {errors.payment_method && <p className="text-sm text-red-600">{errors.payment_method}</p>}
                                                </div>

												{/* Bank (voucher only) */}
												{data.payment_method === "bank_transfer" && (
													<div className="space-y-4 p-4 bg-blue-50 rounded-lg">
														<ImageUploadField
															field="voucher"
															label="آپلود تصویر "
															required={true}
														/>
								{!data.voucher_image_url && (
									<p className="text-sm text-red-600 mt-2">
										آپلود تصویر وچر الزامی است.
									</p>
								)}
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
                                                    className={`px-10 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse ${processing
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
                                        disabled={
											!data.amount ||
											processing ||
											(data.payment_method === "bank_transfer" && !data.voucher_image_url)
										}
                                        className={`px-8 py-4 rounded-xl font-semibold text-lg transition-all duration-200 flex items-center space-x-2 space-x-reverse ${(!data.amount || processing) || (data.payment_method === "bank_transfer" && !data.voucher_image_url)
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

			{previewSrc && (
				<div
					className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
					onClick={() => setPreviewSrc(null)}
				>
					<div className="relative max-w-full max-h-full">
						<img
							src={previewSrc}
							alt="پیش‌نمایش"
							className="max-h-[85vh] max-w-[90vw] object-contain rounded shadow-2xl"
							onClick={(e) => e.stopPropagation()}
						/>
						<button
							type="button"
							onClick={() => setPreviewSrc(null)}
							className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-white text-gray-800 shadow-lg flex items-center justify-center hover:bg-gray-100"
							aria-label="بستن پیش‌نمایش"
							title="بستن"
						>
							✕
						</button>
					</div>
				</div>
			)}

            {/* Alert Container */}
            <AlertContainer
                alerts={alerts}
                onClose={hideAlert}
            />
        </AgencyLayout>
    );
}

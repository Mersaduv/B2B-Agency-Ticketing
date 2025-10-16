import { Head, useForm, router } from "@inertiajs/react";
import TransportOperatorLayout from "@/Layouts/TransportOperatorLayout";
import { useState, useEffect } from "react";
import axios from "axios";
import ReusableModal from "@/Components/ReusableModal";

export default function TransportVerification({ company }) {
    const [selectedFiles, setSelectedFiles] = useState({});
    const [uploadedImages, setUploadedImages] = useState({});
    const [additionalAddresses, setAdditionalAddresses] = useState([]);
    const [provinces, setProvinces] = useState([]);
    const [citySuggestions, setCitySuggestions] = useState([]);
    const [showCitySuggestions, setShowCitySuggestions] = useState({});
    const [showSuccessModal, setShowSuccessModal] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");

    // Helper function to format date for input field
    const formatDateForInput = (dateString) => {
        if (!dateString) return "";
        if (typeof dateString === "string") {
            return dateString.split("T")[0];
        }
        return dateString;
    };

    const { data, setData, post, put, processing, errors } = useForm({
        // Company Information
        tazkira_number: company.tazkira_number || "",
        gender: company.gender || "",
        birth_date: company.birth_date || "",
        establishment_date: company.establishment_date || "",
        additional_addresses: [],

        // Document Image URLs
        company_logo_url: company.company_logo_path || "",
        office_exterior_url: company.office_exterior_path || "",
        owner_photo_url: company.owner_photo_path || "",
        business_license_url: company.business_license_path || "",
        transport_license_url: company.transport_license_path || "",
    });

    const compressImage = (file, maxSizeMB = 2) => {
        return new Promise((resolve) => {
            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");
            const img = new Image();

            img.onload = () => {
                // Calculate new dimensions
                const maxWidth = 1920;
                const maxHeight = 1080;
                let { width, height } = img;

                if (width > maxWidth || height > maxHeight) {
                    const ratio = Math.min(
                        maxWidth / width,
                        maxHeight / height
                    );
                    width *= ratio;
                    height *= ratio;
                }

                canvas.width = width;
                canvas.height = height;

                // Draw image
                ctx.drawImage(img, 0, 0, width, height);

                // Compress with different quality levels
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
        console.log(
            "Original file size:",
            (file.size / (1024 * 1024)).toFixed(2),
            "MB"
        );

        // Compress image if it's larger than 2MB
        let fileToUpload = file;
        if (file.size > 2 * 1024 * 1024) {
            console.log("Compressing large image...");
            fileToUpload = await compressImage(file, 2);
            console.log(
                "Compressed file size:",
                (fileToUpload.size / (1024 * 1024)).toFixed(2),
                "MB"
            );
        }

        const formData = new FormData();
        formData.append("image", fileToUpload);
        formData.append("type", type);

        console.log("Uploading file:", fileToUpload, "Type:", type);

        try {
            const response = await axios.post("/api/upload-image", formData, {
                headers: {
                    "Content-Type": "multipart/form-data",
                },
            });

            if (response.data.success) {
                return response.data.url;
            } else {
                console.error("Upload failed:", response.data);
                throw new Error(response.data.message || "خطا در آپلود تصویر");
            }
        } catch (error) {
            console.error("Upload error:", error);
            if (error.response) {
                throw new Error(
                    "خطا در آپلود تصویر: " +
                        (error.response.data?.message ||
                            error.response.statusText)
                );
            } else {
                throw new Error("خطا در آپلود تصویر: " + error.message);
            }
        }
    };

    const handleFileChange = async (field, file) => {
        if (!file) {
            setData(field + "_url", "");
            setSelectedFiles((prev) => ({
                ...prev,
                [field]: null,
            }));
            setUploadedImages((prev) => ({
                ...prev,
                [field]: null,
            }));
            return;
        }

        // Check file size and show appropriate message
        const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);

        if (file.size > 2 * 1024 * 1024) {
            // 2MB
            console.log(
                `Large file detected: ${fileSizeMB}MB. Compressing before upload...`
            );

            // Show user-friendly message
            if (file.size > 5 * 1024 * 1024) {
                // 5MB
                alert(
                    `فایل شما ${fileSizeMB} مگابایت است. در حال فشرده‌سازی... لطفاً صبر کنید.`
                );
            }
        }

        // Validate file type
        const allowedTypes = [
            "image/jpeg",
            "image/jpg",
            "image/png",
            "image/gif",
            "image/bmp",
            "image/webp",
            "image/heic",
            "image/heif",
            "image/tiff",
        ];
        if (!allowedTypes.includes(file.type)) {
            alert(
                "فرمت فایل پشتیبانی نمی‌شود. لطفاً از فرمت‌های JPG, PNG, GIF, BMP, WEBP, HEIC, HEIF, TIFF استفاده کنید"
            );
            return;
        }

        try {
            // Show loading state
            setSelectedFiles((prev) => ({
                ...prev,
                [field]: "در حال آپلود...",
            }));

            // Upload image and get URL
            const imageUrl = await uploadImage(file, field);

            // Update form data with URL
            setData(field + "_url", imageUrl);

            // Update states
            setSelectedFiles((prev) => ({
                ...prev,
                [field]: file.name,
            }));

            // Create preview URL for display
            const reader = new FileReader();
            reader.onload = (e) => {
                setUploadedImages((prev) => ({
                    ...prev,
                    [field]: e.target.result,
                }));
            };
            reader.readAsDataURL(file);
        } catch (error) {
            alert("خطا در آپلود تصویر: " + error.message);
            setSelectedFiles((prev) => ({
                ...prev,
                [field]: null,
            }));
        }
    };

    const removeImage = async (field) => {
        const currentUrl = data[field + "_url"];

        // If there's a URL, delete the file from server
        if (currentUrl) {
            try {
                // Extract path from URL (remove domain part)
                const urlParts = currentUrl.split("/storage/");
                const filePath = urlParts.length > 1 ? urlParts[1] : null;

                if (filePath) {
                    const response = await fetch(route("api.delete-image"), {
                        method: "DELETE",
                        headers: {
                            "Content-Type": "application/json",
                            "X-CSRF-TOKEN":
                                document
                                    .querySelector('meta[name="csrf-token"]')
                                    ?.getAttribute("content") || "",
                            Accept: "application/json",
                        },
                        body: JSON.stringify({ path: filePath }),
                    });

                    const result = await response.json();
                    if (!result.success) {
                        console.error("Error deleting file:", result.message);
                    }
                }
            } catch (error) {
                console.error("Error deleting file from server:", error);
            }
        }

        // Clear local state
        setData(field + "_url", "");
        setSelectedFiles((prev) => ({
            ...prev,
            [field]: null,
        }));
        setUploadedImages((prev) => ({
            ...prev,
            [field]: null,
        }));
    };

    const addAdditionalAddress = () => {
        const newAddress = {
            id: Date.now(),
            address: "",
            city: "",
        };
        setAdditionalAddresses((prev) => [...prev, newAddress]);
    };

    const removeAdditionalAddress = (id) => {
        setAdditionalAddresses((prev) => prev.filter((addr) => addr.id !== id));
    };

    const updateAdditionalAddress = (id, field, value) => {
        setAdditionalAddresses((prev) =>
            prev.map((addr) =>
                addr.id === id ? { ...addr, [field]: value } : addr
            )
        );
    };

    // Load provinces on component mount
    useEffect(() => {
        fetch("/api/provinces")
            .then((response) => response.json())
            .then((data) => {
                if (data.success) {
                    setProvinces(data.data);
                }
            })
            .catch((error) => console.error("Error loading provinces:", error));
    }, []);

    // Pre-fill form with existing data
    useEffect(() => {
        // Pre-fill additional addresses if they exist
        if (
            company.additional_addresses &&
            Array.isArray(company.additional_addresses)
        ) {
            setAdditionalAddresses(company.additional_addresses);
            setData('additional_addresses', company.additional_addresses);
        }

        // Pre-fill uploaded images for display
        const imageFields = [
            "company_logo",
            "office_exterior",
            "owner_photo",
            "business_license",
            "transport_license",
        ];
        imageFields.forEach((field) => {
            const imagePath = data[field + "_url"];
            if (imagePath) {
                setUploadedImages((prev) => ({
                    ...prev,
                    [field]: imagePath,
                }));
                setSelectedFiles((prev) => ({
                    ...prev,
                    [field]: "تصویر موجود",
                }));
            }
        });
    }, [company]);

    // Sync form data with additionalAddresses state
    useEffect(() => {
        setData('additional_addresses', additionalAddresses);
    }, [additionalAddresses, setData]);

    // Search provinces function
    const searchProvinces = (query, addressId) => {
        if (query.length < 2) {
            setCitySuggestions([]);
            setShowCitySuggestions(prev => ({ ...prev, [addressId]: false }));
            return;
        }

        fetch(`/api/provinces/search?q=${encodeURIComponent(query)}`)
            .then((response) => response.json())
            .then((data) => {
                if (data.success) {
                    setCitySuggestions(data.data);
                    setShowCitySuggestions(prev => ({ ...prev, [addressId]: true }));
                }
            })
            .catch((error) =>
                console.error("Error searching provinces:", error)
            );
    };

    const ImageUploadField = ({ field, label, required = false }) => {
        const hasImage = uploadedImages[field] || selectedFiles[field];
        const isLoading = selectedFiles[field] === "در حال آپلود...";
        const [isDeleting, setIsDeleting] = useState(false);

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
            if (files.length > 0) {
                const file = files[0];
                if (file.type.startsWith("image/")) {
                    handleFileChange(field, file);
                }
            }
        };

        const handleRemove = async () => {
            setIsDeleting(true);
            try {
                await removeImage(field);
            } finally {
                setIsDeleting(false);
            }
        };

        return (
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    {label} {required && "*"}
                </label>

                {hasImage ? (
                    <div className="relative">
                        <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-green-300 border-dashed rounded-md bg-green-50">
                            <div className="space-y-2 text-center">
                                {!isLoading && (
                                    <img
                                        src={uploadedImages[field]}
                                        alt={label}
                                        className="mx-auto h-32 w-auto object-contain rounded-md cursor-pointer hover:opacity-80 transition-opacity"
                                        onClick={() =>
                                            document
                                                .getElementById(field)
                                                .click()
                                        }
                                    />
                                )}
                                {isLoading && (
                                    <div className="flex items-center justify-center h-32">
                                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
                                    </div>
                                )}
                                <div className="flex items-center justify-center space-x-2">
                                    <span className="text-sm text-green-600 font-medium">
                                        {selectedFiles[field] ||
                                            "تصویر آپلود شده"}
                                    </span>
                                    {!isLoading && !isDeleting && (
                                        <button
                                            type="button"
                                            onClick={handleRemove}
                                            className="text-red-600 hover:text-red-800 text-sm font-medium absolute -top-2 -right-2 bg-slate-50 hover:bg-red-100 border-2 rounded-full p-1 flex justify-center items-center"
                                        >
                                            ❌
                                        </button>
                                    )}
                                    {isDeleting && (
                                        <div className="absolute -top-2 -right-2 bg-slate-50 border-2 rounded-full p-1 flex justify-center items-center">
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-600"></div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div
                        className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md cursor-pointer hover:border-blue-400 hover:bg-blue-50 transition-colors"
                        onClick={() => document.getElementById(field).click()}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                    >
                        <div className="space-y-1 text-center">
                            <svg
                                className="mx-auto h-12 w-12 text-gray-400"
                                stroke="currentColor"
                                fill="none"
                                viewBox="0 0 48 48"
                            >
                                <path
                                    d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                                    strokeWidth={2}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                />
                            </svg>
                            <div className="text-sm text-gray-600">
                                <p>کلیک کنید یا فایل را اینجا بکشید</p>
                            </div>
                            <p className="text-xs text-gray-500">
                                JPG، PNG تا 2MB
                            </p>
                            <input
                                id={field}
                                name={field}
                                type="file"
                                className="sr-only"
                                accept=".jpg,.jpeg,.png,.gif,.bmp,.webp,.heic,.heif,.tiff"
                                onChange={(e) =>
                                    handleFileChange(field, e.target.files[0])
                                }
                            />
                        </div>
                    </div>
                )}
                {errors[field + "_url"] && (
                    <p className="text-red-500 text-sm mt-1">
                        {errors[field + "_url"]}
                    </p>
                )}
            </div>
        );
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        // Check if required image URLs are provided
        const hasRequiredImages =
            data.company_logo_url &&
            data.office_exterior_url &&
            data.owner_photo_url;

        if (hasRequiredImages) {
            // Update the form data with current additional addresses
            setData('additional_addresses', additionalAddresses);

            // Reset verification status to pending when submitting
            const formData = {
                ...data,
                additional_addresses: additionalAddresses,
                verification_status: "pending",
                verification_submitted_at: new Date().toISOString(),
            };

            post(route("transport.staff.verification.store"), formData, {
                onSuccess: () => {
                    setSuccessMessage(
                        "مدارک احراز هویت با موفقیت ارسال شد. در انتظار بررسی توسط مدیر قرار گرفت."
                    );
                    setShowSuccessModal(true);
                },
            });
        } else {
            alert("لطفاً تمام تصاویر اجباری را آپلود کنید.");
        }
    };

    const handleUpdate = (e) => {
        e.preventDefault();

        // Check if required image URLs are provided
        const hasRequiredImages =
            data.company_logo_url &&
            data.office_exterior_url &&
            data.owner_photo_url;

        if (hasRequiredImages) {
            // Update the form data with current additional addresses
            setData('additional_addresses', additionalAddresses);

            // Reset verification status to pending when updating
            const formData = {
                ...data,
                additional_addresses: additionalAddresses,
                verification_status: "pending",
                verification_submitted_at: new Date().toISOString(),
            };

            put(route("transport.staff.verification.update"), formData, {
                onSuccess: () => {
                    setSuccessMessage(
                        "مدارک احراز هویت با موفقیت به‌روزرسانی شد. در انتظار بررسی مجدد توسط مدیر قرار گرفت."
                    );
                    setShowSuccessModal(true);
                },
            });
        } else {
            alert("لطفاً تمام تصاویر اجباری را آپلود کنید.");
        }
    };

    const getVerificationStatusBadge = (verificationStatus) => {
        // If no verification has been submitted yet, show "not submitted" status
        if (!company.verification_submitted_at) {
            return (
                <span className="px-3 py-1 text-sm font-medium rounded-full bg-gray-100 text-gray-800">
                    احراز هویت ارسال نشده
                </span>
            );
        }

        const statusClasses = {
            pending: "bg-yellow-100 text-yellow-800",
            approved: "bg-green-100 text-green-800",
            rejected: "bg-red-100 text-red-800",
        };
        const statusLabels = {
            pending: "در انتظار احراز هویت",
            approved: "احراز هویت تایید شده",
            rejected: "احراز هویت رد شده",
        };
        return (
            <span
                className={`px-3 py-1 text-sm font-medium rounded-full ${statusClasses[verificationStatus]}`}
            >
                {statusLabels[verificationStatus]}
            </span>
        );
    };

    const getStatusMessage = () => {
        // If no verification has been submitted yet, show initial message
        if (!company.verification_submitted_at) {
            return "لطفاً مدارک احراز هویت خود را ارسال کنید.";
        }

        switch (company.verification_status) {
            case "pending":
                return "مدارک شما در انتظار بررسی توسط مدیر است.";
            case "approved":
                return "مدارک احراز هویت شما تایید شده است.";
            case "rejected":
                return `مدارک احراز هویت شما رد شده است. دلیل: ${
                    company.verification_notes || "نامشخص"
                }`;
            default:
                return "لطفاً مدارک احراز هویت خود را ارسال کنید.";
        }
    };

    return (
        <TransportOperatorLayout>
            <Head title="احراز هویت شرکت ترانسپورتی" />

            <div className="">
                <div className="max-w-4xl mx-auto">
                    <div className="bg-white overflow-hidden shadow-sm sm:rounded-lg">
                        <div className="p-6 text-gray-900">
                            <div className="flex justify-between items-center mb-6">
                                <h1 className="text-2xl font-bold text-gray-900">
                                    احراز هویت شرکت ترانسپورتی
                                </h1>
                                <div className="flex items-center space-x-2 space-x-reverse">
                                    {getVerificationStatusBadge(
                                        company.verification_status
                                    )}
                                </div>
                            </div>

                            {/* Status Message */}
                            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-md">
                                <p className="text-blue-800">
                                    {getStatusMessage()}
                                </p>
                                {company.verification_submitted_at && (
                                    <p className="text-blue-600 text-sm mt-2">
                                        تاریخ ارسال:{" "}
                                        {new Date(
                                            company.verification_submitted_at
                                        ).toLocaleDateString("fa-IR")}
                                    </p>
                                )}
                            </div>

                            {/* Verification Form */}
                            <form
                                onSubmit={
                                    company.verification_status === "rejected"
                                        ? handleUpdate
                                        : handleSubmit
                                }
                                className="space-y-8"
                            >
                                {/* Company Information Section */}
                                <div className="bg-gray-50 p-6 rounded-lg">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                        اطلاعات شرکت
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                شماره تذکره *
                                            </label>
                                            <input
                                                type="text"
                                                value={data.tazkira_number}
                                                onChange={(e) =>
                                                    setData(
                                                        "tazkira_number",
                                                        e.target.value
                                                    )
                                                }
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                placeholder="شماره تذکره صاحب شرکت"
                                                required
                                            />
                                            {errors.tazkira_number && (
                                                <p className="text-red-500 text-sm mt-1">
                                                    {errors.tazkira_number}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                جنسیت *
                                            </label>
                                            <select
                                                value={data.gender}
                                                onChange={(e) =>
                                                    setData(
                                                        "gender",
                                                        e.target.value
                                                    )
                                                }
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                required
                                            >
                                                <option value="">
                                                    انتخاب کنید
                                                </option>
                                                <option value="male">
                                                    مرد
                                                </option>
                                                <option value="female">
                                                    زن
                                                </option>
                                            </select>
                                            {errors.gender && (
                                                <p className="text-red-500 text-sm mt-1">
                                                    {errors.gender}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                تاریخ تولد *
                                            </label>
                                            <input
                                                type="date"
                                                value={formatDateForInput(
                                                    data.birth_date
                                                )}
                                                onChange={(e) =>
                                                    setData(
                                                        "birth_date",
                                                        e.target.value
                                                    )
                                                }
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                required
                                            />
                                            {errors.birth_date && (
                                                <p className="text-red-500 text-sm mt-1">
                                                    {errors.birth_date}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                تاریخ تاسیس شرکت *
                                            </label>
                                            <input
                                                type="date"
                                                value={formatDateForInput(
                                                    data.establishment_date
                                                )}
                                                onChange={(e) =>
                                                    setData(
                                                        "establishment_date",
                                                        e.target.value
                                                    )
                                                }
                                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                required
                                            />
                                            {errors.establishment_date && (
                                                <p className="text-red-500 text-sm mt-1">
                                                    {errors.establishment_date}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Document Upload Section */}
                                <div className="bg-gray-50 p-6 rounded-lg">
                                    <h3 className="text-lg font-semibold text-gray-900 mb-4">
                                        مدارک و تصاویر
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {/* Company Logo */}
                                        <ImageUploadField
                                            field="company_logo"
                                            label="تصویر لوگوی شرکت"
                                            required={true}
                                        />

                                        {/* Office Exterior */}
                                        <ImageUploadField
                                            field="office_exterior"
                                            label="تصویر نمای بیرون دفتر"
                                            required={true}
                                        />

                                        {/* Owner Photo */}
                                        <ImageUploadField
                                            field="owner_photo"
                                            label="تصویر صاحب شرکت"
                                            required={true}
                                        />

                                        {/* Business License */}
                                        <ImageUploadField
                                            field="business_license"
                                            label="تصویر مجوز ترانسپورت"
                                            required={false}
                                        />
                                    </div>
                                </div>

                                {/* Additional Addresses Section */}
                                <div className="bg-gray-50 p-6 rounded-lg">
                                    <div className="flex justify-between items-center mb-4">
                                        <h3 className="text-lg font-semibold text-gray-900">
                                            نشانی شعبه‌های اضافی
                                        </h3>
                                        <button
                                            type="button"
                                            onClick={addAdditionalAddress}
                                            className="px-4 py-2 border border-green-600 text-green-600 rounded-md hover:bg-green-700 hover:text-white focus:outline-none focus:ring-2 focus:ring-green-500"
                                        >
                                            + اضافه کردن
                                        </button>
                                    </div>

                                    {/* Default Address */}
                                    <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
                                        <h4 className="font-medium text-blue-900 mb-2">
                                            نشانی اصلی
                                        </h4>
                                        <p className="text-blue-800">
                                            {company.address}
                                        </p>
                                        <p className="text-blue-600 text-sm">
                                            {company.city}
                                        </p>
                                    </div>

                                    {/* Additional Addresses */}
                                    {additionalAddresses.map(
                                        (address, index) => (
                                            <div
                                                key={address.id}
                                                className="mb-4 p-4 border border-gray-200 rounded-md"
                                            >
                                                <div className="flex justify-between items-center mb-3">
                                                    <h4 className="font-medium text-gray-900">
                                                        نشانی {index + 2}
                                                    </h4>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            removeAdditionalAddress(
                                                                address.id
                                                            )
                                                        }
                                                        className="text-red-600 hover:text-red-800"
                                                    >
                                                        حذف
                                                    </button>
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    <div className="relative">
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                                            شهر
                                                        </label>
                                                        <input
                                                            type="text"
                                                            value={address.city}
                                                            onChange={(e) => {
                                                                const value =
                                                                    e.target
                                                                        .value;
                                                                updateAdditionalAddress(
                                                                    address.id,
                                                                    "city",
                                                                    value
                                                                );
                                                                searchProvinces(
                                                                    value,
                                                                    address.id
                                                                );
                                                            }}
                                                            onFocus={() => {
                                                                if (
                                                                    provinces.length >
                                                                    0
                                                                ) {
                                                                    setCitySuggestions(
                                                                        provinces
                                                                    );
                                                                    setShowCitySuggestions(prev => ({ ...prev, [address.id]: true }));
                                                                }
                                                            }}
                                                            onBlur={() => {
                                                                setTimeout(
                                                                    () =>
                                                                        setShowCitySuggestions(prev => ({ ...prev, [address.id]: false })),
                                                                    200
                                                                );
                                                            }}
                                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                            placeholder="نام شهر را تایپ کنید..."
                                                            autoComplete="off"
                                                        />

                                                        {/* City Suggestions Dropdown */}
                                                        {showCitySuggestions[address.id] &&
                                                            citySuggestions.length >
                                                                0 && (
                                                                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                                                                    {citySuggestions.map(
                                                                        (
                                                                            province
                                                                        ) => (
                                                                            <div
                                                                                key={
                                                                                    province.id
                                                                                }
                                                                                onClick={() => {
                                                                                    updateAdditionalAddress(
                                                                                        address.id,
                                                                                        "city",
                                                                                        province.name_dari
                                                                                    );
                                                                                    setShowCitySuggestions(prev => ({ ...prev, [address.id]: false }));
                                                                                }}
                                                                                className="px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0 text-right"
                                                                            >
                                                                                <div className="font-medium text-gray-900">
                                                                                    {
                                                                                        province.name_dari
                                                                                    }
                                                                                </div>
                                                                                <div className="text-sm text-gray-500">
                                                                                    {
                                                                                        province.name_english
                                                                                    }
                                                                                </div>
                                                                            </div>
                                                                        )
                                                                    )}
                                                                </div>
                                                            )}
                                                    </div>
                                                    <div>
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                                            آدرس کامل
                                                        </label>
                                                        <textarea
                                                            value={
                                                                address.address
                                                            }
                                                            onChange={(e) =>
                                                                updateAdditionalAddress(
                                                                    address.id,
                                                                    "address",
                                                                    e.target
                                                                        .value
                                                                )
                                                            }
                                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                            rows="2"
                                                            placeholder="آدرس کامل شعبه"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>

                                {/* Submit Button */}
                                <div className="flex justify-end">
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="px-6 py-2 font-semibold bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                                    >
                                        {processing
                                            ? "در حال ارسال..."
                                            : company.verification_status ===
                                              "rejected"
                                            ? "ارسال مجدد"
                                            : "ارسال"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>

            {/* Success Modal */}
            <ReusableModal
                isOpen={showSuccessModal}
                onClose={() => setShowSuccessModal(false)}
                title="ارسال موفق"
                type="success"
                size="md"
            >
                <div className="text-center">
                    <div className="mb-4">
                        <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                            <svg
                                className="h-6 w-6 text-green-600"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M5 13l4 4L19 7"
                                />
                            </svg>
                        </div>
                        <p className="text-gray-700 text-lg mb-4">
                            {successMessage}
                        </p>
                        <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
                            <div className="flex items-center">
                                <svg
                                    className="w-5 h-5 text-green-600 ml-2"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                    />
                                </svg>
                                <p className="text-green-800 text-sm">
                                    پس از بررسی مدارک، نتیجه از طریق ایمیل یا
                                    تماس به شما اطلاع داده خواهد شد.
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="flex justify-center space-x-3 space-x-reverse">
                        <button
                            onClick={() => setShowSuccessModal(false)}
                            className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 transition-colors"
                        >
                            متوجه شدم
                        </button>
                        <button
                            onClick={() => {
                                setShowSuccessModal(false);
                                router.visit(route("transport.dashboard"));
                            }}
                            className="px-6 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
                        >
                            بازگشت به داشبورد
                        </button>
                    </div>
                </div>
            </ReusableModal>
        </TransportOperatorLayout>
    );
}

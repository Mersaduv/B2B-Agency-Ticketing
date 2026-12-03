<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Support\AgencyAccess;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class ImageUploadController extends Controller
{
    public function upload(Request $request)
    {
        if ($deny = $this->denyLockedAgencyUpload($request)) {
            return $deny;
        }

        // Check if file exists
        if (!$request->hasFile('image')) {
            return response()->json([
                'success' => false,
                'message' => 'فایل تصویر ارسال نشده است. لطفاً حجم فایل را بررسی کنید'
            ], 422);
        }

        $request->validate([
            'image' => 'required|file|max:5120|mimes:jpg,jpeg,png,gif,bmp,webp,heic,heif,tiff',
            'type' => 'required|string|in:agency_logo,office_exterior,owner_photo,business_license,tazkira_image,company_logo,transport_license,voucher'
        ], [
            'image.required' => 'تصویر الزامی است',
            'image.file' => 'فایل نامعتبر است',
            'image.max' => 'حداکثر حجم تصویر ۵ مگابایت است',
            'image.mimes' => 'فرمت تصویر باید از انواع JPG, PNG, GIF, BMP, WEBP, HEIC, HEIF, TIFF باشد',
            'type.required' => 'نوع تصویر الزامی است',
            'type.in' => 'نوع تصویر نامعتبر است'
        ]);

        $file = $request->file('image');
        $type = $request->type;

        // Generate unique filename with proper extension
        $mime = $file->getMimeType() ?: mime_content_type($file->getPathname());
        $ext = 'jpg';
        if (in_array(strtolower($mime), ['image/png'])) $ext = 'png';
        if (in_array(strtolower($mime), ['image/webp'])) $ext = 'webp';
        if (in_array(strtolower($mime), ['image/gif'])) $ext = 'gif';
        if (in_array(strtolower($mime), ['image/bmp'])) $ext = 'bmp';
        if (in_array(strtolower($mime), ['image/heic'])) $ext = 'heic';
        if (in_array(strtolower($mime), ['image/heif'])) $ext = 'heif';
        $filename = Str::uuid() . '.' . $ext;

        // Define storage path based on type
        $storagePath = match($type) {
            'agency_logo' => 'kyc/agency_logos',
            'office_exterior' => 'kyc/office_exteriors',
            'owner_photo' => 'kyc/owner_photos',
            'business_license' => 'kyc/business_licenses',
            'tazkira_image' => 'kyc/tazkira_images',
            'company_logo' => 'kyc/company_logos',
            'transport_license' => 'kyc/transport_licenses',
            'voucher' => 'wallet/vouchers',
        };

        try {
            // Compress and optimize image using GD
            $finalPath = $this->compressImage($file, $storagePath, $filename);

            // Generate public URL
            $url = Storage::url($finalPath);

            Log::info('Image uploaded successfully', [
                'path' => $finalPath,
                'url' => $url,
                'size' => Storage::disk('public')->size($finalPath)
            ]);

            return response()->json([
                'success' => true,
                'url' => $url,
                'path' => $finalPath,
                'filename' => $filename,
                'message' => 'تصویر با موفقیت آپلود شد و در صورت نیاز به صورت خودکار فشرده شد'
            ]);
        } catch (\Exception $e) {
            Log::error('Image upload failed', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'خطا در آپلود تصویر',
            ], 500);
        }
    }

    public function delete(Request $request)
    {
        if ($deny = $this->denyLockedAgencyUpload($request)) {
            return $deny;
        }

        $request->validate([
            'path' => 'required|string|max:500'
        ]);

        $path = ltrim(str_replace('\\', '/', $request->path), '/');
        $allowedPrefixes = [
            'kyc/agency_logos/',
            'kyc/office_exteriors/',
            'kyc/owner_photos/',
            'kyc/business_licenses/',
            'kyc/tazkira_images/',
            'kyc/company_logos/',
            'kyc/transport_licenses/',
            'wallet/vouchers/',
        ];

        $isAllowed = ! str_contains($path, '..')
            && collect($allowedPrefixes)->contains(fn ($prefix) => str_starts_with($path, $prefix));

        if (! $isAllowed) {
            return response()->json([
                'success' => false,
                'message' => 'مسیر فایل مجاز نیست',
            ], 422);
        }

        try {
            if (Storage::disk('public')->exists($path)) {
                Storage::disk('public')->delete($path);
            }

            return response()->json([
                'success' => true,
                'message' => 'تصویر با موفقیت حذف شد'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'خطا در حذف تصویر'
            ], 500);
        }
    }

    private function compressImage($file, $storagePath, $filename)
    {
        $maxSize = 2 * 1024 * 1024; // 2MB final size
        $maxWidth = 1920;
        $maxHeight = 1080;

        try {
        // Always compress images to ensure they're under 2MB
        // Check if image is already small enough
        if ($file->getSize() <= $maxSize) {
            // If already small, just store as is
            $finalPath = $storagePath . '/' . $filename;
            Storage::disk('public')->put($finalPath, file_get_contents($file->getPathname()));
            return $finalPath;
        }
        } catch (\Exception $e) {
            Log::error('Error checking file size', ['error' => $e->getMessage()]);
            throw $e;
        }

        // Detect mime (some PHP builds can't read HEIC via getimagesize)
        $detectedMime = $file->getMimeType() ?: mime_content_type($file->getPathname());

        // Handle HEIC/HEIF: if Imagick unavailable, store original (<=2MB) without conversion
        if (in_array(strtolower($detectedMime), ['image/heic', 'image/heif'])) {
            // If file is small enough, store directly as HEIC/HEIF with original bytes
            if ($file->getSize() <= $maxSize) {
                $finalPath = $storagePath . '/' . $filename;
                Storage::disk('public')->put($finalPath, file_get_contents($file->getPathname()));
                return $finalPath;
            }
            // Otherwise, reject with clear message (server-side conversion not available)
            throw new \Exception('حجم فایل HEIC/HEIF بیش از حد مجاز است (حداکثر 2MB). لطفاً اندازه را کاهش دهید یا به JPG/PNG تبدیل کنید.');
        }

        // Get image info (for common formats)
        $imageInfo = getimagesize($file->getPathname());
        $originalWidth = $imageInfo[0];
        $originalHeight = $imageInfo[1];
        $mimeType = $imageInfo['mime'];

        // Create image resource based on type
        switch ($mimeType) {
            case 'image/jpeg':
                $sourceImage = imagecreatefromjpeg($file->getPathname());
                break;
            case 'image/png':
                $sourceImage = imagecreatefrompng($file->getPathname());
                break;
            case 'image/gif':
                $sourceImage = imagecreatefromgif($file->getPathname());
                break;
            case 'image/webp':
                $sourceImage = imagecreatefromwebp($file->getPathname());
                break;
            default:
                throw new \Exception('فرمت تصویر پشتیبانی نمی‌شود');
        }

        // Calculate new dimensions
        $ratio = min($maxWidth / $originalWidth, $maxHeight / $originalHeight);
        $newWidth = (int)($originalWidth * $ratio);
        $newHeight = (int)($originalHeight * $ratio);

        // Create new image
        $newImage = imagecreatetruecolor($newWidth, $newHeight);

        // Preserve transparency for PNG
        if ($mimeType === 'image/png') {
            imagealphablending($newImage, false);
            imagesavealpha($newImage, true);
            $transparent = imagecolorallocatealpha($newImage, 255, 255, 255, 127);
            imagefilledrectangle($newImage, 0, 0, $newWidth, $newHeight, $transparent);
        }

        // Resize image
        imagecopyresampled($newImage, $sourceImage, 0, 0, 0, 0, $newWidth, $newHeight, $originalWidth, $originalHeight);

        // Compress with different quality levels
        $quality = 90;
        $tempPath = storage_path('app/temp_' . $filename);

        do {
            imagejpeg($newImage, $tempPath, $quality);

            if (filesize($tempPath) <= $maxSize) {
                break;
            }

            $quality -= 10;
        } while ($quality > 10);

        // Save to final location
        $finalPath = $storagePath . '/' . $filename;
        Storage::disk('public')->put($finalPath, file_get_contents($tempPath));

        // Clean up
        imagedestroy($sourceImage);
        imagedestroy($newImage);
        unlink($tempPath);

        return $finalPath;
    }

    private function parseSize($size)
    {
        $unit = preg_replace('/[^bkmgtpezy]/i', '', $size);
        $size = preg_replace('/[^0-9\.]/', '', $size);

        if ($unit) {
            return round($size * pow(1024, stripos('bkmgtpezy', $unit[0])));
        } else {
            return round($size);
        }
    }

    /**
     * Defense-in-depth: locked agency users may only touch KYC document uploads.
     */
    private function denyLockedAgencyUpload(Request $request)
    {
        $user = Auth::user();
        if (! $user || ! $user->isAgencyUser()) {
            return null;
        }

        $agency = $user->agency;
        if (! AgencyAccess::isLocked($agency)) {
            return null;
        }

        if (AgencyAccess::isAllowedUploadWhileLocked($request)) {
            return null;
        }

        return response()->json([
            'success' => false,
            'message' => 'تا تأیید احراز هویت فقط آپلود مدارک KYC مجاز است.',
            'code' => 'AGENCY_KYC_LOCKED',
        ], 403);
    }
}

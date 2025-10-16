<?php

namespace App\Services;

use App\Models\Agency;
use App\Models\Company;
use Illuminate\Support\Facades\DB;

class LicenseNumberGenerator
{
    /**
     * Generate a unique license number for agencies
     * Format: AGxxxxxxx (7 digits)
     *
     * @return string
     */
    public static function generateAgencyLicenseNumber(): string
    {
        do {
            // Generate a 7-digit number starting from 1000000
            $number = str_pad(rand(1000000, 9999999), 7, '0', STR_PAD_LEFT);
            $licenseNumber = 'AG' . $number;

            // Check if this license number already exists
            $exists = Agency::where('license_number', $licenseNumber)->exists();
        } while ($exists);

        return $licenseNumber;
    }

    /**
     * Generate a unique license number for transport companies
     * Format: TRxxxxxxx (7 digits)
     *
     * @return string
     */
    public static function generateTransportLicenseNumber(): string
    {
        do {
            // Generate a 7-digit number starting from 1000000
            $number = str_pad(rand(1000000, 9999999), 7, '0', STR_PAD_LEFT);
            $licenseNumber = 'TR' . $number;

            // Check if this license number already exists
            $exists = Company::where('license_number', $licenseNumber)->exists();
        } while ($exists);

        return $licenseNumber;
    }

    /**
     * Generate the next sequential license number for agencies
     * This ensures proper sequential numbering starting from AG1000001
     *
     * @return string
     */
    public static function generateSequentialAgencyLicenseNumber(): string
    {
        // Get the highest existing agency license number
        $lastAgency = Agency::where('license_number', 'LIKE', 'AG%')
            ->whereRaw('LENGTH(license_number) = 9') // AG + 7 digits
            ->orderBy('license_number', 'desc')
            ->first();

        if ($lastAgency) {
            // Extract the number part and increment
            $lastNumber = (int) substr($lastAgency->license_number, 2);
            $nextNumber = $lastNumber + 1;
        } else {
            // Start from 1000001 if no agencies exist
            $nextNumber = 1000001;
        }

        // Ensure the number is within valid range (7 digits)
        if ($nextNumber > 9999999) {
            throw new \Exception('Maximum agency license numbers reached');
        }

        $licenseNumber = 'AG' . str_pad($nextNumber, 7, '0', STR_PAD_LEFT);

        // Double-check uniqueness (in case of race conditions)
        while (Agency::where('license_number', $licenseNumber)->exists()) {
            $nextNumber++;
            if ($nextNumber > 9999999) {
                throw new \Exception('Maximum agency license numbers reached');
            }
            $licenseNumber = 'AG' . str_pad($nextNumber, 7, '0', STR_PAD_LEFT);
        }

        return $licenseNumber;
    }

    /**
     * Generate the next sequential license number for transport companies
     * This ensures proper sequential numbering starting from TR1000001
     *
     * @return string
     */
    public static function generateSequentialTransportLicenseNumber(): string
    {
        // Get the highest existing transport company license number
        $lastCompany = Company::where('type', 'transport')
            ->where('license_number', 'LIKE', 'TR%')
            ->whereRaw('LENGTH(license_number) = 9') // TR + 7 digits
            ->orderBy('license_number', 'desc')
            ->first();

        if ($lastCompany) {
            // Extract the number part and increment
            $lastNumber = (int) substr($lastCompany->license_number, 2);
            $nextNumber = $lastNumber + 1;
        } else {
            // Start from 1000001 if no transport companies exist
            $nextNumber = 1000001;
        }

        // Ensure the number is within valid range (7 digits)
        if ($nextNumber > 9999999) {
            throw new \Exception('Maximum transport license numbers reached');
        }

        $licenseNumber = 'TR' . str_pad($nextNumber, 7, '0', STR_PAD_LEFT);

        // Double-check uniqueness (in case of race conditions)
        while (Company::where('license_number', $licenseNumber)->exists()) {
            $nextNumber++;
            if ($nextNumber > 9999999) {
                throw new \Exception('Maximum transport license numbers reached');
            }
            $licenseNumber = 'TR' . str_pad($nextNumber, 7, '0', STR_PAD_LEFT);
        }

        return $licenseNumber;
    }

    /**
     * Validate license number format
     *
     * @param string $licenseNumber
     * @param string $type 'agency' or 'transport'
     * @return bool
     */
    public static function validateLicenseNumber(string $licenseNumber, string $type): bool
    {
        $prefix = $type === 'agency' ? 'AG' : 'TR';

        // Check if it starts with correct prefix and has 7 digits
        if (!preg_match('/^' . $prefix . '\d{7}$/', $licenseNumber)) {
            return false;
        }

        // Check if the number part is within valid range (1000001-9999999)
        $number = (int) substr($licenseNumber, 2);
        return $number >= 1000001 && $number <= 9999999;
    }

    /**
     * Get license number statistics
     *
     * @return array
     */
    public static function getLicenseNumberStats(): array
    {
        $agencyCount = Agency::where('license_number', 'LIKE', 'AG%')->count();
        $transportCount = Company::where('type', 'transport')
            ->where('license_number', 'LIKE', 'TR%')
            ->count();

        $lastAgency = Agency::where('license_number', 'LIKE', 'AG%')
            ->orderBy('license_number', 'desc')
            ->first();

        $lastTransport = Company::where('type', 'transport')
            ->where('license_number', 'LIKE', 'TR%')
            ->orderBy('license_number', 'desc')
            ->first();

        return [
            'agencies' => [
                'count' => $agencyCount,
                'last_license' => $lastAgency ? $lastAgency->license_number : null,
            ],
            'transport' => [
                'count' => $transportCount,
                'last_license' => $lastTransport ? $lastTransport->license_number : null,
            ],
        ];
    }
}

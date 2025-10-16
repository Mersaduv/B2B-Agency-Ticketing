<?php

namespace App\Console\Commands;

use App\Models\Agency;
use App\Models\Company;
use App\Services\LicenseNumberGenerator;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class UpdateLicenseNumbers extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'license:update {--dry-run : Show what would be updated without making changes}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Update existing agencies and transport companies with proper license numbers';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $dryRun = $this->option('dry-run');

        if ($dryRun) {
            $this->info('DRY RUN MODE - No changes will be made');
            $this->newLine();
        }

        // Update agencies with PENDING license numbers
        $this->updateAgencies($dryRun);

        // Update transport companies with PENDING license numbers
        $this->updateTransportCompanies($dryRun);

        if (!$dryRun) {
            $this->info('License numbers updated successfully!');
        } else {
            $this->info('Dry run completed. Use without --dry-run to apply changes.');
        }
    }

    private function updateAgencies($dryRun = false)
    {
        $this->info('Updating Agency License Numbers...');

        $agencies = Agency::where('license_number', 'LIKE', 'PENDING-%')
            ->orWhere('license_number', 'LIKE', 'LIC-%')
            ->orderBy('id')
            ->get();

        if ($agencies->isEmpty()) {
            $this->info('No agencies need license number updates.');
            return;
        }

        $tableData = [];
        $nextNumber = 1000001;

        foreach ($agencies as $agency) {
            $newLicense = 'AG' . str_pad($nextNumber, 7, '0', STR_PAD_LEFT);

            if (!$dryRun) {
                $agency->update(['license_number' => $newLicense]);
            }

            $tableData[] = [
                $agency->id,
                $agency->name,
                $agency->license_number,
                $newLicense
            ];

            $nextNumber++;
        }

        $this->table(
            ['ID', 'Name', 'Current License', 'New License'],
            $tableData
        );

        $this->info("Updated {$agencies->count()} agencies.");
    }

    private function updateTransportCompanies($dryRun = false)
    {
        $this->info('Updating Transport Company License Numbers...');

        $companies = Company::where('type', 'transport')
            ->where(function ($query) {
                $query->where('license_number', 'LIKE', 'PENDING-%')
                      ->orWhereNull('license_number');
            })
            ->orderBy('id')
            ->get();

        if ($companies->isEmpty()) {
            $this->info('No transport companies need license number updates.');
            return;
        }

        $tableData = [];
        $nextNumber = 1000001;

        foreach ($companies as $company) {
            $newLicense = 'TR' . str_pad($nextNumber, 7, '0', STR_PAD_LEFT);

            if (!$dryRun) {
                $company->update(['license_number' => $newLicense]);
            }

            $tableData[] = [
                $company->id,
                $company->name,
                $company->license_number ?? 'NULL',
                $newLicense
            ];

            $nextNumber++;
        }

        $this->table(
            ['ID', 'Name', 'Current License', 'New License'],
            $tableData
        );

        $this->info("Updated {$companies->count()} transport companies.");
    }
}

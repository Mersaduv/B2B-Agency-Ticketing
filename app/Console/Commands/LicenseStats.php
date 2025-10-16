<?php

namespace App\Console\Commands;

use App\Services\LicenseNumberGenerator;
use Illuminate\Console\Command;

class LicenseStats extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'license:stats';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Show license number statistics';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('License Number Statistics');
        $this->newLine();

        $stats = LicenseNumberGenerator::getLicenseNumberStats();

        // Agency Statistics
        $this->info('Agency License Numbers:');
        $this->line("Total Agencies: {$stats['agencies']['count']}");
        $this->line("Last License: " . ($stats['agencies']['last_license'] ?? 'None'));
        $this->newLine();

        // Transport Company Statistics
        $this->info('Transport Company License Numbers:');
        $this->line("Total Transport Companies: {$stats['transport']['count']}");
        $this->line("Last License: " . ($stats['transport']['last_license'] ?? 'None'));
        $this->newLine();

        // Next available numbers
        $this->info('Next Available License Numbers:');
        try {
            $nextAgency = LicenseNumberGenerator::generateSequentialAgencyLicenseNumber();
            $this->line("Next Agency License: {$nextAgency}");
        } catch (\Exception $e) {
            $this->error("Agency license generation error: " . $e->getMessage());
        }

        try {
            $nextTransport = LicenseNumberGenerator::generateSequentialTransportLicenseNumber();
            $this->line("Next Transport License: {$nextTransport}");
        } catch (\Exception $e) {
            $this->error("Transport license generation error: " . $e->getMessage());
        }
    }
}

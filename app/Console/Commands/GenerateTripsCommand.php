<?php

namespace App\Console\Commands;

use App\Services\ScheduleService;
use Illuminate\Console\Command;
use Carbon\Carbon;

class GenerateTripsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'trips:generate
                            {--date= : تاریخ مشخص برای تولید سفرها (Y-m-d)}
                            {--days= : تعداد روزهای آینده برای تولید}
                            {--force : حذف سفرهای موجود و تولید مجدد}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'تولید خودکار سفرها بر اساس برنامه‌های تعریف شده';

    protected $scheduleService;

    public function __construct(ScheduleService $scheduleService)
    {
        parent::__construct();
        $this->scheduleService = $scheduleService;
    }

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('🚌 شروع تولید خودکار سفرها...');

        $date = $this->option('date');
        $days = $this->option('days');
        $force = $this->option('force');

        if ($date) {
            // تولید برای تاریخ مشخص
            $this->generateForSpecificDate($date, $force);
        } elseif ($days) {
            // تولید برای چند روز آینده
            $this->generateForMultipleDays($days, $force);
        } else {
            // تولید برای فردا (پیش‌فرض)
            $this->generateForTomorrow($force);
        }

        $this->info('✅ تولید سفرها تکمیل شد!');
    }

    private function generateForSpecificDate($date, $force)
    {
        $this->info("📅 تولید سفرها برای تاریخ: {$date}");

        if ($force) {
            $deleted = $this->scheduleService->deleteGeneratedTripsForDate($date);
            $this->info("🗑️ حذف شد: {$deleted} سفر موجود");
        }

        $result = $this->scheduleService->generateTripsForDate($date);

        $this->displayResults($result);
    }

    private function generateForMultipleDays($days, $force)
    {
        $this->info("📅 تولید سفرها برای {$days} روز آینده");

        $startDate = Carbon::tomorrow();
        $endDate = $startDate->copy()->addDays($days - 1);

        if ($force) {
            $this->info("🗑️ حذف سفرهای موجود...");
            for ($i = 0; $i < $days; $i++) {
                $date = $startDate->copy()->addDays($i);
                $deleted = $this->scheduleService->deleteGeneratedTripsForDate($date);
                $this->info("حذف شد: {$deleted} سفر برای {$date->format('Y-m-d')}");
            }
        }

        $results = $this->scheduleService->generateTripsForDateRange(
            $startDate->format('Y-m-d'),
            $endDate->format('Y-m-d')
        );

        $this->displayMultipleResults($results);
    }

    private function generateForTomorrow($force)
    {
        $this->info("📅 تولید سفرها برای فردا");

        $tomorrow = Carbon::tomorrow()->format('Y-m-d');

        if ($force) {
            $deleted = $this->scheduleService->deleteGeneratedTripsForDate($tomorrow);
            $this->info("🗑️ حذف شد: {$deleted} سفر موجود");
        }

        $result = $this->scheduleService->generateTripsForDate($tomorrow);

        $this->displayResults($result);
    }

    private function displayResults($result)
    {
        $this->info("📊 نتایج:");
        $this->line("تاریخ: {$result['date']}");
        $this->line("تولید شده: {$result['generated_count']} سفر");
        $this->line("کل برنامه‌ها: {$result['total_schedules']}");

        if (!empty($result['errors'])) {
            $this->error("❌ خطاها:");
            foreach ($result['errors'] as $error) {
                $this->error("  - {$error}");
            }
        }
    }

    private function displayMultipleResults($results)
    {
        $totalGenerated = 0;
        $totalSchedules = 0;
        $totalErrors = 0;

        foreach ($results as $result) {
            $totalGenerated += $result['generated_count'];
            $totalSchedules += $result['total_schedules'];
            $totalErrors += count($result['errors']);
        }

        $this->info("📊 خلاصه نتایج:");
        $this->line("کل تولید شده: {$totalGenerated} سفر");
        $this->line("کل برنامه‌ها: {$totalSchedules}");
        $this->line("کل خطاها: {$totalErrors}");

        if ($totalErrors > 0) {
            $this->error("❌ برخی خطاها رخ داده است. لطفاً لاگ‌ها را بررسی کنید.");
        }
    }
}

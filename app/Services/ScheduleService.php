<?php

namespace App\Services;

use App\Models\TripSchedule;
use App\Models\Trip;
use App\Models\Vehicle;
use App\Models\Driver;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;

class ScheduleService
{
    /**
     * تولید خودکار سفرها بر اساس برنامه‌های تعریف شده
     */
    public function generateTripsForDate($date = null)
    {
        $date = $date ? Carbon::parse($date) : Carbon::tomorrow();
        $dayOfWeek = $date->dayOfWeek;

        Log::info("Generating trips for date: {$date->format('Y-m-d')} (Day: {$dayOfWeek})");

        // دریافت برنامه‌های فعال برای این روز
        $schedules = TripSchedule::active()
            ->forDay($dayOfWeek)
            ->validForDate($date)
            ->with(['operator', 'route', 'vehicleType', 'departureTerminal', 'arrivalTerminal'])
            ->get();

        $generatedCount = 0;
        $errors = [];

        foreach ($schedules as $schedule) {
            try {
                // بررسی اینکه آیا سفر قبلاً تولید شده یا نه
                $existingTrip = Trip::where('schedule_id', $schedule->id)
                    ->where('departure_date', $date->format('Y-m-d'))
                    ->first();

                if ($existingTrip) {
                    Log::info("Trip already exists for schedule {$schedule->id} on {$date->format('Y-m-d')}");
                    continue;
                }

                // تولید سفر جدید
                $trip = $this->createTripFromSchedule($schedule, $date);

                if ($trip) {
                    $generatedCount++;
                    Log::info("Generated trip {$trip->trip_code} for schedule {$schedule->id}");
                }

            } catch (\Exception $e) {
                $errors[] = "Error generating trip for schedule {$schedule->id}: " . $e->getMessage();
                Log::error("Error generating trip for schedule {$schedule->id}: " . $e->getMessage());
            }
        }

        return [
            'date' => $date->format('Y-m-d'),
            'generated_count' => $generatedCount,
            'total_schedules' => $schedules->count(),
            'errors' => $errors
        ];
    }

    /**
     * ایجاد سفر از برنامه
     */
    private function createTripFromSchedule(TripSchedule $schedule, Carbon $date)
    {
        // انتخاب وسیله نقلیه مناسب
        $vehicle = $this->selectAvailableVehicle($schedule);

        // انتخاب راننده مناسب
        $driver = $this->selectAvailableDriver($schedule);

        // محاسبه قیمت نهایی
        $finalPrice = $this->calculateFinalPrice($schedule);

        // ایجاد سفر
        $trip = Trip::create([
            'company_id' => $schedule->operator_id,
            'route_id' => $schedule->route_id,
            'schedule_id' => $schedule->id,
            'vehicle_id' => $vehicle?->id,
            'driver_id' => $driver?->id,
            'vehicle_type_id' => $schedule->vehicle_type_id,
            'departure_terminal_id' => $schedule->departure_terminal_id,
            'arrival_terminal_id' => $schedule->arrival_terminal_id,
            'departure_date' => $date->format('Y-m-d'),
            'departure_time' => $schedule->departure_time,
            'arrival_estimated_time' => $schedule->arrival_estimated_time,
            'base_fare' => $finalPrice,
            'commission_percent' => $schedule->commission_percent,
            'status' => 'draft',
            'trip_code' => $this->generateTripCode($schedule, $date),
            'notes' => $schedule->notes
        ]);

        return $trip;
    }

    /**
     * انتخاب وسیله نقلیه مناسب
     */
    private function selectAvailableVehicle(TripSchedule $schedule)
    {
        return Vehicle::where('company_id', $schedule->operator_id)
            ->where('vehicle_type_id', $schedule->vehicle_type_id)
            ->where('is_active', true)
            ->whereDoesntHave('trips', function($query) use ($schedule) {
                $query->where('departure_date', $schedule->departure_time)
                      ->where('status', '!=', 'cancelled');
            })
            ->first();
    }

    /**
     * انتخاب راننده مناسب
     */
    private function selectAvailableDriver(TripSchedule $schedule)
    {
        return Driver::where('company_id', $schedule->operator_id)
            ->where('is_active', true)
            ->whereDoesntHave('trips', function($query) use ($schedule) {
                $query->where('departure_date', $schedule->departure_time)
                      ->where('status', '!=', 'cancelled');
            })
            ->first();
    }

    /**
     * محاسبه قیمت نهایی
     */
    private function calculateFinalPrice(TripSchedule $schedule)
    {
        $basePrice = $schedule->base_price;

        // اعمال ضریب نوع وسیله
        if ($schedule->vehicleType) {
            $basePrice = $schedule->vehicleType->calculatePrice($basePrice);
        }

        return $basePrice;
    }

    /**
     * تولید کد سفر
     */
    private function generateTripCode(TripSchedule $schedule, Carbon $date)
    {
        $prefix = 'TRP';
        $dateCode = $date->format('Ymd');
        $scheduleCode = str_pad($schedule->id, 3, '0', STR_PAD_LEFT);
        $randomCode = strtoupper(substr(md5(uniqid()), 0, 3));

        return $prefix . $dateCode . $scheduleCode . $randomCode;
    }

    /**
     * تولید سفرها برای بازه زمانی
     */
    public function generateTripsForDateRange($startDate, $endDate)
    {
        $start = Carbon::parse($startDate);
        $end = Carbon::parse($endDate);

        $results = [];

        while ($start->lte($end)) {
            $result = $this->generateTripsForDate($start);
            $results[] = $result;
            $start->addDay();
        }

        return $results;
    }

    /**
     * حذف سفرهای تولید شده برای تاریخ مشخص
     */
    public function deleteGeneratedTripsForDate($date)
    {
        $date = Carbon::parse($date);

        $deletedCount = Trip::whereNotNull('schedule_id')
            ->where('departure_date', $date->format('Y-m-d'))
            ->where('status', 'draft')
            ->delete();

        Log::info("Deleted {$deletedCount} generated trips for date {$date->format('Y-m-d')}");

        return $deletedCount;
    }

    /**
     * بررسی وضعیت برنامه‌ها
     */
    public function getScheduleStatus()
    {
        $totalSchedules = TripSchedule::active()->count();
        $schedulesWithTrips = TripSchedule::active()
            ->whereHas('generatedTrips')
            ->count();

        $todayTrips = Trip::whereNotNull('schedule_id')
            ->where('departure_date', Carbon::today())
            ->count();

        $tomorrowTrips = Trip::whereNotNull('schedule_id')
            ->where('departure_date', Carbon::tomorrow())
            ->count();

        return [
            'total_schedules' => $totalSchedules,
            'schedules_with_trips' => $schedulesWithTrips,
            'today_trips' => $todayTrips,
            'tomorrow_trips' => $tomorrowTrips
        ];
    }
}

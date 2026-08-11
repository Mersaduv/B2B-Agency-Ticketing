<?php

namespace App\Services;

use App\Models\TripSchedule;
use App\Models\Trip;
use App\Models\Vehicle;
use App\Models\Driver;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class ScheduleService
{
    /**
     * تولید خودکار سفرها بر اساس برنامه‌های تعریف شده
     */
    public function generateTripsForDate($date = null, bool $markTemporary = false)
    {
        // تبدیل تاریخ به Carbon - می‌تواند string یا Carbon باشد
        if ($date === null) {
            $date = Carbon::tomorrow();
        } elseif (is_string($date)) {
            $date = Carbon::parse($date);
        } elseif (!$date instanceof Carbon) {
            $date = Carbon::parse($date);
        }

        $dayOfWeek = $date->dayOfWeek;

        Log::info("Generating trips for date: {$date->format('Y-m-d')} (Day: {$dayOfWeek})", [
            'date' => $date->format('Y-m-d'),
            'day_of_week' => $dayOfWeek,
            'day_name' => $date->format('l')
        ]);

        // دریافت برنامه‌های فعال برای این روز
        $schedules = TripSchedule::active()
            ->forDay($dayOfWeek)
            ->validForDate($date)
            ->with(['operator', 'route', 'vehicleType', 'departureTerminal', 'arrivalTerminal'])
            ->get();

        Log::info("Found schedules for date", [
            'date' => $date->format('Y-m-d'),
            'day_of_week' => $dayOfWeek,
            'schedules_count' => $schedules->count(),
            'schedule_ids' => $schedules->pluck('id')->toArray()
        ]);

        $generatedCount = 0;
        $errors = [];

        foreach ($schedules as $schedule) {
            try {
                Log::info("Processing schedule", [
                    'schedule_id' => $schedule->id,
                    'days_of_week' => $schedule->days_of_week,
                    'valid_from' => $schedule->valid_from,
                    'valid_until' => $schedule->valid_until,
                    'is_active' => $schedule->is_active
                ]);

                // بررسی exception_dates - اگر تاریخ در لیست استثناء‌ها باشد، سفر تولید نشود
                $customSchedule = $schedule->custom_schedule ?? [];
                $exceptionDates = $customSchedule['exception_dates'] ?? [];
                $dateStr = $date->format('Y-m-d');

                if (!empty($exceptionDates) && in_array($dateStr, $exceptionDates)) {
                    Log::info("Skipping trip generation for schedule {$schedule->id} on {$dateStr} - date is in exception list");
                    continue;
                }

                // بررسی اینکه آیا سفر قبلاً تولید شده یا نه
                // CRITICAL FIX: Check for existing trips more strictly to prevent duplicates
                // Check ALL trips regardless of status to prevent duplicates
                // Use whereRaw for absolute certainty in date comparison
                $dateString = $date->format('Y-m-d');

                // CRITICAL FIX: Use multiple methods to ensure we find existing trips
                // Method 1: Direct date comparison
                $existingTrip = Trip::where('schedule_id', $schedule->id)
                    ->whereRaw("DATE(departure_date) = ?", [$dateString])
                    ->first();

                // Method 2: If not found, try with Carbon date comparison (fallback)
                if (!$existingTrip) {
                    $existingTrip = Trip::where('schedule_id', $schedule->id)
                        ->whereDate('departure_date', $date->toDateString())
                        ->first();
                }

                if ($existingTrip) {
                    // اگر سفر لغو شده باشد، آن را دوباره فعال می‌کنیم (مگر اینکه در exception_dates باشد)
                    if ($existingTrip->status === 'cancelled') {
                        Log::info("Found cancelled trip for schedule {$schedule->id} on {$dateString} - reactivating it", [
                            'trip_id' => $existingTrip->id,
                            'current_status' => $existingTrip->status
                        ]);
                        $existingTrip->update([
                            'status' => 'scheduled',
                            'is_active' => true
                        ]);
                        // اگر صندلی‌ها وجود ندارند، باید ایجاد شوند
                        if ($existingTrip->tripSeats()->count() === 0) {
                            // اگر سفر الگو وجود دارد، صندلی‌ها را از آن کپی می‌کنیم
                            $templateTrip = Trip::where('schedule_id', $schedule->id)
                                ->where('id', '!=', $existingTrip->id)
                                ->orderBy('created_at', 'asc')
                                ->first();

                            if ($templateTrip && $templateTrip->tripSeats()->count() > 0) {
                                $this->copySeatsFromTemplate($existingTrip, $templateTrip);
                                Log::info("Copied seats from template trip for reactivated trip", [
                                    'trip_id' => $existingTrip->id,
                                    'template_trip_id' => $templateTrip->id,
                                ]);
                            } else {
                                // TripObserver باید صندلی‌ها را ایجاد کند، اما برای اطمینان
                                Log::info("Trip has no seats and no template - seats should be created by TripObserver");
                            }
                        }
                        $generatedCount++; // Count reactivated trips
                    } else {
                        if (!$markTemporary) {
                            $this->markTripAsPermanent($existingTrip);
                        }
                        Log::info("Trip already exists for schedule {$schedule->id} on {$dateString} - skipping generation", [
                            'trip_id' => $existingTrip->id,
                            'status' => $existingTrip->status,
                            'is_active' => $existingTrip->is_active,
                            'departure_date' => $existingTrip->departure_date,
                            'trip_code' => $existingTrip->trip_code,
                            'date_string' => $dateString,
                            'trip_departure_date' => $existingTrip->departure_date instanceof \Carbon\Carbon
                                ? $existingTrip->departure_date->format('Y-m-d')
                                : $existingTrip->departure_date
                        ]);
                    }
                    continue; // Skip creating a new trip - IMPORTANT: This prevents duplicates
                }

                // تولید سفر جدید
                $trip = $this->createTripFromSchedule($schedule, $date, $markTemporary);

                if ($trip) {
                    $generatedCount++;
                    Log::info("Generated trip {$trip->trip_code} for schedule {$schedule->id}", [
                        'trip_id' => $trip->id,
                        'trip_code' => $trip->trip_code,
                        'departure_date' => $trip->departure_date,
                        'status' => $trip->status,
                        'is_active' => $trip->is_active
                    ]);
                } else {
                    Log::warning("Failed to create trip for schedule {$schedule->id}");
                }

            } catch (\Exception $e) {
                $errors[] = "Error generating trip for schedule {$schedule->id}: " . $e->getMessage();
                Log::error("Error generating trip for schedule {$schedule->id}: " . $e->getMessage(), [
                    'schedule_id' => $schedule->id,
                    'date' => $date->format('Y-m-d'),
                    'trace' => $e->getTraceAsString()
                ]);
            }
        }

        Log::info("Trip generation completed", [
            'date' => $date->format('Y-m-d'),
            'generated_count' => $generatedCount,
            'total_schedules' => $schedules->count(),
            'errors_count' => count($errors)
        ]);

        return [
            'date' => $date->format('Y-m-d'),
            'generated_count' => $generatedCount,
            'total_schedules' => $schedules->count(),
            'errors' => $errors
        ];
    }

    public function generateTripForSchedule(TripSchedule $schedule, $date, bool $markTemporary = false)
    {
        if ($date === null) {
            $date = Carbon::tomorrow();
        } elseif (is_string($date)) {
            $date = Carbon::parse($date);
        } elseif (!$date instanceof Carbon) {
            $date = Carbon::parse($date);
        }

        if (!$schedule->isActiveForDate($date)) {
            throw new \RuntimeException('این برنامه برای تاریخ انتخابی فعال نیست.');
        }

        $dateString = $date->format('Y-m-d');

        $existingTrip = Trip::where('schedule_id', $schedule->id)
            ->whereRaw("DATE(departure_date) = ?", [$dateString])
            ->first();

        if (!$existingTrip) {
            $existingTrip = Trip::where('schedule_id', $schedule->id)
                ->whereDate('departure_date', $dateString)
                ->first();
        }

        if ($existingTrip) {
            if ($existingTrip->status === 'cancelled') {
                $existingTrip->update([
                    'status' => 'scheduled',
                    'is_active' => true
                ]);

                if ($existingTrip->tripSeats()->count() === 0) {
                    $templateTrip = Trip::where('schedule_id', $schedule->id)
                        ->where('id', '!=', $existingTrip->id)
                        ->orderBy('created_at', 'asc')
                        ->first();

                    if ($templateTrip && $templateTrip->tripSeats()->count() > 0) {
                        $this->copySeatsFromTemplate($existingTrip, $templateTrip);
                    }
                }

                return $existingTrip;
            }

            if (!$markTemporary) {
                $this->markTripAsPermanent($existingTrip);
            }

            return $existingTrip;
        }

        return $this->createTripFromSchedule($schedule, $date, $markTemporary);
    }

    /**
     * ایجاد سفر از برنامه
     */
    private function createTripFromSchedule(TripSchedule $schedule, Carbon $date, bool $markTemporary = false)
    {
        // انتخاب وسیله نقلیه مناسب
        $vehicle = $this->selectAvailableVehicle($schedule, $date);

        // انتخاب راننده مناسب
        $driver = $this->selectAvailableDriver($schedule, $date);

        // محاسبه قیمت نهایی
        $finalPrice = $this->calculateFinalPrice($schedule);

        // تعیین تعداد صندلی‌ها از vehicle_type یا مقدار پیش‌فرض
        // برای اطمینان از یکسان بودن total_seats برای همه سفرهای همیشگی با schedule_id یکسان
        $totalSeats = 25; // پیش‌فرض
        $vehicleTypeName = null;

        // ابتدا بررسی می‌کنیم که آیا سفر دیگری با همین schedule_id وجود دارد یا نه
        // اگر وجود دارد، از آن به عنوان الگو استفاده می‌کنیم
        $existingTripWithSameSchedule = Trip::where('schedule_id', $schedule->id)
            ->orderBy('created_at', 'asc')
            ->first();

        if ($existingTripWithSameSchedule) {
            // استفاده از total_seats اولین سفر موجود
            $totalSeats = $existingTripWithSameSchedule->total_seats;
            // همچنین bus_type را از سفر موجود می‌گیریم
            $busType = $existingTripWithSameSchedule->bus_type ?? ($schedule->vehicleType ? $schedule->vehicleType->name : 'Regular');
            $vehicleTypeName = $busType;
            Log::info("Using total_seats from existing trip", [
                'schedule_id' => $schedule->id,
                'existing_trip_id' => $existingTripWithSameSchedule->id,
                'total_seats' => $totalSeats,
                'bus_type' => $busType,
            ]);
        } elseif ($schedule->vehicleType) {
            // اگر سفر موجودی نیست، از vehicleType استفاده می‌کنیم
            $totalSeats = $schedule->vehicleType->max_capacity ?? $schedule->vehicleType->min_capacity ?? 25;
            $vehicleTypeName = $schedule->vehicleType->name;
            Log::info("Using total_seats from vehicleType", [
                'schedule_id' => $schedule->id,
                'vehicle_type_id' => $schedule->vehicle_type_id,
                'total_seats' => $totalSeats,
            ]);
        }

        // تعیین bus_number و bus_type
        $busNumber = $vehicle?->bus_number ?? 'TBD'; // TBD = To Be Determined
        if (!isset($busType)) {
            $busType = $vehicleTypeName ?? 'Regular';
        }

        $metadata = $schedule->trip_metadata ?? [];
        if (!is_array($metadata)) {
            $metadata = (array) $metadata;
        }

        if ($markTemporary) {
            $metadata['generated_for_search'] = true;
            $metadata['generated_at'] = Carbon::now()->toIso8601String();
        }

        $applyOverrides = function (array $attributes, array $overrides) {
            foreach ($overrides as $key => $value) {
                if ($value !== null) {
                    $attributes[$key] = $value;
                }
            }

            return $attributes;
        };

        // ایجاد سفر - سفرهای همیشگی باید با status 'scheduled' و is_active = true ایجاد شوند
        // تا در جستجو برای بلیط نمایش داده شوند
        // توجه: vehicle_id و driver_id اختیاری هستند و می‌توانند بعداً تنظیم شوند
        $tripAttributes = [
            'company_id' => $schedule->operator_id,
            'route_id' => $schedule->route_id,
            'schedule_id' => $schedule->id,
            'vehicle_id' => $vehicle?->id, // اختیاری - می‌تواند بعداً تنظیم شود
            'driver_id' => $driver?->id, // اختیاری - می‌تواند بعداً تنظیم شود
            'vehicle_type_id' => $schedule->vehicle_type_id,
            'departure_terminal_id' => $schedule->departure_terminal_id,
            'arrival_terminal_id' => $schedule->arrival_terminal_id,
            'departure_date' => $date->format('Y-m-d'),
            'departure_time' => $schedule->departure_time,
            'arrival_time' => $schedule->arrival_estimated_time, // استفاده از arrival_estimated_time به عنوان arrival_time
            'bus_number' => $busNumber, // الزامی - از vehicle یا مقدار پیش‌فرض
            'bus_type' => $busType, // الزامی - از vehicleType
            'base_price' => $finalPrice,
            'price' => $finalPrice,
            'agent_commission_percent' => $schedule->commission_percent ?? 0,
            'total_seats' => $totalSeats,
            'available_seats' => $totalSeats, // در ابتدا همه صندلی‌ها خالی هستند
            'status' => 'scheduled', // باید 'scheduled' باشد تا در جستجو نمایش داده شود
            'is_active' => true, // باید فعال باشد
            'booking_starts_at' => Carbon::now(), // شروع رزرو از الان
            'booking_ends_at' => $date->copy()->setTimeFromTimeString($schedule->departure_time)->subHour(), // پایان رزرو تا یک ساعت قبل از حرکت
            'trip_code' => $this->generateTripCode($schedule, $date),
            'notes_internal' => $schedule->notes,
            'trip_metadata' => $metadata,
        ];

        // مقادیر پیش‌فرض
        $defaults = [
            'trip_type' => 'one_way',
            'base_price' => $finalPrice,
            'price' => $finalPrice,
            'agent_commission_percent' => $schedule->commission_percent ?? 0,
            'is_online_booking' => true,
            'is_agency_booking' => true,
            'allow_cancellation' => true,
            'cancellation_hours' => 24,
        ];

        $tripAttributes = $applyOverrides($tripAttributes, $defaults);

        // اگر سفر الگو وجود داشته باشد، تنظیمات آن را اعمال می‌کنیم
        if ($existingTripWithSameSchedule) {
            $templateOverrides = [
                'trip_type' => $existingTripWithSameSchedule->trip_type ?? null,
                'trip_title' => $existingTripWithSameSchedule->trip_title,
                'notes_internal' => $existingTripWithSameSchedule->notes_internal,
                'notes_public' => $existingTripWithSameSchedule->notes_public,
                'refund_rules' => $existingTripWithSameSchedule->refund_rules,
                'base_price' => $existingTripWithSameSchedule->base_price,
                'price' => $existingTripWithSameSchedule->price,
                'agent_commission_percent' => $existingTripWithSameSchedule->agent_commission_percent,
                'tax_percentage' => $existingTripWithSameSchedule->tax_percentage,
                'child_price' => $existingTripWithSameSchedule->child_price,
                'senior_price' => $existingTripWithSameSchedule->senior_price,
                'student_price' => $existingTripWithSameSchedule->student_price,
                'is_online_booking' => $existingTripWithSameSchedule->is_online_booking,
                'is_agency_booking' => $existingTripWithSameSchedule->is_agency_booking,
                'allow_cancellation' => $existingTripWithSameSchedule->allow_cancellation,
                'cancellation_hours' => $existingTripWithSameSchedule->cancellation_hours,
                'trip_metadata' => $existingTripWithSameSchedule->trip_metadata,
            ];

            $tripAttributes = $applyOverrides($tripAttributes, $templateOverrides);
        }

        // Create trip without triggering observer if we're copying seats from template
        // Otherwise, let observer create standard seats
        if ($existingTripWithSameSchedule && $existingTripWithSameSchedule->tripSeats()->count() > 0) {
            $trip = Trip::withoutEvents(function () use ($tripAttributes) {
                return Trip::create($tripAttributes);
            });
        } else {
            $trip = Trip::create($tripAttributes);
        }

        Log::info("Trip created successfully", [
            'trip_id' => $trip->id,
            'schedule_id' => $schedule->id,
            'vehicle_id' => $vehicle?->id,
            'driver_id' => $driver?->id,
            'vehicle_type_name' => $vehicleTypeName
        ]);

        // Copy seats from template trip (existing trip with same schedule_id) to preserve VIP/accessible seat configurations
        if ($existingTripWithSameSchedule) {
            $this->copySeatsFromTemplate($trip, $existingTripWithSameSchedule);
        } else {
            // If no template exists, create seats using TripObserver (will create standard seats)
            // TripObserver will be triggered automatically
        }

        return $trip;
    }

    /**
     * کپی صندلی‌ها از سفر الگو به سفر جدید
     * این کار تنظیمات VIP و accessible صندلی‌ها را حفظ می‌کند
     */
    private function copySeatsFromTemplate(Trip $newTrip, Trip $templateTrip): void
    {
        // دریافت صندلی‌های سفر الگو
        $templateSeats = $templateTrip->tripSeats()->orderBy('seat_no')->get();

        if ($templateSeats->isEmpty()) {
            Log::warning("Template trip has no seats, seats will be created by TripObserver", [
                'template_trip_id' => $templateTrip->id,
                'new_trip_id' => $newTrip->id,
            ]);
            return;
        }

        Log::info("Copying seats from template trip to new trip", [
            'template_trip_id' => $templateTrip->id,
            'new_trip_id' => $newTrip->id,
            'seats_count' => $templateSeats->count(),
        ]);

        // کپی هر صندلی با حفظ تمام تنظیمات (VIP, accessible, blocked, قیمت سفارشی)
        foreach ($templateSeats as $templateSeat) {
            $templateMetadata = $templateSeat->seat_metadata ?? [];

            // کپی کامل metadata از template (VIP, accessible, قیمت سفارشی، و غیره)
            $seatMetadata = [
                'type' => $templateMetadata['type'] ?? 'standard',
                'position' => $templateMetadata['position'] ?? 'middle',
                'row' => $templateMetadata['row'] ?? 1,
                'column' => $templateMetadata['column'] ?? $templateSeat->seat_no,
                // حفظ قیمت سفارشی از template (اگر وجود دارد)، در غیر این صورت از base_price استفاده می‌کنیم
                'price' => isset($templateMetadata['price'])
                    ? (float) $templateMetadata['price']
                    : ($newTrip->base_price ?? 0),
                'accessible' => $templateMetadata['accessible'] ?? false,
                'power_outlet' => $templateMetadata['power_outlet'] ?? false,
                'wifi' => $templateMetadata['wifi'] ?? false,
                'amenities' => $templateMetadata['amenities'] ?? [],
            ];

            // کپی وضعیت صندلی: اگر در template مسدود شده باشد، در سفر جدید هم مسدود می‌شود
            // اما وضعیت‌های hold, paid, booked همیشه به free تبدیل می‌شوند
            $seatStatus = 'free';
            if ($templateSeat->status === 'blocked') {
                $seatStatus = 'blocked';
            }

            \App\Models\TripSeat::create([
                'trip_id' => $newTrip->id,
                'seat_no' => $templateSeat->seat_no,
                'status' => $seatStatus,
                'seat_metadata' => $seatMetadata,
            ]);
        }

        Log::info("Successfully copied seats from template trip", [
            'template_trip_id' => $templateTrip->id,
            'new_trip_id' => $newTrip->id,
            'seats_copied' => $templateSeats->count(),
        ]);
    }

    /**
     * انتخاب وسیله نقلیه مناسب
     */
    private function selectAvailableVehicle(TripSchedule $schedule, Carbon $date)
    {
        // دریافت نام نوع وسیله از vehicleType
        $vehicleTypeName = $schedule->vehicleType ? $schedule->vehicleType->name : null;

        if (!$vehicleTypeName) {
            Log::warning("No vehicle type found for schedule {$schedule->id}");
            return null;
        }

        // جستجوی وسیله نقلیه بر اساس bus_type (نه vehicle_type_id که وجود ندارد)
        return Vehicle::where('company_id', $schedule->operator_id)
            ->where('bus_type', $vehicleTypeName)
            ->where('status', 'active') // استفاده از status به جای is_active
            ->whereDoesntHave('trips', function($query) use ($date) {
                // بررسی اینکه آیا وسیله در این تاریخ استفاده شده است یا نه
                $query->whereDate('departure_date', $date->format('Y-m-d'))
                      ->where('status', '!=', 'cancelled');
            })
            ->first();
    }

    /**
     * انتخاب راننده مناسب
     */
    private function selectAvailableDriver(TripSchedule $schedule, Carbon $date)
    {
        return Driver::where('company_id', $schedule->operator_id)
            ->where('status', 'active') // استفاده از status به جای is_active
            ->whereDoesntHave('trips', function($query) use ($date) {
                // بررسی اینکه آیا راننده در این تاریخ استفاده شده است یا نه
                $query->whereDate('departure_date', $date->format('Y-m-d'))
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
     * حذف سفرهای موقتی که برای جستجو تولید شده‌اند و استفاده نشده‌اند
     */
    public function cleanupTemporaryTrips(int $olderThanMinutes = 60): int
    {
        $threshold = Carbon::now()->subMinutes($olderThanMinutes)->toIso8601String();
        $deleted = 0;

        Trip::query()
            ->whereNotNull('schedule_id')
            ->whereRaw("JSON_EXTRACT(COALESCE(trip_metadata, JSON_OBJECT()), '$.generated_for_search') = true")
            ->where(function ($query) use ($threshold) {
                $query->whereNull('trip_metadata->generated_at')
                    ->orWhere('trip_metadata->generated_at', '<=', $threshold);
            })
            ->whereDoesntHave('bookings')
            ->whereDoesntHave('bookingHolds')
            ->whereDoesntHave('manifests')
            ->orderBy('id')
            ->chunkById(100, function ($trips) use (&$deleted) {
                foreach ($trips as $trip) {
                    DB::transaction(function () use ($trip, &$deleted) {
                        $trip->manifests()->delete();
                        $trip->bookingHolds()->delete();
                        $trip->bookings()->delete();
                        $trip->tripSeats()->delete();
                        $trip->seats()->delete();

                        $trip->delete();
                        $deleted++;
                    });
                }
            });

        if ($deleted > 0) {
            Log::info('Temporary search-generated trips cleaned up', [
                'deleted_count' => $deleted,
                'threshold_minutes' => $olderThanMinutes,
            ]);
        }

        return $deleted;
    }

    /**
     * حذف پرچم موقتی از سفر زمانی که واقعاً استفاده می‌شود
     */
    public function markTripAsPermanent(Trip $trip): void
    {
        $metadata = $trip->trip_metadata ?? [];

        if (!is_array($metadata)) {
            $metadata = (array) $metadata;
        }

        if (!empty($metadata['generated_for_search'])) {
            unset($metadata['generated_for_search'], $metadata['generated_at']);
            $trip->trip_metadata = $metadata;
            $trip->save();

            Log::info('Marked temporary trip as permanent', [
                'trip_id' => $trip->id,
                'schedule_id' => $trip->schedule_id,
            ]);
        }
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

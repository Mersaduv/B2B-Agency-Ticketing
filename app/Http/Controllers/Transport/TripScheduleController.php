<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\TripSchedule;
use App\Models\Route;
use App\Models\VehicleType;
use App\Models\Terminal;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class TripScheduleController extends Controller
{
    public function index()
    {
        $companyId = auth()->user()->company_id;

        $schedules = TripSchedule::where('operator_id', $companyId)
            ->with([
                'route.originCity',
                'route.destinationCity',
                'vehicleType',
                'departureTerminal.city',
                'arrivalTerminal.city'
            ])
            ->orderBy('created_at', 'desc')
            ->paginate(15);

        return Inertia::render('Transport/Schedules/Index', [
            'schedules' => $schedules
        ]);
    }

    public function create()
    {
        return Inertia::render('Transport/Schedules/Create', $this->formOptions());
    }

    public function store(Request $request)
    {
        $data = $this->validatedSchedule($request);

        TripSchedule::create(array_merge($data, [
            'operator_id' => auth()->user()->company_id,
            'is_active' => true,
        ]));

        return redirect()->route('transport.schedules.index')
            ->with('success', 'برنامه سفر با موفقیت ایجاد شد.');
    }

    public function show(TripSchedule $schedule)
    {
        $this->authorizeCompany($schedule);

        $schedule->load([
            'route.originCity',
            'route.destinationCity',
            'vehicleType',
            'departureTerminal.city',
            'arrivalTerminal.city',
            'generatedTrips' => function ($query) {
                $query->with(['route.originCity', 'route.destinationCity'])
                    ->orderBy('departure_date', 'desc')
                    ->limit(20);
            }
        ]);

        return Inertia::render('Transport/Schedules/Show', [
            'schedule' => $schedule,
        ]);
    }

    public function edit(TripSchedule $schedule)
    {
        $this->authorizeCompany($schedule);

        $schedule->load([
            'route.originCity',
            'route.destinationCity',
            'vehicleType',
            'departureTerminal.city',
            'arrivalTerminal.city'
        ]);

        $schedule->departure_time = $this->normalizeTime($schedule->departure_time);
        $schedule->arrival_estimated_time = $this->normalizeTime($schedule->arrival_estimated_time);

        return Inertia::render('Transport/Schedules/Edit', array_merge($this->formOptions(), [
            'schedule' => $schedule,
        ]));
    }

    public function update(Request $request, TripSchedule $schedule)
    {
        $this->authorizeCompany($schedule);

        $schedule->update($this->validatedSchedule($request, true));

        return redirect()->route('transport.schedules.index')
            ->with('success', 'برنامه سفر با موفقیت به‌روزرسانی شد.');
    }

    public function destroy(TripSchedule $schedule)
    {
        $this->authorizeCompany($schedule);

        if ($schedule->generatedTrips()->exists()) {
            return redirect()->back()
                ->with('error', 'نمی‌توانید برنامه‌ای که سفرهای تولید شده دارد را حذف کنید.');
        }

        $schedule->delete();

        return redirect()->route('transport.schedules.index')
            ->with('success', 'برنامه سفر با موفقیت حذف شد.');
    }

    public function toggleStatus(TripSchedule $schedule)
    {
        $this->authorizeCompany($schedule);

        $schedule->update([
            'is_active' => ! $schedule->is_active
        ]);

        $status = $schedule->is_active ? 'فعال' : 'غیرفعال';

        return redirect()->back()
            ->with('success', "برنامه سفر {$status} شد.");
    }

    public function generateTrips(Request $request, TripSchedule $schedule)
    {
        $this->authorizeCompany($schedule);

        $request->validate([
            'date' => 'required|date|after_or_equal:today'
        ]);

        $date = $request->date;

        if (! $schedule->isActiveForDate($date)) {
            return redirect()->back()
                ->with('error', 'این برنامه برای تاریخ انتخابی فعال نیست (روز هفته یا بازه اعتبار).');
        }

        if ($schedule->generatedTrips()->whereDate('departure_date', $date)->exists()) {
            return redirect()->back()
                ->with('error', "برای تاریخ {$date} قبلاً سفر ساخته شده است.");
        }

        $trip = $schedule->generateTripForDate($date);

        if ($trip) {
            return redirect()->back()
                ->with('success', "سفر برای تاریخ {$date} با موفقیت تولید شد.");
        }

        return redirect()->back()
            ->with('error', 'خطا در تولید سفر. لطفاً دوباره تلاش کنید.');
    }

    private function authorizeCompany(TripSchedule $schedule): void
    {
        if ($schedule->operator_id !== auth()->user()->company_id) {
            abort(403, 'شما دسترسی به این برنامه ندارید.');
        }
    }

    private function formOptions(): array
    {
        $companyId = auth()->user()->company_id;

        return [
            'routes' => Route::where('company_id', $companyId)
                ->with(['originCity', 'destinationCity'])
                ->active()
                ->get(),
            'vehicleTypes' => VehicleType::active()->get(),
            'terminals' => Terminal::byCompany($companyId)
                ->active()
                ->with('city')
                ->orderBy('name')
                ->get(),
        ];
    }

    private function validatedSchedule(Request $request, bool $updating = false): array
    {
        $request->merge([
            'departure_time' => $this->normalizeTime($request->departure_time),
            'arrival_estimated_time' => $this->normalizeTime($request->arrival_estimated_time),
        ]);

        $companyId = auth()->user()->company_id;

        $rules = [
            'route_id' => 'required|exists:routes,id',
            'vehicle_type_id' => 'required|exists:vehicle_types,id',
            'departure_terminal_id' => 'required|exists:terminals,id|different:arrival_terminal_id',
            'arrival_terminal_id' => 'required|exists:terminals,id',
            'departure_time' => 'required|date_format:H:i',
            'arrival_estimated_time' => 'nullable|date_format:H:i',
            'days_of_week' => 'required|array|min:1',
            'days_of_week.*' => 'integer|between:0,6',
            'recurrence_type' => 'required|in:daily,weekly,custom',
            'base_price' => 'required|numeric|min:0',
            'commission_percent' => 'nullable|numeric|min:0|max:100',
            'notes' => 'nullable|string|max:1000',
            'valid_from' => 'nullable|date',
            'valid_until' => 'nullable|date|after_or_equal:valid_from',
        ];

        if ($updating) {
            $rules['is_active'] = 'boolean';
        }

        $data = $request->validate($rules, [
            'departure_terminal_id.different' => 'ترمینال مبدأ و مقصد نباید یکسان باشند.',
            'days_of_week.required' => 'حداقل یک روز هفته را انتخاب کنید.',
        ]);

        Route::where('company_id', $companyId)->findOrFail($data['route_id']);

        $ownedTerminals = Terminal::byCompany($companyId)
            ->whereIn('id', [$data['departure_terminal_id'], $data['arrival_terminal_id']])
            ->pluck('id');

        if (
            ! $ownedTerminals->contains((int) $data['departure_terminal_id']) ||
            ! $ownedTerminals->contains((int) $data['arrival_terminal_id'])
        ) {
            throw ValidationException::withMessages([
                'departure_terminal_id' => 'ترمینال انتخابی متعلق به شرکت شما نیست.',
            ]);
        }

        $data['days_of_week'] = array_map('intval', $data['days_of_week']);

        if ($data['recurrence_type'] === 'daily') {
            $data['days_of_week'] = [0, 1, 2, 3, 4, 5, 6];
        }

        $data['commission_percent'] = $data['commission_percent'] ?? 0;

        return $data;
    }

    private function normalizeTime(?string $time): ?string
    {
        if (! $time) {
            return null;
        }

        return substr($time, 0, 5);
    }
}

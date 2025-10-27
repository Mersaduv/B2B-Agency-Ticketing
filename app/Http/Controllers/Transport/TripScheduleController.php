<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\TripSchedule;
use App\Models\Route;
use App\Models\VehicleType;
use App\Models\Terminal;
use App\Models\City;
use Illuminate\Http\Request;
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
        $companyId = auth()->user()->company_id;

        $routes = Route::where('company_id', $companyId)
            ->with(['originCity', 'destinationCity'])
            ->active()
            ->get();

        $vehicleTypes = VehicleType::active()->get();

        $cities = City::active()->get();

        $terminals = Terminal::with('city')
            ->active()
            ->get();

        return Inertia::render('Transport/Schedules/Create', [
            'routes' => $routes,
            'vehicleTypes' => $vehicleTypes,
            'cities' => $cities,
            'terminals' => $terminals
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'route_id' => 'required|exists:routes,id',
            'vehicle_type_id' => 'required|exists:vehicle_types,id',
            'departure_terminal_id' => 'required|exists:terminals,id',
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
            'valid_until' => 'nullable|date|after:valid_from'
        ]);

        $schedule = TripSchedule::create([
            'operator_id' => auth()->user()->company_id,
            'route_id' => $request->route_id,
            'vehicle_type_id' => $request->vehicle_type_id,
            'departure_terminal_id' => $request->departure_terminal_id,
            'arrival_terminal_id' => $request->arrival_terminal_id,
            'departure_time' => $request->departure_time,
            'arrival_estimated_time' => $request->arrival_estimated_time,
            'days_of_week' => $request->days_of_week,
            'recurrence_type' => $request->recurrence_type,
            'base_price' => $request->base_price,
            'commission_percent' => $request->commission_percent ?? 0,
            'notes' => $request->notes,
            'valid_from' => $request->valid_from,
            'valid_until' => $request->valid_until
        ]);

        return redirect()->route('transport.schedules.index')
            ->with('success', 'برنامه سفر با موفقیت ایجاد شد.');
    }

    public function show(TripSchedule $schedule)
    {
        $schedule->load([
            'route.originCity',
            'route.destinationCity',
            'vehicleType',
            'departureTerminal.city',
            'arrivalTerminal.city',
            'generatedTrips' => function($query) {
                $query->orderBy('departure_date', 'desc')->limit(10);
            }
        ]);

        return Inertia::render('Transport/Schedules/Show', [
            'schedule' => $schedule
        ]);
    }

    public function edit(TripSchedule $schedule)
    {
        $companyId = auth()->user()->company_id;

        if ($schedule->operator_id !== $companyId) {
            abort(403, 'شما دسترسی به این برنامه ندارید.');
        }

        $routes = Route::where('company_id', $companyId)
            ->with(['originCity', 'destinationCity'])
            ->active()
            ->get();

        $vehicleTypes = VehicleType::active()->get();

        $cities = City::active()->get();

        $terminals = Terminal::with('city')
            ->active()
            ->get();

        $schedule->load([
            'route.originCity',
            'route.destinationCity',
            'vehicleType',
            'departureTerminal.city',
            'arrivalTerminal.city'
        ]);

        return Inertia::render('Transport/Schedules/Edit', [
            'schedule' => $schedule,
            'routes' => $routes,
            'vehicleTypes' => $vehicleTypes,
            'cities' => $cities,
            'terminals' => $terminals
        ]);
    }

    public function update(Request $request, TripSchedule $schedule)
    {
        $companyId = auth()->user()->company_id;

        if ($schedule->operator_id !== $companyId) {
            abort(403, 'شما دسترسی به این برنامه ندارید.');
        }

        $request->validate([
            'route_id' => 'required|exists:routes,id',
            'vehicle_type_id' => 'required|exists:vehicle_types,id',
            'departure_terminal_id' => 'required|exists:terminals,id',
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
            'valid_until' => 'nullable|date|after:valid_from',
            'is_active' => 'boolean'
        ]);

        $schedule->update([
            'route_id' => $request->route_id,
            'vehicle_type_id' => $request->vehicle_type_id,
            'departure_terminal_id' => $request->departure_terminal_id,
            'arrival_terminal_id' => $request->arrival_terminal_id,
            'departure_time' => $request->departure_time,
            'arrival_estimated_time' => $request->arrival_estimated_time,
            'days_of_week' => $request->days_of_week,
            'recurrence_type' => $request->recurrence_type,
            'base_price' => $request->base_price,
            'commission_percent' => $request->commission_percent ?? 0,
            'notes' => $request->notes,
            'valid_from' => $request->valid_from,
            'valid_until' => $request->valid_until,
            'is_active' => $request->is_active ?? true
        ]);

        return redirect()->route('transport.schedules.index')
            ->with('success', 'برنامه سفر با موفقیت به‌روزرسانی شد.');
    }

    public function destroy(TripSchedule $schedule)
    {
        $companyId = auth()->user()->company_id;

        if ($schedule->operator_id !== $companyId) {
            abort(403, 'شما دسترسی به این برنامه ندارید.');
        }

        // بررسی اینکه آیا سفرهای تولید شده از این برنامه وجود دارد یا نه
        $hasGeneratedTrips = $schedule->generatedTrips()->exists();

        if ($hasGeneratedTrips) {
            return redirect()->back()
                ->with('error', 'نمی‌توانید برنامه‌ای که سفرهای تولید شده دارد را حذف کنید.');
        }

        $schedule->delete();

        return redirect()->route('transport.schedules.index')
            ->with('success', 'برنامه سفر با موفقیت حذف شد.');
    }

    public function toggleStatus(TripSchedule $schedule)
    {
        $companyId = auth()->user()->company_id;

        if ($schedule->operator_id !== $companyId) {
            abort(403, 'شما دسترسی به این برنامه ندارید.');
        }

        $schedule->update([
            'is_active' => !$schedule->is_active
        ]);

        $status = $schedule->is_active ? 'فعال' : 'غیرفعال';

        return redirect()->back()
            ->with('success', "برنامه سفر {$status} شد.");
    }

    public function generateTrips(Request $request, TripSchedule $schedule)
    {
        $companyId = auth()->user()->company_id;

        if ($schedule->operator_id !== $companyId) {
            abort(403, 'شما دسترسی به این برنامه ندارید.');
        }

        $request->validate([
            'date' => 'required|date|after_or_equal:today'
        ]);

        $date = $request->date;

        if (!$schedule->isActiveForDate($date)) {
            return redirect()->back()
                ->with('error', 'این برنامه برای تاریخ انتخابی فعال نیست.');
        }

        $trip = $schedule->generateTripForDate($date);

        if ($trip) {
            return redirect()->back()
                ->with('success', "سفر برای تاریخ {$date} با موفقیت تولید شد.");
        } else {
            return redirect()->back()
                ->with('error', 'خطا در تولید سفر. لطفاً دوباره تلاش کنید.');
        }
    }
}

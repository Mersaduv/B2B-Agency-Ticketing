<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Vehicle;
use App\Models\Driver;
use App\Models\Maintenance;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class FleetController extends Controller
{
    public function vehicles()
    {
        $vehicles = Vehicle::with(['company'])
            ->where('company_id', \Illuminate\Support\Facades\Auth::user()->company_id)
            ->get();

        // Load driver names for each vehicle
        $vehicles->map(function ($vehicle) {
            if ($vehicle->driver_ids) {
                $drivers = Driver::whereIn('id', $vehicle->driver_ids)->get();
                $vehicle->driver_name = $drivers->pluck('name')->join(' - ');
            }
            return $vehicle;
        });

        return Inertia::render('Transport/Fleet/Vehicles', [
            'vehicles' => $vehicles
        ]);
    }

    public function createVehicle()
    {
        $vehicleTypes = \App\Models\VehicleType::where('is_active', true)->get();
        $drivers = Driver::where('company_id', \Illuminate\Support\Facades\Auth::user()->company_id)
            ->where('status', 'active')
            ->get();

        return Inertia::render('Transport/Fleet/Create', [
            'vehicleTypes' => $vehicleTypes,
            'drivers' => $drivers
        ]);
    }

    public function storeVehicle(Request $request)
    {
        $request->validate([
            'bus_number' => 'required|string|max:50',
            'bus_type' => 'required|string|max:100',
            'model' => 'required|string|max:100',
            'year' => 'required|integer|min:1990|max:' . (date('Y') + 1),
            'seat_capacity' => 'required|integer|min:1|max:100',
            'features' => 'nullable|array',
            'driver_ids' => 'nullable|array',
            'driver_ids.*' => 'exists:drivers,id',
            'status' => 'required|in:active,maintenance,inactive',
            'notes' => 'nullable|string|max:1000',
        ]);

        Vehicle::create([
            'company_id' => \Illuminate\Support\Facades\Auth::user()->company_id,
            'bus_number' => $request->bus_number,
            'bus_type' => $request->bus_type,
            'model' => $request->model,
            'year' => $request->year,
            'seat_capacity' => $request->seat_capacity,
            'features' => $request->features ?? [],
            'driver_ids' => $request->driver_ids ?? [],
            'status' => $request->status,
        ]);

        return redirect()->route('transport.fleet.vehicles')
            ->with('success', 'اتوبوس با موفقیت اضافه شد.');
    }

    public function showVehicle(Vehicle $vehicle)
    {
        $vehicle->load(['maintenances', 'trips']);

        // Load drivers
        if ($vehicle->driver_ids) {
            $drivers = Driver::whereIn('id', $vehicle->driver_ids)->get();
            $vehicle->drivers = $drivers;
        }

        return Inertia::render('Transport/Fleet/ShowVehicle', [
            'vehicle' => $vehicle
        ]);
    }

    public function editVehicle(Vehicle $vehicle)
    {
        $vehicleTypes = \App\Models\VehicleType::where('is_active', true)->get();
        $drivers = Driver::where('company_id', \Illuminate\Support\Facades\Auth::user()->company_id)
            ->where('status', 'active')
            ->get();

        return Inertia::render('Transport/Fleet/Edit', [
            'vehicle' => $vehicle,
            'vehicleTypes' => $vehicleTypes,
            'drivers' => $drivers
        ]);
    }

    public function updateVehicle(Request $request, Vehicle $vehicle)
    {
        $request->validate([
            'bus_number' => 'required|string|max:50',
            'bus_type' => 'required|string|max:100',
            'model' => 'required|string|max:100',
            'year' => 'required|integer|min:1990|max:' . (date('Y') + 1),
            'seat_capacity' => 'required|integer|min:1|max:100',
            'features' => 'nullable|array',
            'driver_ids' => 'nullable|array',
            'driver_ids.*' => 'exists:drivers,id',
            'status' => 'required|in:active,maintenance,inactive',
        ]);

        $vehicle->update($request->all());

        return redirect()->route('transport.fleet.vehicles')
            ->with('success', 'اطلاعات اتوبوس با موفقیت به‌روزرسانی شد.');
    }

    public function destroyVehicle(Vehicle $vehicle)
    {
        $vehicle->delete();

        return redirect()->route('transport.fleet.vehicles')
            ->with('success', 'اتوبوس با موفقیت حذف شد.');
    }

    public function drivers()
    {
        $drivers = Driver::with(['company'])
            ->where('company_id', \Illuminate\Support\Facades\Auth::user()->company_id)
            ->orderBy('updated_at', 'desc')
            ->get();

        return Inertia::render('Transport/Fleet/Drivers', [
            'drivers' => $drivers
        ]);
    }

    public function createDriver()
    {
        return Inertia::render('Transport/Fleet/CreateDriver');
    }

    public function storeDriver(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'national_id' => 'nullable|string|max:50',
            'license_number' => 'required|string|max:100',
            'license_expiry' => 'required|date|after:today',
            'phone' => 'required|string|max:20',
            'email' => 'nullable|email|max:255',
            'address' => 'required|string|max:500',
            'experience_years' => 'required|integer|min:0|max:50',
            'status' => 'required|in:active,inactive',
            'notes' => 'nullable|string|max:1000',
        ]);

        Driver::create([
            'company_id' => \Illuminate\Support\Facades\Auth::user()->company_id,
            'name' => $request->name,
            'national_id' => $request->national_id,
            'license_number' => $request->license_number,
            'license_expiry' => $request->license_expiry,
            'phone' => $request->phone,
            'email' => $request->email,
            'address' => $request->address,
            'experience_years' => $request->experience_years,
            'status' => $request->status,
            'notes' => $request->notes,
        ]);

        return redirect()->route('transport.fleet.drivers')
            ->with('success', 'راننده با موفقیت اضافه شد.');
    }

    public function editDriver(Driver $driver)
    {
        return Inertia::render('Transport/Fleet/EditDriver', [
            'driver' => $driver
        ]);
    }

    public function updateDriver(Request $request, Driver $driver)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'national_id' => 'nullable|string|max:50',
            'license_number' => 'required|string|max:100',
            'license_expiry' => 'required|date|after:today',
            'phone' => 'required|string|max:20',
            'email' => 'nullable|email|max:255',
            'address' => 'required|string|max:500',
            'experience_years' => 'required|integer|min:0|max:50',
            'status' => 'required|in:active,inactive',
            'notes' => 'nullable|string|max:1000',
        ]);

        $driver->update($request->all());

        return redirect()->route('transport.fleet.drivers')
            ->with('success', 'اطلاعات راننده با موفقیت به‌روزرسانی شد.');
    }

    public function destroyDriver(Driver $driver)
    {
        $driver->delete();

        return redirect()->route('transport.fleet.drivers')
            ->with('success', 'راننده با موفقیت حذف شد.');
    }

    public function maintenance()
    {
        $maintenances = Maintenance::with(['vehicle'])
            ->whereHas('vehicle', function($query) {
                $query->where('company_id', \Illuminate\Support\Facades\Auth::user()->company_id);
            })
            ->orderBy('created_at', 'desc')
            ->get();

        $vehicles = Vehicle::where('company_id', Auth::user()->company_id)->get();

        return Inertia::render('Transport/Fleet/Maintenance', [
            'maintenances' => $maintenances,
            'vehicles' => $vehicles,
        ]);
    }

    public function storeMaintenance(Request $request)
    {
        $request->validate([
            'vehicle_id' => 'required|exists:vehicles,id',
            'type' => 'required|in:routine,repair,emergency',
            'description' => 'required|string|max:1000',
            'cost' => 'required|numeric|min:0',
            'date' => 'required|date',
            'next_service_date' => 'nullable|date|after:today',
        ]);

        Maintenance::create([
            'vehicle_id' => $request->vehicle_id,
            'type' => $request->type,
            'description' => $request->description,
            'cost' => $request->cost,
            'date' => $request->date,
            'next_service_date' => $request->next_service_date,
        ]);

        return redirect()->route('transport.fleet.maintenance')
            ->with('success', 'سرویس با موفقیت ثبت شد.');
    }
}

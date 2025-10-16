<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Vehicle;
use App\Models\Driver;
use App\Models\Maintenance;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FleetController extends Controller
{
    public function vehicles()
    {
        $vehicles = Vehicle::with(['driver', 'company'])
            ->where('company_id', auth()->user()->company_id)
            ->get();

        return Inertia::render('Transport/Fleet/Vehicles', [
            'vehicles' => $vehicles
        ]);
    }

    public function createVehicle()
    {
        return Inertia::render('Transport/Fleet/CreateVehicle');
    }

    public function storeVehicle(Request $request)
    {
        $request->validate([
            'bus_number' => 'required|string|max:50',
            'bus_type' => 'required|string|max:100',
            'model' => 'required|string|max:100',
            'year' => 'required|integer|min:1990|max:' . date('Y'),
            'seat_capacity' => 'required|integer|min:1|max:100',
            'features' => 'nullable|array',
            'status' => 'required|in:active,maintenance,inactive',
        ]);

        Vehicle::create([
            'company_id' => auth()->user()->company_id,
            'bus_number' => $request->bus_number,
            'bus_type' => $request->bus_type,
            'model' => $request->model,
            'year' => $request->year,
            'seat_capacity' => $request->seat_capacity,
            'features' => $request->features ?? [],
            'status' => $request->status,
        ]);

        return redirect()->route('transport.fleet.vehicles')
            ->with('success', 'اتوبوس با موفقیت اضافه شد.');
    }

    public function showVehicle(Vehicle $vehicle)
    {
        $vehicle->load(['driver', 'maintenances', 'trips']);

        return Inertia::render('Transport/Fleet/ShowVehicle', [
            'vehicle' => $vehicle
        ]);
    }

    public function editVehicle(Vehicle $vehicle)
    {
        return Inertia::render('Transport/Fleet/EditVehicle', [
            'vehicle' => $vehicle
        ]);
    }

    public function updateVehicle(Request $request, Vehicle $vehicle)
    {
        $request->validate([
            'bus_number' => 'required|string|max:50',
            'bus_type' => 'required|string|max:100',
            'model' => 'required|string|max:100',
            'year' => 'required|integer|min:1990|max:' . date('Y'),
            'seat_capacity' => 'required|integer|min:1|max:100',
            'features' => 'nullable|array',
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
            ->where('company_id', auth()->user()->company_id)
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
            'license_number' => 'required|string|max:100',
            'license_expiry' => 'required|date|after:today',
            'phone' => 'required|string|max:20',
            'email' => 'nullable|email|max:255',
            'address' => 'required|string|max:500',
            'experience_years' => 'required|integer|min:0|max:50',
            'status' => 'required|in:active,inactive',
        ]);

        Driver::create([
            'company_id' => auth()->user()->company_id,
            'name' => $request->name,
            'license_number' => $request->license_number,
            'license_expiry' => $request->license_expiry,
            'phone' => $request->phone,
            'email' => $request->email,
            'address' => $request->address,
            'experience_years' => $request->experience_years,
            'status' => $request->status,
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
            'license_number' => 'required|string|max:100',
            'license_expiry' => 'required|date|after:today',
            'phone' => 'required|string|max:20',
            'email' => 'nullable|email|max:255',
            'address' => 'required|string|max:500',
            'experience_years' => 'required|integer|min:0|max:50',
            'status' => 'required|in:active,inactive',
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
                $query->where('company_id', auth()->user()->company_id);
            })
            ->orderBy('created_at', 'desc')
            ->get();

        return Inertia::render('Transport/Fleet/Maintenance', [
            'maintenances' => $maintenances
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

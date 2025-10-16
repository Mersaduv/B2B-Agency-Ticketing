<?php

namespace App\Http\Controllers\Transport;

use App\Http\Controllers\Controller;
use App\Models\Route;
use App\Models\Stop;
use Illuminate\Http\Request;
use Inertia\Inertia;

class RouteController extends Controller
{
    public function index()
    {
        $routes = Route::with(['trips'])
            ->where('company_id', auth()->user()->company_id)
            ->get()
            ->map(function($route) {
                $route->trips_count = $route->trips->count();
                return $route;
            });

        return Inertia::render('Transport/Routes/Index', [
            'routes' => $routes
        ]);
    }

    public function create()
    {
        return Inertia::render('Transport/Routes/Create');
    }

    public function store(Request $request)
    {
        $request->validate([
            'origin' => 'required|string|max:255',
            'destination' => 'required|string|max:255',
            'distance_km' => 'nullable|integer|min:1',
            'duration_minutes' => 'nullable|integer|min:1',
            'is_active' => 'boolean',
        ]);

        $slug = strtolower(str_replace(' ', '-', $request->origin . '-' . $request->destination));

        Route::create([
            'company_id' => auth()->user()->company_id,
            'origin' => $request->origin,
            'destination' => $request->destination,
            'slug' => $slug,
            'distance_km' => $request->distance_km,
            'duration_minutes' => $request->duration_minutes,
            'is_active' => $request->is_active ?? true,
        ]);

        return redirect()->route('transport.routes.index')
            ->with('success', 'مسیر با موفقیت اضافه شد.');
    }

    public function show(Route $route)
    {
        $route->load(['trips', 'stops']);

        return Inertia::render('Transport/Routes/Show', [
            'route' => $route
        ]);
    }

    public function edit(Route $route)
    {
        return Inertia::render('Transport/Routes/Edit', [
            'route' => $route
        ]);
    }

    public function update(Request $request, Route $route)
    {
        $request->validate([
            'origin' => 'required|string|max:255',
            'destination' => 'required|string|max:255',
            'distance_km' => 'nullable|integer|min:1',
            'duration_minutes' => 'nullable|integer|min:1',
            'is_active' => 'boolean',
        ]);

        $slug = strtolower(str_replace(' ', '-', $request->origin . '-' . $request->destination));

        $route->update([
            'origin' => $request->origin,
            'destination' => $request->destination,
            'slug' => $slug,
            'distance_km' => $request->distance_km,
            'duration_minutes' => $request->duration_minutes,
            'is_active' => $request->is_active ?? true,
        ]);

        return redirect()->route('transport.routes.index')
            ->with('success', 'مسیر با موفقیت به‌روزرسانی شد.');
    }

    public function destroy(Route $route)
    {
        $route->delete();

        return redirect()->route('transport.routes.index')
            ->with('success', 'مسیر با موفقیت حذف شد.');
    }

    public function stops()
    {
        $stops = Stop::where('company_id', auth()->user()->company_id)
            ->orderBy('name')
            ->get();

        return Inertia::render('Transport/Routes/Stops', [
            'stops' => $stops
        ]);
    }

    public function storeStop(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'address' => 'required|string|max:500',
            'city' => 'required|string|max:255',
            'province' => 'required|string|max:255',
            'coordinates' => 'nullable|string|max:100',
            'is_terminal' => 'boolean',
        ]);

        Stop::create([
            'company_id' => auth()->user()->company_id,
            'name' => $request->name,
            'address' => $request->address,
            'city' => $request->city,
            'province' => $request->province,
            'coordinates' => $request->coordinates,
            'is_terminal' => $request->is_terminal ?? false,
        ]);

        return redirect()->route('transport.routes.stops')
            ->with('success', 'ایستگاه با موفقیت اضافه شد.');
    }
}
